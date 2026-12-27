"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/prisma/db";
import { requireUser } from "@/lib/auth";
import { canChannelAction, getChannelAccess, markChannelRead } from "@/lib/chat";
import { publishChatEvent } from "@/lib/events";

export type ChatActionResult = { ok: true; messageId?: string } | { error: string };

function revalidateChat(channelSlug: string) {
    revalidatePath(`/chat/${channelSlug}`);
    // Сайдбар (непрочитанные) живёт в layout (app), инвалидируем его целиком.
    revalidatePath("/", "layout");
}

function cleanText(value: string): string | null {
    const text = value.trim();
    if (!text || text.length > 4000) return null;
    return text;
}

export async function sendMessage(input: {
    channelId: string;
    text: string;
}): Promise<ChatActionResult> {
    const user = await requireUser();
    const access = await getChannelAccess(user.id, input.channelId);
    if (!access) return { error: "Channel not found or access denied." };
    if (!canChannelAction(access, "channel:write")) {
        return { error: "You have read-only access to this channel." };
    }
    const text = cleanText(input.text);
    if (!text) return { error: "Message must be 1–4000 characters." };

    const row = await db.orm.public.Message.create({
        channelId: access.channel.id,
        authorId: user.id,
        parentId: null,
        text,
    });
    await markChannelRead(user.id, access.channel.id);
    await publishChatEvent({
        kind: "message",
        organizationId: access.organizationId,
        channelId: access.channel.id,
        messageId: row.id,
        actorId: user.id,
        at: new Date().toISOString(),
    });
    revalidateChat(access.channel.slug);
    return { ok: true, messageId: row.id };
}

export async function sendReply(input: {
    channelId: string;
    parentId: string;
    text: string;
}): Promise<ChatActionResult> {
    const user = await requireUser();
    const access = await getChannelAccess(user.id, input.channelId);
    if (!access) return { error: "Channel not found or access denied." };
    if (!canChannelAction(access, "channel:write")) {
        return { error: "You have read-only access to this channel." };
    }
    const text = cleanText(input.text);
    if (!text) return { error: "Reply must be 1–4000 characters." };

    const parent = await db.orm.public.Message.where({ id: input.parentId }).first();
    if (!parent || parent.channelId !== access.channel.id || parent.parentId !== null) {
        return { error: "Parent message not found in this channel." };
    }

    const row = await db.orm.public.Message.create({
        channelId: access.channel.id,
        authorId: user.id,
        parentId: parent.id,
        text,
    });
    await publishChatEvent({
        kind: "message",
        organizationId: access.organizationId,
        channelId: access.channel.id,
        messageId: row.id,
        actorId: user.id,
        at: new Date().toISOString(),
    });
    revalidateChat(access.channel.slug);
    return { ok: true, messageId: row.id };
}

export async function toggleReaction(input: {
    channelId: string;
    messageId: string;
    emoji: string;
}): Promise<ChatActionResult> {
    const user = await requireUser();
    const access = await getChannelAccess(user.id, input.channelId);
    if (!access) return { error: "Channel not found or access denied." };
    if (!canChannelAction(access, "channel:write")) {
        return { error: "You have read-only access to this channel." };
    }
    const emoji = input.emoji.trim();
    if (!emoji || emoji.length > 16) return { error: "Invalid emoji." };

    const message = await db.orm.public.Message.where({ id: input.messageId }).first();
    if (!message || message.channelId !== access.channel.id) {
        return { error: "Message not found in this channel." };
    }

    const existing = await db.orm.public.Reaction
        .where({ messageId: message.id, userId: user.id, emoji })
        .first();
    if (existing) {
        await db.orm.public.Reaction.where({ id: existing.id }).deleteFirst();
    } else {
        await db.orm.public.Reaction.create({
            messageId: message.id,
            userId: user.id,
            emoji,
        });
    }
    await publishChatEvent({
        kind: "reaction",
        organizationId: access.organizationId,
        channelId: access.channel.id,
        messageId: message.id,
        actorId: user.id,
        at: new Date().toISOString(),
    });
    revalidateChat(access.channel.slug);
    return { ok: true };
}

export async function markChannelReadAction(input: {
    channelId: string;
}): Promise<ChatActionResult> {
    const user = await requireUser();
    const access = await getChannelAccess(user.id, input.channelId);
    if (!access) return { error: "Channel not found or access denied." };

    await markChannelRead(user.id, access.channel.id);
    await publishChatEvent({
        kind: "read",
        organizationId: access.organizationId,
        channelId: access.channel.id,
        actorId: user.id,
        at: new Date().toISOString(),
    });
    revalidateChat(access.channel.slug);
    return { ok: true };
}

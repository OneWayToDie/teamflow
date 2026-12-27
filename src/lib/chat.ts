import "server-only";
import { db } from "@/prisma/db";
import {
    canChannel,
    type ChannelAction,
    type ChannelResource,
    type ChannelRole,
    type ChannelSubject,
    type ChannelVisibility,
} from "@/lib/chat-acl";
import { getActiveMembership, type Role } from "@/lib/org";
import { getOrgUsers } from "@/lib/board";
import type { ChatChannel, ChatData, ChatMessage } from "@/lib/types";

export type ChannelAccess = {
    userId: string;
    organizationId: string;
    orgRole: Role;
    subject: ChannelSubject;
    channel: {
        id: string;
        slug: string;
        name: string;
        topic: string | null;
        visibility: ChannelVisibility;
    };
    resource: ChannelResource;
    canWrite: boolean;
};

function toResource(
    visibility: string,
    members: { userId: string; role: string }[],
): ChannelResource {
    return {
        visibility: visibility as ChannelVisibility,
        members: Object.fromEntries(
            members.map((m) => [m.userId, m.role as ChannelRole]),
        ),
    };
}

// Единая серверная точка доступа к каналу: organization scope + canChannel.
// Возвращает null и для несуществующего канала, и для канала без прав.
export async function getChannelAccess(
    userId: string,
    channelKey: string,
): Promise<ChannelAccess | null> {
    const active = await getActiveMembership(userId);
    if (!active) return null;
    const orgRole = active.role;
    const subject: ChannelSubject = { userId, orgRole };

    const channels = await db.orm.public.Channel
        .where({ organizationId: active.organizationId })
        .include("members", (m) => m.select("userId", "role"))
        .orderBy((c) => c.createdAt.asc())
        .all();
    const found = channels.find((c) => c.slug === channelKey || c.id === channelKey);
    if (!found) return null;

    const resource = toResource(found.visibility, found.members);
    if (!canChannel(subject, "channel:read", resource)) return null;

    return {
        userId,
        organizationId: active.organizationId,
        orgRole,
        subject,
        channel: {
            id: found.id,
            slug: found.slug,
            name: found.name,
            topic: found.topic,
            visibility: found.visibility as ChannelVisibility,
        },
        resource,
        canWrite: canChannel(subject, "channel:write", resource),
    };
}

export function canChannelAction(
    access: ChannelAccess,
    action: ChannelAction,
): boolean {
    return canChannel(access.subject, action, access.resource);
}

// Список доступных каналов активной организации с реальным счётчиком непрочитанных.
// Непрочитанные = сообщения других авторов после lastReadAt (по умолчанию
// все сообщения канала), только верхнего уровня (не ответы в тредах).
export async function getChannelSummaries(
    userId: string,
): Promise<ChatChannel[]> {
    const active = await getActiveMembership(userId);
    if (!active) return [];
    const subject: ChannelSubject = { userId, orgRole: active.role };

    const [channels, readStates] = await Promise.all([
        db.orm.public.Channel
            .where({ organizationId: active.organizationId })
            .include("members", (m) => m.select("userId", "role"))
            .orderBy((c) => c.createdAt.asc())
            .all(),
        db.orm.public.ReadState.where({ userId }).all(),
    ]);
    const orgChannelIds = channels.map((c) => c.id);
    const messages = orgChannelIds.length
        ? await db.orm.public.Message
            .where((q, tools) => tools.fns.in(q.channelId, orgChannelIds))
            .select("channelId", "authorId", "parentId", "createdAt")
            .all()
        : [];
    const readByChannel = new Map(
        readStates.map((r) => [r.channelId, new Date(r.lastReadAt).getTime()]),
    );

    return channels.flatMap((ch): ChatChannel[] => {
        const resource = toResource(ch.visibility, ch.members);
        if (!canChannel(subject, "channel:read", resource)) return [];
        const lastReadAt = readByChannel.get(ch.id) ?? 0;
        const unreadCount = messages.filter(
            (m) =>
                m.channelId === ch.id &&
                m.parentId === null &&
                m.authorId !== userId &&
                new Date(m.createdAt).getTime() > lastReadAt,
        ).length;
        return [{
            id: ch.slug,
            name: ch.name,
            topic: ch.topic ?? "",
            visibility: resource.visibility,
            canWrite: canChannel(subject, "channel:write", resource),
            unreadCount,
        }];
    });
}

// Полные данные чата для страницы /chat/[channelId] и обновления по SSE.
export async function getChatData(
    userId: string,
    channelKey: string,
): Promise<ChatData | null> {
    const active = await getActiveMembership(userId);
    if (!active) return null;
    const subject: ChannelSubject = { userId, orgRole: active.role };

    const [channels, readStates] = await Promise.all([
        db.orm.public.Channel
            .where({ organizationId: active.organizationId })
            .include("members", (m) => m.select("userId", "role"))
            .orderBy((c) => c.createdAt.asc())
            .all(),
        db.orm.public.ReadState.where({ userId }).all(),
    ]);
    const orgChannelIds = channels.map((c) => c.id);
    const messages = orgChannelIds.length
        ? await db.orm.public.Message
            .where((q, tools) => tools.fns.in(q.channelId, orgChannelIds))
            .include("author", (u) => u.select("id", "name", "email"))
            .include("reactions", (r) => r.select("messageId", "userId", "emoji"))
            .orderBy((m) => m.createdAt.asc())
            .all()
        : [];

    const readByChannel = new Map(
        readStates.map((r) => [r.channelId, new Date(r.lastReadAt).getTime()]),
    );
    const visible: ChatChannel[] = [];
    let currentId: string | null = null;
    let currentSlug: string | null = null;
    let currentCanWrite = false;

    for (const ch of channels) {
        const resource = toResource(ch.visibility, ch.members);
        if (!canChannel(subject, "channel:read", resource)) continue;
        const lastReadAt = readByChannel.get(ch.id) ?? 0;
        const unreadCount = messages.filter(
            (m) =>
                m.channelId === ch.id &&
                m.parentId === null &&
                m.authorId !== userId &&
                new Date(m.createdAt).getTime() > lastReadAt,
        ).length;
        visible.push({
            id: ch.slug,
            name: ch.name,
            topic: ch.topic ?? "",
            visibility: resource.visibility,
            canWrite: canChannel(subject, "channel:write", resource),
            unreadCount,
        });
        if (ch.slug === channelKey || ch.id === channelKey) {
            currentId = ch.id;
            currentSlug = ch.slug;
            currentCanWrite = canChannel(subject, "channel:write", resource);
        }
    }

    if (!currentId || !currentSlug) return null;

    const byId = new Map<string, ChatMessage>();
    const roots: ChatMessage[] = [];
    for (const row of messages) {
        if (row.channelId !== currentId) continue;
        const reactions = new Map<string, { count: number; mine: boolean }>();
        for (const r of row.reactions) {
            const item = reactions.get(r.emoji) ?? { count: 0, mine: false };
            item.count += 1;
            if (r.userId === userId) item.mine = true;
            reactions.set(r.emoji, item);
        }
        byId.set(row.id, {
            id: row.id,
            channelId: currentSlug,
            authorId: row.authorId,
            parentId: row.parentId,
            text: row.text,
            createdAt: new Date(row.createdAt).toISOString(),
            reactions: [...reactions].map(([emoji, v]) => ({ emoji, ...v })),
            threadReplies: [],
        });
    }
    for (const msg of byId.values()) {
        if (msg.parentId && byId.has(msg.parentId)) {
            byId.get(msg.parentId)!.threadReplies.push(msg);
        } else {
            roots.push(msg);
        }
    }

    return {
        channels: visible,
        messages: roots,
        users: await getOrgUsers(active.organizationId),
        channelId: channelKey,
        currentUserId: userId,
        canWrite: currentCanWrite,
    };
}

// Фиксируем позицию чтения пользователя в канале (идемпотентно, не откатываем назад).
export async function markChannelRead(
    userId: string,
    channelId: string,
): Promise<Date | null> {
    const now = new Date();
    const existing = await db.orm.public.ReadState
        .where({ channelId, userId })
        .first();
    if (existing) {
        if (new Date(existing.lastReadAt).getTime() >= now.getTime()) {
            return new Date(existing.lastReadAt);
        }
        await db.orm.public.ReadState
            .where({ id: existing.id })
            .updateFirst({ lastReadAt: now });
        return now;
    }
    await db.orm.public.ReadState.create({ channelId, userId, lastReadAt: now });
    return now;
}

"use client";

import { useState } from "react";
import Link from "next/link";
import { Hash, MessageSquare, Send, X } from "lucide-react";
import type { ChatChannel, ChatMessage, UserLite } from "@/lib/types";

function dayLabel(iso: string) {
    return iso.slice(0, 10);
}

function timeLabel(iso: string) {
    return iso.slice(11, 16);
}

function MessageRow({
    message,
    author,
    usersById,
    onOpenThread,
}: {
    message: ChatMessage;
    author?: UserLite;
    usersById: Map<string, UserLite>;
    onOpenThread: (messageId: string) => void;
}) {
    const replies = message.threadReplies ?? [];
    return (
        <div className="group flex gap-3 px-5 py-2 hover:bg-neutral-50 dark:hover:bg-neutral-900/40">
            <span
                className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-xs font-semibold text-white ${author?.avatarColor ?? "bg-neutral-500"}`}
                title={author?.email}
            >
                {author?.name[0] ?? "?"}
            </span>
            <div className="min-w-0 flex-1">
                <div className="flex items-baseline gap-2">
                    <span className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                        {author?.name ?? message.authorId}
                    </span>
                    <span className="font-mono text-[10px] text-neutral-400 dark:text-neutral-600">
                        {timeLabel(message.createdAt)}
                    </span>
                </div>
                <p className="mt-0.5 text-sm leading-relaxed text-neutral-700 dark:text-neutral-300">
                    {message.text}
                </p>
                {(message.reactions?.length || replies.length > 0) && (
                    <div className="mt-1.5 flex items-center gap-2">
                        {message.reactions?.map((r) => (
                            <span
                                key={r.emoji}
                                className="rounded border border-neutral-200 bg-neutral-50 px-1.5 py-0.5 font-mono text-[10px] text-neutral-600 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-400"
                            >
                                {r.emoji} {r.count}
                            </span>
                        ))}
                        {replies.length > 0 && (
                            <button
                                type="button"
                                onClick={() => onOpenThread(message.id)}
                                className="flex items-center gap-1 text-xs text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-100"
                            >
                                <MessageSquare size={12} strokeWidth={1.5} />
                                {replies.length}{" "}
                                {replies.length === 1 ? "reply" : "replies"}
                            </button>
                        )}
                    </div>
                )}
                <button
                    type="button"
                    onClick={() => onOpenThread(message.id)}
                    className="mt-1 text-[11px] text-neutral-400 opacity-0 transition-opacity hover:text-neutral-800 group-hover:opacity-100 dark:hover:text-neutral-200"
                >
                    Reply in thread
                </button>
            </div>
            <span className="sr-only">
                {usersById.get(message.authorId)?.name ?? message.authorId}
            </span>
        </div>
    );
}

export function ChatView({
    channels,
    messages,
    users,
    channelId,
}: {
    channels: ChatChannel[];
    messages: ChatMessage[];
    users: UserLite[];
    channelId: string;
}) {
    const [draft, setDraft] = useState("");
    const [localMessages, setLocalMessages] = useState<ChatMessage[]>([]);
    const [localReplies, setLocalReplies] = useState<
        Record<string, ChatMessage[]>
    >({});
    const [threadId, setThreadId] = useState<string | null>(null);
    const [threadDraft, setThreadDraft] = useState("");

    const usersById = new Map(users.map((u) => [u.id, u]));
    const currentChannel = channels.find((c) => c.id === channelId);
    const feed = [...messages, ...localMessages]
        .filter((m) => m.channelId === channelId)
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    const threadMessage = feed.find((m) => m.id === threadId);
    const threadItems = threadMessage
        ? [
              ...(threadMessage.threadReplies ?? []),
              ...(localReplies[threadMessage.id] ?? []),
          ]
        : [];

    function sendMessage() {
        const text = draft.trim();
        if (!text) return;
        setLocalMessages((prev) => [
            ...prev,
            {
                id: `local-${Date.now()}`,
                channelId,
                authorId: users[0].id,
                text,
                createdAt: new Date().toISOString(),
            },
        ]);
        setDraft("");
    }

    function sendReply() {
        const text = threadDraft.trim();
        if (!text || !threadId) return;
        setLocalReplies((prev) => ({
            ...prev,
            [threadId]: [
                ...(prev[threadId] ?? []),
                {
                    id: `local-reply-${Date.now()}`,
                    channelId,
                    authorId: users[0].id,
                    text,
                    createdAt: new Date().toISOString(),
                },
            ],
        }));
        setThreadDraft("");
    }

    return (
        <div className="flex h-full overflow-hidden rounded-lg border border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-950">
            <aside className="flex w-52 shrink-0 flex-col border-r border-neutral-200 bg-neutral-50/70 dark:border-neutral-800 dark:bg-neutral-900/40">
                <div className="border-b border-neutral-200 px-4 py-3 dark:border-neutral-800">
                    <p className="font-mono text-[11px] uppercase tracking-wide text-neutral-500">
                        Channels
                    </p>
                </div>
                <nav className="flex-1 overflow-y-auto p-2">
                    {channels.map((ch) => {
                        const active = ch.id === channelId;
                        return (
                            <Link
                                key={ch.id}
                                href={`/chat/${ch.id}`}
                                className={`mb-0.5 flex items-center gap-2 rounded-md px-2 py-1.5 text-sm ${
                                    active
                                        ? "bg-neutral-200/80 font-medium text-neutral-950 dark:bg-neutral-800 dark:text-neutral-50"
                                        : "text-neutral-600 hover:bg-neutral-200/60 dark:text-neutral-400 dark:hover:bg-neutral-800/60"
                                }`}
                            >
                                <Hash
                                    size={14}
                                    strokeWidth={1.5}
                                    className="text-neutral-400"
                                />
                                <span className="flex-1 truncate">{ch.name}</span>
                                {ch.unreadCount > 0 && (
                                    <span className="rounded bg-neutral-900 px-1.5 font-mono text-[10px] text-white dark:bg-white dark:text-neutral-950">
                                        {ch.unreadCount}
                                    </span>
                                )}
                            </Link>
                        );
                    })}
                </nav>
            </aside>

            <div className="flex min-w-0 flex-1 flex-col">
                <div className="flex h-12 shrink-0 items-center gap-2 border-b border-neutral-200 px-5 dark:border-neutral-800">
                    <Hash size={15} strokeWidth={1.5} className="text-neutral-400" />
                    <span className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                        {currentChannel?.name ?? channelId}
                    </span>
                    <span className="truncate text-xs text-neutral-500">
                        {currentChannel?.topic}
                    </span>
                    <span className="ml-auto font-mono text-[10px] uppercase text-neutral-400">
                        mock · SSE в Ф5
                    </span>
                </div>

                <div className="flex-1 overflow-y-auto py-3">
                    {feed.map((message, index) => {
                        const day = dayLabel(message.createdAt);
                        const prevDay =
                            index > 0 ? dayLabel(feed[index - 1].createdAt) : "";
                        const showDay = day !== prevDay;
                        return (
                            <div key={message.id}>
                                {showDay && (
                                    <div className="my-3 flex items-center gap-3 px-5">
                                        <span className="h-px flex-1 bg-neutral-200 dark:bg-neutral-800" />
                                        <span className="font-mono text-[10px] text-neutral-400">
                                            {day}
                                        </span>
                                        <span className="h-px flex-1 bg-neutral-200 dark:bg-neutral-800" />
                                    </div>
                                )}
                                <MessageRow
                                    message={{
                                        ...message,
                                        threadReplies: [
                                            ...(message.threadReplies ?? []),
                                            ...(localReplies[message.id] ?? []),
                                        ],
                                    }}
                                    author={usersById.get(message.authorId)}
                                    usersById={usersById}
                                    onOpenThread={setThreadId}
                                />
                            </div>
                        );
                    })}
                </div>

                <div className="shrink-0 border-t border-neutral-200 p-3 dark:border-neutral-800">
                    <div className="flex items-center gap-2 rounded-md border border-neutral-200 bg-neutral-50 px-3 py-2 dark:border-neutral-800 dark:bg-neutral-900/60">
                        <input
                            value={draft}
                            onChange={(e) => setDraft(e.target.value)}
                            onKeyDown={(e) => e.key === "Enter" && sendMessage()}
                            placeholder={`Message #${currentChannel?.name ?? channelId}`}
                            className="flex-1 bg-transparent text-sm text-neutral-900 outline-none placeholder:text-neutral-400 dark:text-neutral-100"
                        />
                        <button
                            type="button"
                            onClick={sendMessage}
                            disabled={!draft.trim()}
                            title="Send"
                            className="rounded p-1 text-neutral-500 hover:text-neutral-900 disabled:opacity-40 dark:hover:text-neutral-100"
                        >
                            <Send size={15} strokeWidth={1.5} />
                        </button>
                    </div>
                </div>
            </div>

            {threadMessage && (
                <aside className="flex w-80 shrink-0 flex-col border-l border-neutral-200 bg-neutral-50/50 dark:border-neutral-800 dark:bg-neutral-900/30">
                    <div className="flex h-12 shrink-0 items-center justify-between border-b border-neutral-200 px-4 dark:border-neutral-800">
                        <span className="text-xs font-semibold uppercase tracking-wide text-neutral-500">
                            Thread
                        </span>
                        <button
                            type="button"
                            onClick={() => setThreadId(null)}
                            title="Close thread"
                            className="rounded p-1 text-neutral-500 hover:bg-neutral-200 dark:hover:bg-neutral-800"
                        >
                            <X size={14} strokeWidth={1.5} />
                        </button>
                    </div>
                    <div className="flex-1 overflow-y-auto py-3">
                        <div className="border-b border-neutral-200 pb-3 dark:border-neutral-800">
                            <MessageRow
                                message={threadMessage}
                                author={usersById.get(threadMessage.authorId)}
                                usersById={usersById}
                                onOpenThread={() => {}}
                            />
                        </div>
                        {threadItems.map((reply) => (
                            <MessageRow
                                key={reply.id}
                                message={reply}
                                author={usersById.get(reply.authorId)}
                                usersById={usersById}
                                onOpenThread={() => {}}
                            />
                        ))}
                        {threadItems.length === 0 && (
                            <p className="px-5 py-6 text-center text-xs text-neutral-400">
                                No replies yet
                            </p>
                        )}
                    </div>
                    <div className="shrink-0 border-t border-neutral-200 p-3 dark:border-neutral-800">
                        <div className="flex items-center gap-2 rounded-md border border-neutral-200 bg-white px-3 py-2 dark:border-neutral-800 dark:bg-neutral-900">
                            <input
                                value={threadDraft}
                                onChange={(e) => setThreadDraft(e.target.value)}
                                onKeyDown={(e) =>
                                    e.key === "Enter" && sendReply()
                                }
                                placeholder="Reply…"
                                className="flex-1 bg-transparent text-sm text-neutral-900 outline-none placeholder:text-neutral-400 dark:text-neutral-100"
                            />
                            <button
                                type="button"
                                onClick={sendReply}
                                disabled={!threadDraft.trim()}
                                title="Reply"
                                className="rounded p-1 text-neutral-500 hover:text-neutral-900 disabled:opacity-40 dark:hover:text-neutral-100"
                            >
                                <Send size={15} strokeWidth={1.5} />
                            </button>
                        </div>
                    </div>
                </aside>
            )}
        </div>
    );
}

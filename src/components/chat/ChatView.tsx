"use client";

import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Hash, Lock, MessageSquare, Send, X } from "lucide-react";
import type { ChatChannel, ChatMessage, UserLite } from "@/lib/types";
import {
    markChannelReadAction,
    sendMessage,
    sendReply,
    toggleReaction,
} from "@/app/(app)/chat/actions";

const QUICK_EMOJIS = ["👍", "🎉", "🚀", "❤️"];

function dayLabel(iso: string) {
    return iso.slice(0, 10);
}

function timeLabel(iso: string) {
    return iso.slice(11, 16);
}

function MessageRow({
    message,
    author,
    onOpenThread,
    onReact,
    canReact,
    canReply = true,
}: {
    message: ChatMessage;
    author?: UserLite;
    onOpenThread: (messageId: string) => void;
    onReact: (messageId: string, emoji: string) => void;
    canReact: boolean;
    canReply?: boolean;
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
                {(message.reactions.length > 0 || replies.length > 0 || canReact) && (
                    <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                        {message.reactions.map((r) => (
                            <button
                                key={r.emoji}
                                type="button"
                                disabled={!canReact}
                                onClick={() => onReact(message.id, r.emoji)}
                                title={r.mine ? "Remove reaction" : "Add reaction"}
                                className={`rounded border px-1.5 py-0.5 font-mono text-[10px] transition-colors disabled:cursor-default ${
                                    r.mine
                                        ? "border-neutral-900 bg-neutral-900 text-white dark:border-white dark:bg-white dark:text-neutral-950"
                                        : "border-neutral-200 bg-neutral-50 text-neutral-600 hover:border-neutral-400 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-400"
                                }`}
                            >
                                {r.emoji} {r.count}
                            </button>
                        ))}
                        {canReact && (
                            <span className="flex items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100">
                                {QUICK_EMOJIS.map((emoji) => (
                                    <button
                                        key={emoji}
                                        type="button"
                                        onClick={() => onReact(message.id, emoji)}
                                        title={`React ${emoji}`}
                                        className="rounded px-1 text-xs hover:bg-neutral-200 dark:hover:bg-neutral-800"
                                    >
                                        {emoji}
                                    </button>
                                ))}
                            </span>
                        )}
                        {replies.length > 0 && canReply && (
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
                {canReply && (
                    <button
                        type="button"
                        onClick={() => onOpenThread(message.id)}
                        className="mt-1 text-[11px] text-neutral-400 opacity-0 transition-opacity hover:text-neutral-800 group-hover:opacity-100 dark:hover:text-neutral-200"
                    >
                        Reply in thread
                    </button>
                )}
            </div>
        </div>
    );
}

export function ChatView({
    channels,
    messages,
    users,
    channelId,
    currentUserId,
    canWrite,
}: {
    channels: ChatChannel[];
    messages: ChatMessage[];
    users: UserLite[];
    channelId: string;
    currentUserId: string;
    canWrite: boolean;
}) {
    const router = useRouter();
    const [draft, setDraft] = useState("");
    const [threadDraft, setThreadDraft] = useState("");
    const [threadId, setThreadId] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [live, setLive] = useState<"connecting" | "live" | "reconnecting">("connecting");
    const [pending, startTransition] = useTransition();
    const refreshTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

    const scheduleRefresh = useCallback(() => {
        if (refreshTimer.current) return;
        refreshTimer.current = setTimeout(() => {
            refreshTimer.current = null;
            router.refresh();
        }, 120);
    }, [router]);

    // SSE: любое изменение в канале (сообщение, реакция, прочтение)
    // приходит через Postgres LISTEN/NOTIFY и обновляет серверные данные RSC.
    useEffect(() => {
        const es = new EventSource(
            `/api/chat/stream?channelId=${encodeURIComponent(channelId)}`,
        );
        es.addEventListener("open", () => setLive("live"));
        es.addEventListener("error", () => setLive("reconnecting"));
        es.addEventListener("chat", () => scheduleRefresh());
        return () => {
            es.close();
            if (refreshTimer.current) {
                clearTimeout(refreshTimer.current);
                refreshTimer.current = null;
            }
        };
    }, [channelId, scheduleRefresh]);

    useEffect(() => {
        void markChannelReadAction({ channelId }).then((res) => {
            if ("error" in res) setError(res.error);
        });
    }, [channelId]);

    const usersById = new Map(users.map((u) => [u.id, u]));
    const currentChannel = channels.find((c) => c.id === channelId);
    const feed = messages
        .filter((m) => m.channelId === channelId)
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    const threadMessage = feed.find((m) => m.id === threadId);
    const threadItems = threadMessage?.threadReplies ?? [];

    function handleSendMessage() {
        const text = draft.trim();
        if (!text || pending || !canWrite) return;
        setError(null);
        setDraft("");
        startTransition(async () => {
            const res = await sendMessage({ channelId, text });
            if ("error" in res) {
                setError(res.error);
                setDraft(text);
            }
        });
    }

    function handleSendReply() {
        const text = threadDraft.trim();
        if (!text || !threadMessage || pending || !canWrite) return;
        setError(null);
        setThreadDraft("");
        startTransition(async () => {
            const res = await sendReply({
                channelId,
                parentId: threadMessage.id,
                text,
            });
            if ("error" in res) {
                setError(res.error);
                setThreadDraft(text);
            }
        });
    }

    function handleReact(messageId: string, emoji: string) {
        if (!canWrite || pending) return;
        setError(null);
        startTransition(async () => {
            const res = await toggleReaction({ channelId, messageId, emoji });
            if ("error" in res) setError(res.error);
        });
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
                                {ch.visibility === "PRIVATE" ? (
                                    <Lock
                                        size={13}
                                        strokeWidth={1.5}
                                        className="text-neutral-400"
                                    />
                                ) : (
                                    <Hash
                                        size={14}
                                        strokeWidth={1.5}
                                        className="text-neutral-400"
                                    />
                                )}
                                <span className="flex-1 truncate">{ch.name}</span>
                                {!ch.canWrite && (
                                    <span className="font-mono text-[9px] text-neutral-400">
                                        RO
                                    </span>
                                )}
                                {ch.unreadCount > 0 && (
                                    <span className="rounded bg-neutral-900 px-1.5 font-mono text-[10px] text-white dark:bg-white dark:text-neutral-950">
                                        {ch.unreadCount}
                                    </span>
                                )}
                            </Link>
                        );
                    })}
                    {channels.length === 0 && (
                        <p className="px-2 py-3 text-xs text-neutral-400">
                            No channels available
                        </p>
                    )}
                </nav>
                <div className="border-t border-neutral-200 px-4 py-2 font-mono text-[10px] text-neutral-400 dark:border-neutral-800">
                    {currentUserId.slice(0, 8)}
                </div>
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
                    <span className="ml-auto flex shrink-0 items-center gap-1.5 font-mono text-[10px] uppercase text-neutral-400">
                        <span
                            className={`h-1.5 w-1.5 rounded-full ${
                                live === "live" ? "bg-emerald-500" : "bg-amber-500"
                            }`}
                        />
                        {live === "live" ? "SSE live" : live}
                    </span>
                </div>

                {error && (
                    <div className="shrink-0 border-b border-red-200 bg-red-50 px-5 py-2 text-xs text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
                        {error}
                    </div>
                )}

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
                                    message={message}
                                    author={usersById.get(message.authorId)}
                                    onOpenThread={setThreadId}
                                    onReact={handleReact}
                                    canReact={canWrite}
                                />
                            </div>
                        );
                    })}
                    {feed.length === 0 && (
                        <p className="px-5 py-10 text-center text-xs text-neutral-400">
                            No messages yet — start the conversation.
                        </p>
                    )}
                </div>

                <div className="shrink-0 border-t border-neutral-200 p-3 dark:border-neutral-800">
                    <div className="flex items-center gap-2 rounded-md border border-neutral-200 bg-neutral-50 px-3 py-2 dark:border-neutral-800 dark:bg-neutral-900/60">
                        <input
                            value={draft}
                            disabled={!canWrite || pending}
                            onChange={(e) => setDraft(e.target.value)}
                            onKeyDown={(e) =>
                                e.key === "Enter" && !e.shiftKey && handleSendMessage()
                            }
                            placeholder={
                                canWrite
                                    ? `Message #${currentChannel?.name ?? channelId}`
                                    : "Read-only channel"
                            }
                            className="flex-1 bg-transparent text-sm text-neutral-900 outline-none placeholder:text-neutral-400 disabled:cursor-not-allowed dark:text-neutral-100"
                        />
                        <button
                            type="button"
                            onClick={handleSendMessage}
                            disabled={!canWrite || pending || !draft.trim()}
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
                                onOpenThread={() => {}}
                                onReact={handleReact}
                                canReact={canWrite}
                                canReply={false}
                            />
                        </div>
                        {threadItems.map((reply) => (
                            <MessageRow
                                key={reply.id}
                                message={reply}
                                author={usersById.get(reply.authorId)}
                                onOpenThread={() => {}}
                                onReact={handleReact}
                                canReact={canWrite}
                                canReply={false}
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
                                disabled={!canWrite || pending}
                                onChange={(e) => setThreadDraft(e.target.value)}
                                onKeyDown={(e) =>
                                    e.key === "Enter" && !e.shiftKey && handleSendReply()
                                }
                                placeholder={canWrite ? "Reply…" : "Read-only channel"}
                                className="flex-1 bg-transparent text-sm text-neutral-900 outline-none placeholder:text-neutral-400 disabled:cursor-not-allowed dark:text-neutral-100"
                            />
                            <button
                                type="button"
                                onClick={handleSendReply}
                                disabled={!canWrite || pending || !threadDraft.trim()}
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

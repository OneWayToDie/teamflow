"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutGrid, MessageSquare, Plus, Settings, Users } from "lucide-react";
import type { BoardSummary, ChatChannel } from "@/lib/types";

const rowBase =
    "flex items-center gap-2 rounded-md px-2 py-1.5 text-sm transition-colors";
const rowIdle =
    "text-neutral-600 hover:bg-neutral-200/70 hover:text-neutral-900 dark:text-neutral-400 dark:hover:bg-neutral-800 dark:hover:text-neutral-100";
const rowActive =
    "bg-neutral-200/80 font-medium text-neutral-950 dark:bg-neutral-800 dark:text-neutral-50";

export function SidebarLinks({
    boards,
    channels = [],
}: {
    boards: BoardSummary[];
    channels?: ChatChannel[];
}) {
    const pathname = usePathname();
    const totalUnread = channels.reduce((sum, c) => sum + c.unreadCount, 0);
    const chatHref = channels[0] ? `/chat/${channels[0].id}` : "/chat/general";

    return (
        <>
            <Link
                href="/boards/product"
                className={`${rowBase} ${pathname.startsWith("/boards") ? rowActive : rowIdle}`}
            >
                <LayoutGrid size={15} strokeWidth={1.5} />
                Boards
            </Link>
            <Link
                href={chatHref}
                className={`${rowBase} ${pathname.startsWith("/chat") ? rowActive : rowIdle}`}
            >
                <MessageSquare size={15} strokeWidth={1.5} />
                <span className="flex-1">Chat</span>
                {totalUnread > 0 && (
                    <span className="rounded bg-neutral-900 px-1.5 font-mono text-[10px] text-white dark:bg-white dark:text-neutral-950">
                        {totalUnread}
                    </span>
                )}
            </Link>
            <Link
                href="/users"
                className={`${rowBase} ${pathname === "/users" ? rowActive : rowIdle}`}
            >
                <Users size={15} strokeWidth={1.5} />
                Users (DB)
            </Link>
            <Link
                href="/settings"
                className={`${rowBase} ${pathname === "/settings" ? rowActive : rowIdle}`}
            >
                <Settings size={15} strokeWidth={1.5} />
                Settings
            </Link>

            <div className="mt-5 flex items-center justify-between px-2 pb-1.5">
                <span className="text-[11px] font-medium uppercase tracking-wider text-neutral-500">
                    Boards
                </span>
                <button
                    type="button"
                    title="New board — позже"
                    className="rounded p-0.5 text-neutral-500 hover:bg-neutral-200 hover:text-neutral-900 dark:hover:bg-neutral-800 dark:hover:text-neutral-100"
                >
                    <Plus size={14} strokeWidth={1.5} />
                </button>
            </div>

            {boards.map((board) => (
                <Link
                    key={board.id}
                    href={`/boards/${board.id}`}
                    className={`${rowBase} ${pathname === `/boards/${board.id}` ? rowActive : rowIdle}`}
                >
                    <span className="h-1.5 w-1.5 shrink-0 rounded-sm bg-neutral-400 dark:bg-neutral-600" />
                    <span className="truncate">{board.name}</span>
                </Link>
            ))}

            {channels.length > 0 && (
                <>
                    <div className="mt-5 flex items-center justify-between px-2 pb-1.5">
                        <span className="text-[11px] font-medium uppercase tracking-wider text-neutral-500">
                            Channels
                        </span>
                    </div>
                    {channels.map((ch) => (
                        <Link
                            key={ch.id}
                            href={`/chat/${ch.id}`}
                            className={`${rowBase} ${pathname === `/chat/${ch.id}` ? rowActive : rowIdle}`}
                        >
                            <span className="font-mono text-xs text-neutral-400">#</span>
                            <span className="flex-1 truncate">{ch.name}</span>
                            {ch.unreadCount > 0 && (
                                <span className="rounded bg-neutral-900 px-1.5 font-mono text-[10px] text-white dark:bg-white dark:text-neutral-950">
                                    {ch.unreadCount}
                                </span>
                            )}
                        </Link>
                    ))}
                </>
            )}
        </>
    );
}

"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutGrid, MessageSquare, Plus, Settings, Users } from "lucide-react";
import type { BoardSummary } from "@/lib/types";

const rowBase =
    "flex items-center gap-2 rounded-md px-2 py-1.5 text-sm transition-colors";
const rowIdle =
    "text-neutral-600 hover:bg-neutral-200/70 hover:text-neutral-900 dark:text-neutral-400 dark:hover:bg-neutral-800 dark:hover:text-neutral-100";
const rowActive =
    "bg-neutral-200/80 font-medium text-neutral-950 dark:bg-neutral-800 dark:text-neutral-50";

export function SidebarLinks({ boards }: { boards: BoardSummary[] }) {
    const pathname = usePathname();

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
                href="/chat/general"
                className={`${rowBase} ${pathname.startsWith("/chat") ? rowActive : rowIdle}`}
            >
                <MessageSquare size={15} strokeWidth={1.5} />
                Chat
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
        </>
    );
}

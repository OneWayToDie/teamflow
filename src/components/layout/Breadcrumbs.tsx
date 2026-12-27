"use client";

import { usePathname } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { mockBoardSummaries } from "@/lib/mock-data";

export function Breadcrumbs() {
    const pathname = usePathname();
    const board = mockBoardSummaries.find((b) => pathname === `/boards/${b.id}`);
    const chatSlug = pathname.startsWith("/chat/") ? pathname.slice(6) : null;
    const current =
        board?.name ??
        (chatSlug ? `#${chatSlug}` : null) ??
        (pathname === "/users"
            ? "Users"
            : pathname === "/settings"
              ? "Settings"
              : pathname === "/"
                ? "Boards"
                : "Workspace");

    return (
        <nav className="flex items-center gap-1.5 text-sm">
            <span className="text-neutral-500 dark:text-neutral-400">
                Workspace
            </span>
            <ChevronRight
                size={14}
                strokeWidth={1.5}
                className="text-neutral-400 dark:text-neutral-600"
            />
            <span className="font-medium text-neutral-900 dark:text-neutral-100">
                {current}
            </span>
        </nav>
    );
}

import { Suspense } from "react";
import Link from "next/link";
import { LogOut, Plus, Search } from "lucide-react";
import { signOut } from "@/auth";
import { getCurrentUser } from "@/lib/auth";
import { Breadcrumbs } from "./Breadcrumbs";
import { ThemeToggle } from "./ThemeToggle";

async function SessionUser() {
    const user = await getCurrentUser();

    if (!user) {
        return (
            <Link
                href="/login"
                className="flex h-8 items-center rounded-md border border-neutral-200 px-3 text-xs font-medium text-neutral-700 hover:bg-neutral-50 dark:border-neutral-800 dark:text-neutral-200 dark:hover:bg-neutral-900"
            >
                Sign in
            </Link>
        );
    }

    const color = "bg-neutral-800 dark:bg-neutral-200 dark:text-neutral-900";

    return (
        <div className="flex items-center gap-2">
            <span className="hidden text-xs font-medium text-neutral-700 dark:text-neutral-200 sm:inline">
                {user.name}
            </span>
            <div
                className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-semibold text-white ${color}`}
                title={`${user.name} (${user.email})`}
            >
                {user.name[0]?.toUpperCase()}
            </div>
            <form
                action={async () => {
                    "use server";
                    await signOut({ redirectTo: "/login" });
                }}
            >
                <button
                    type="submit"
                    title={`Sign out (${user.email})`}
                    className="flex h-7 w-7 items-center justify-center rounded-md text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900 dark:hover:bg-neutral-900 dark:hover:text-neutral-100"
                >
                    <LogOut size={14} strokeWidth={1.5} />
                </button>
            </form>
        </div>
    );
}

export function Topbar() {
    return (
        <header className="flex h-14 shrink-0 items-center justify-between border-b border-neutral-200 bg-white px-4 dark:border-neutral-800 dark:bg-neutral-950">
            <Suspense
                fallback={
                    <span className="text-sm text-neutral-500 dark:text-neutral-400">
                        Workspace
                    </span>
                }
            >
                <Breadcrumbs />
            </Suspense>

            <div className="flex items-center gap-2">
                <button
                    type="button"
                    title="Command palette — позже"
                    className="flex h-8 items-center gap-2 rounded-md border border-neutral-200 px-2.5 text-xs text-neutral-500 hover:bg-neutral-50 dark:border-neutral-800 dark:hover:bg-neutral-900"
                >
                    <Search size={14} strokeWidth={1.5} />
                    <span className="hidden sm:inline">Search</span>
                    <kbd className="rounded border border-neutral-200 bg-neutral-50 px-1 font-mono text-[10px] dark:border-neutral-700 dark:bg-neutral-900">
                        Ctrl K
                    </kbd>
                </button>

                <button
                    type="button"
                    title="New issue — позже (Ф3)"
                    className="flex h-8 items-center gap-1.5 rounded-md bg-neutral-950 px-3 text-xs font-medium text-white hover:bg-neutral-800 dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-200"
                >
                    <Plus size={14} strokeWidth={1.5} />
                    New issue
                </button>

                <ThemeToggle />

                <Suspense
                    fallback={
                        <div className="h-7 w-7 rounded-full bg-neutral-200 dark:bg-neutral-800" />
                    }
                >
                    <SessionUser />
                </Suspense>
            </div>
        </header>
    );
}

import { Suspense } from "react";
import { ChevronsUpDown, Database } from "lucide-react";
import { mockBoardSummaries } from "@/lib/mock-data";
import { SidebarLinks } from "./SidebarLinks";

export function Sidebar() {
    return (
        <aside className="flex w-64 shrink-0 flex-col border-r border-neutral-200 bg-neutral-50 dark:border-neutral-800 dark:bg-neutral-900/40">
            <div className="flex h-14 shrink-0 items-center gap-2 border-b border-neutral-200 px-4 dark:border-neutral-800">
                <span className="flex h-7 w-7 items-center justify-center rounded-md bg-neutral-950 text-sm font-semibold text-white dark:bg-white dark:text-neutral-950">
                    T
                </span>
                <span className="text-sm font-semibold tracking-tight text-neutral-900 dark:text-neutral-100">
                    TeamFlow
                </span>
            </div>

            <div className="px-3 py-3">
                <button
                    type="button"
                    title="Workspace switcher — позже (организации)"
                    className="flex w-full items-center justify-between rounded-md border border-neutral-200 bg-white px-2.5 py-2 text-left hover:bg-neutral-50 dark:border-neutral-800 dark:bg-neutral-950 dark:hover:bg-neutral-900"
                >
                    <span className="flex items-center gap-2">
                        <span className="flex h-5 w-5 items-center justify-center rounded bg-neutral-900 text-[10px] font-semibold text-white dark:bg-neutral-100 dark:text-neutral-900">
                            A
                        </span>
                        <span className="text-xs font-medium text-neutral-900 dark:text-neutral-100">
                            Acme Workspace
                        </span>
                    </span>
                    <ChevronsUpDown
                        size={14}
                        strokeWidth={1.5}
                        className="text-neutral-500"
                    />
                </button>
            </div>

            <div className="flex-1 overflow-y-auto px-3 pb-4">
                <p className="px-2 pb-1.5 text-[11px] font-medium uppercase tracking-wider text-neutral-500">
                    Workspace
                </p>
                <nav className="flex flex-col gap-0.5">
                    <Suspense fallback={null}>
                        <SidebarLinks boards={mockBoardSummaries} />
                    </Suspense>
                </nav>
            </div>

            <div className="flex shrink-0 items-center gap-2 border-t border-neutral-200 px-4 py-3 font-mono text-[11px] text-neutral-500 dark:border-neutral-800">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                <Database size={12} strokeWidth={1.5} />
                POSTGRES CONNECTED
            </div>
        </aside>
    );
}

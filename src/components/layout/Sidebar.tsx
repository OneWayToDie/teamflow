import { Suspense } from "react";
import { connection } from "next/server";
import { ChevronsUpDown, Database } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { getBoardSummaries } from "@/lib/board";
import { getChannelSummaries } from "@/lib/chat";
import { getActiveMembership, getMembershipsForUser } from "@/lib/org";
import { switchOrganization } from "@/app/(app)/settings/actions";
import { SidebarLinks } from "./SidebarLinks";

async function WorkspaceSwitcher() {
    await connection();
    const user = await getCurrentUser();
    if (!user) return null;

    const [memberships, active] = await Promise.all([
        getMembershipsForUser(user.id),
        getActiveMembership(user.id),
    ]);
    const current = active?.organization;
    const initial = current?.name[0]?.toUpperCase() ?? "?";

    return (
        <details className="group relative">
            <summary className="flex w-full cursor-pointer list-none items-center justify-between rounded-md border border-neutral-200 bg-white px-2.5 py-2 text-left hover:bg-neutral-50 [&::-webkit-details-marker]:hidden dark:border-neutral-800 dark:bg-neutral-950 dark:hover:bg-neutral-900">
                <span className="flex min-w-0 items-center gap-2">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded bg-neutral-900 text-[10px] font-semibold text-white dark:bg-neutral-100 dark:text-neutral-900">
                        {initial}
                    </span>
                    <span className="truncate text-xs font-medium text-neutral-900 dark:text-neutral-100">
                        {current?.name ?? "No organization"}
                    </span>
                </span>
                <ChevronsUpDown size={14} strokeWidth={1.5} className="shrink-0 text-neutral-500" />
            </summary>

            <div className="absolute left-0 right-0 top-[calc(100%+4px)] z-30 overflow-hidden rounded-md border border-neutral-200 bg-white shadow-sm dark:border-neutral-800 dark:bg-neutral-950">
                <p className="px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-wider text-neutral-400">
                    Organizations · {active?.role ?? "—"}
                </p>
                {memberships.length === 0 && (
                    <p className="px-2.5 py-2 text-xs text-neutral-500">No memberships</p>
                )}
                {memberships.map((m) => (
                    <form
                        key={m.id}
                        action={async (formData: FormData) => {
                            "use server";
                            await switchOrganization({
                                organizationId: String(formData.get("organizationId") ?? ""),
                            });
                        }}
                    >
                        <input type="hidden" name="organizationId" value={m.organizationId} />
                        <button
                            type="submit"
                            className="flex w-full items-center justify-between px-2.5 py-2 text-left text-xs text-neutral-800 hover:bg-neutral-50 dark:text-neutral-200 dark:hover:bg-neutral-900"
                        >
                            <span className="truncate">{m.organization.name}</span>
                            <span className="ml-2 shrink-0 font-mono text-[10px] text-neutral-400">
                                {m.organizationId === active?.organizationId ? "●" : m.role}
                            </span>
                        </button>
                    </form>
                ))}
                <a
                    href="/settings"
                    className="block border-t border-neutral-200 px-2.5 py-2 text-xs text-neutral-500 hover:bg-neutral-50 dark:border-neutral-800 dark:hover:bg-neutral-900"
                >
                    Manage organization →
                </a>
            </div>
        </details>
    );
}

async function SidebarBoards() {
    await connection();
    const user = await getCurrentUser();
    if (!user) return <SidebarLinks boards={[]} />;

    const [active, channels] = await Promise.all([
        getActiveMembership(user.id),
        getChannelSummaries(user.id),
    ]);
    const boards = active
        ? await getBoardSummaries(active.organizationId, {
              userId: user.id,
              orgRole: active.role,
          })
        : [];
    return <SidebarLinks boards={boards} channels={channels} />;
}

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
                <Suspense
                    fallback={
                        <div className="h-[38px] rounded-md border border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-950" />
                    }
                >
                    <WorkspaceSwitcher />
                </Suspense>
            </div>

            <div className="flex-1 overflow-y-auto px-3 pb-4">
                <p className="px-2 pb-1.5 text-[11px] font-medium uppercase tracking-wider text-neutral-500">
                    Workspace
                </p>
                <nav className="flex flex-col gap-0.5">
                    <Suspense fallback={null}>
                        <SidebarBoards />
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

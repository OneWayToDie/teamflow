import { Suspense } from "react";
import { connection } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";

async function UserTable() {
    // With cacheComponents enabled, connection() marks the subtree as per-request.
    await connection();
    // Authoritative server-side check: Proxy is only an optimistic gate.
    await requireUser();

    const users = await prisma.orm.public.User.select(
        "id",
        "email",
        "name",
        "createdAt"
    )
        .orderBy((u) => u.createdAt.asc())
        .all();

    return (
        <div className="mx-auto max-w-5xl">
            <div className="mb-6 flex items-end justify-between">
                <div>
                    <div className="mb-1 font-mono text-[10px] uppercase tracking-wider text-neutral-500">
                        Database
                    </div>
                    <h1 className="text-2xl font-semibold tracking-tight text-neutral-950 dark:text-neutral-50">
                        Users
                    </h1>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-neutral-200 bg-white px-2.5 py-1 font-mono text-[11px] text-neutral-500 dark:border-neutral-800 dark:bg-neutral-950">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                    PostgreSQL
                </span>
            </div>

            <div className="overflow-hidden rounded-lg border border-neutral-200 dark:border-neutral-800">
                <table className="w-full text-left text-sm">
                    <thead className="border-b border-neutral-200 bg-neutral-50 font-mono text-[11px] uppercase tracking-wider text-neutral-500 dark:border-neutral-800 dark:bg-neutral-900/60">
                        <tr>
                            <th className="px-4 py-2.5 font-medium">ID</th>
                            <th className="px-4 py-2.5 font-medium">Email</th>
                            <th className="px-4 py-2.5 font-medium">Name</th>
                            <th className="px-4 py-2.5 font-medium">Created</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800">
                        {users.map((u: { id: string; email: string; name: string | null; createdAt: Date | string }) => (
                            <tr
                                key={u.id}
                                className="transition hover:bg-neutral-50 dark:hover:bg-neutral-900/40"
                            >
                                <td className="px-4 py-3 font-mono text-xs text-neutral-500">
                                    {u.id.slice(0, 12)}
                                </td>
                                <td className="px-4 py-3 font-medium text-neutral-900 dark:text-neutral-100">
                                    {u.email}
                                </td>
                                <td className="px-4 py-3 text-neutral-600 dark:text-neutral-300">
                                    {u.name ?? "—"}
                                </td>
                                <td className="px-4 py-3 font-mono text-xs text-neutral-500">
                                    {new Date(u.createdAt).toISOString().replace("T", " ").slice(0, 19)}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}

export default function UsersPage() {
    return (
        <Suspense
            fallback={
                <div className="mx-auto max-w-5xl p-6 font-mono text-xs text-neutral-500">
                    Loading users…
                </div>
            }
        >
            <UserTable />
        </Suspense>
    );
}
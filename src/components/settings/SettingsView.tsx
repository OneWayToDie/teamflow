"use client";

import { useState } from "react";
import { Settings, Trash2, UserPlus } from "lucide-react";
import type { Grant, UserLite } from "@/lib/types";

type MemberRow = {
    id: string;
    name: string;
    email: string;
    role: "OWNER" | "ADMIN" | "MEMBER";
    status: "ACTIVE" | "INVITED";
};

const ROLES: MemberRow["role"][] = ["OWNER", "ADMIN", "MEMBER"];

export function SettingsView({
    users,
    grants,
}: {
    users: UserLite[];
    grants: Grant[];
}) {
    const [members, setMembers] = useState<MemberRow[]>(() =>
        users.map((u, i) => ({
            id: u.id,
            name: u.name,
            email: u.email,
            role: i === 0 ? "OWNER" : "MEMBER",
            status: "ACTIVE",
        })),
    );
    const [inviteEmail, setInviteEmail] = useState("");
    const [inviteRole, setInviteRole] = useState<MemberRow["role"]>("MEMBER");
    const [shared, setShared] = useState<Grant[]>(grants);

    function invite() {
        const email = inviteEmail.trim();
        if (!email) return;
        setMembers((prev) => [
            ...prev,
            {
                id: `invite-${Date.now()}`,
                name: email.split("@")[0],
                email,
                role: inviteRole,
                status: "INVITED",
            },
        ]);
        setInviteEmail("");
    }

    return (
        <div className="mx-auto max-w-4xl space-y-8 pb-8">
            <div className="flex items-center gap-3 border-b border-neutral-200 pb-4 dark:border-neutral-800">
                <Settings size={18} strokeWidth={1.5} className="text-neutral-500" />
                <div>
                    <h1 className="text-xl font-semibold tracking-tight text-neutral-900 dark:text-neutral-100">
                        Organization settings
                    </h1>
                    <p className="font-mono text-[11px] text-neutral-500">
                        Acme Workspace · вёрстка (UI-7), БД в Ф2
                    </p>
                </div>
            </div>

            <section>
                <h2 className="mb-3 text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                    Members ({members.length})
                </h2>
                <div className="overflow-hidden rounded-lg border border-neutral-200 dark:border-neutral-800">
                    <table className="w-full text-left text-sm">
                        <thead className="border-b border-neutral-200 bg-neutral-50 text-[11px] uppercase tracking-wide text-neutral-500 dark:border-neutral-800 dark:bg-neutral-900/40">
                            <tr>
                                <th className="px-4 py-2.5 font-medium">Name</th>
                                <th className="px-4 py-2.5 font-medium">Email</th>
                                <th className="px-4 py-2.5 font-medium">Role</th>
                                <th className="px-4 py-2.5 font-medium">Status</th>
                                <th className="w-10" />
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800">
                            {members.map((m) => (
                                <tr key={m.id}>
                                    <td className="px-4 py-2.5 font-medium text-neutral-900 dark:text-neutral-100">
                                        {m.name}
                                    </td>
                                    <td className="px-4 py-2.5 font-mono text-xs text-neutral-600 dark:text-neutral-400">
                                        {m.email}
                                    </td>
                                    <td className="px-4 py-2.5">
                                        <select
                                            value={m.role}
                                            onChange={(e) =>
                                                setMembers((prev) =>
                                                    prev.map((row) =>
                                                        row.id === m.id
                                                            ? {
                                                                  ...row,
                                                                  role: e.target
                                                                      .value as MemberRow["role"],
                                                              }
                                                            : row,
                                                    ),
                                                )
                                            }
                                            aria-label={`Role for ${m.email}`}
                                            className="rounded border border-neutral-200 bg-white px-2 py-1 font-mono text-[11px] text-neutral-700 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300"
                                        >
                                            {ROLES.map((r) => (
                                                <option key={r} value={r}>
                                                    {r}
                                                </option>
                                            ))}
                                        </select>
                                    </td>
                                    <td className="px-4 py-2.5">
                                        <span
                                            className={`rounded border px-1.5 py-0.5 font-mono text-[10px] ${
                                                m.status === "ACTIVE"
                                                    ? "border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-400"
                                                    : "border-neutral-200 bg-neutral-50 text-neutral-500 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-400"
                                            }`}
                                        >
                                            {m.status}
                                        </span>
                                    </td>
                                    <td className="px-2 py-2.5 text-right">
                                        <button
                                            type="button"
                                            title="Remove (mock)"
                                            onClick={() =>
                                                setMembers((prev) =>
                                                    prev.filter((row) => row.id !== m.id),
                                                )
                                            }
                                            className="rounded p-1 text-neutral-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40 dark:hover:text-red-400"
                                        >
                                            <Trash2 size={13} strokeWidth={1.5} />
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                <div className="mt-3 flex gap-2">
                    <input
                        value={inviteEmail}
                        onChange={(e) => setInviteEmail(e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && invite()}
                        placeholder="Invite by email…"
                        className="flex-1 rounded-md border border-neutral-200 bg-white px-3 py-2 text-sm text-neutral-900 outline-none placeholder:text-neutral-400 focus:border-neutral-400 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-100"
                    />
                    <select
                        value={inviteRole}
                        onChange={(e) =>
                            setInviteRole(e.target.value as MemberRow["role"])
                        }
                        aria-label="Invite role"
                        className="rounded-md border border-neutral-200 bg-white px-2 py-2 font-mono text-xs text-neutral-700 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300"
                    >
                        {ROLES.map((r) => (
                            <option key={r} value={r}>
                                {r}
                            </option>
                        ))}
                    </select>
                    <button
                        type="button"
                        onClick={invite}
                        disabled={!inviteEmail.trim()}
                        className="flex items-center gap-1.5 rounded-md bg-neutral-950 px-3 text-xs font-medium text-white disabled:opacity-40 dark:bg-white dark:text-neutral-950"
                    >
                        <UserPlus size={14} strokeWidth={1.5} />
                        Invite
                    </button>
                </div>
            </section>

            <section>
                <h2 className="mb-3 text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                    Shared with
                </h2>
                <p className="mb-2 text-xs text-neutral-500 dark:text-neutral-400">
                    Explicit grants on boards and channels (мок; серверная часть в Ф4).
                </p>
                <div className="divide-y divide-neutral-200 rounded-lg border border-neutral-200 dark:divide-neutral-800 dark:border-neutral-800">
                    {shared.map((grant) => (
                        <div
                            key={grant.id}
                            className="flex items-center gap-3 px-4 py-2.5 text-sm"
                        >
                            <span className="flex-1 truncate font-mono text-xs text-neutral-800 dark:text-neutral-200">
                                {grant.principalLabel}
                            </span>
                            <span className="rounded border border-neutral-200 bg-neutral-50 px-1.5 py-0.5 font-mono text-[10px] text-neutral-600 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-400">
                                {grant.role}
                            </span>
                            <button
                                type="button"
                                title="Revoke (mock)"
                                onClick={() =>
                                    setShared((prev) =>
                                        prev.filter((g) => g.id !== grant.id),
                                    )
                                }
                                className="rounded p-1 text-neutral-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40 dark:hover:text-red-400"
                            >
                                <Trash2 size={13} strokeWidth={1.5} />
                            </button>
                        </div>
                    ))}
                    {shared.length === 0 && (
                        <p className="px-4 py-6 text-center text-xs text-neutral-400">
                            No shared resources
                        </p>
                    )}
                </div>
            </section>
        </div>
    );
}

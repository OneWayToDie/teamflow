"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Settings, Trash2, UserPlus } from "lucide-react";
import type { Grant } from "@/lib/types";
import {
    changeMemberRole,
    createOrganization,
    inviteMember,
    removeMember,
    revokeInvitation,
    type ActionResult,
} from "@/app/(app)/settings/actions";
import { revokeGrant } from "@/app/(app)/boards/actions";

type Role = "OWNER" | "ADMIN" | "MEMBER";

type MemberRow = {
    id: string;
    name: string;
    email: string;
    role: Role;
    status: "ACTIVE";
};

type InviteRow = {
    id: string;
    email: string;
    role: Role;
    token: string;
    expiresAt: string;
};

const ROLES: Role[] = ["OWNER", "ADMIN", "MEMBER"];
const ADMIN_ROLES: Role[] = ["ADMIN", "MEMBER"];

export function SettingsView({
    organizationId,
    organizationName,
    myRole,
    members,
    pendingInvites,
    grants,
}: {
    organizationId: string | null;
    organizationName: string;
    myRole: Role | null;
    members: MemberRow[];
    pendingInvites: InviteRow[];
    grants: Grant[];
}) {
    const router = useRouter();
    const [inviteEmail, setInviteEmail] = useState("");
    const [inviteRole, setInviteRole] = useState<Role>("MEMBER");
    const [shared, setShared] = useState<Grant[]>(grants);
    const [newOrgName, setNewOrgName] = useState("");
    const [showNewOrg, setShowNewOrg] = useState(false);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [notice, setNotice] = useState<string | null>(null);
    const [lastInviteToken, setLastInviteToken] = useState<string | null>(null);

    const canManage = myRole === "OWNER" || myRole === "ADMIN";
    const roleOptions = myRole === "OWNER" ? ROLES : ADMIN_ROLES;

    async function run(
        fn: () => Promise<ActionResult>,
        onOk?: (result: { ok: true; token?: string }) => void,
    ) {
        setBusy(true);
        setError(null);
        setNotice(null);
        try {
            const result = await fn();
            if ("error" in result) {
                setError(result.error);
            } else {
                setLastInviteToken(null);
                onOk?.(result);
                // Данные приходят из Server Component; revalidatePath + refresh обновляют таблицу.
                router.refresh();
            }
        } catch {
            setError("Request failed. Please try again.");
        } finally {
            setBusy(false);
        }
    }

    function invite() {
        const email = inviteEmail.trim();
        if (!email || busy || !organizationId) return;
        void run(
            () => inviteMember({ organizationId, email, role: inviteRole }),
            (result) => {
                setInviteEmail("");
                setLastInviteToken(result.token ?? null);
                setNotice(`Invitation link created for ${email}.`);
            },
        );
    }

    return (
        <div className="mx-auto max-w-4xl space-y-8 pb-8">
            <div className="flex items-center gap-3 border-b border-neutral-200 pb-4 dark:border-neutral-800">
                <Settings size={18} strokeWidth={1.5} className="text-neutral-500" />
                <div className="flex-1">
                    <h1 className="text-xl font-semibold tracking-tight text-neutral-900 dark:text-neutral-100">
                        Organization settings
                    </h1>
                    <p className="font-mono text-[11px] text-neutral-500">
                        {organizationName} · роль {myRole ?? "—"} · PostgreSQL
                    </p>
                </div>
                <button
                    type="button"
                    onClick={() => setShowNewOrg((v) => !v)}
                    className="rounded-md border border-neutral-200 px-3 py-1.5 text-xs font-medium text-neutral-700 hover:bg-neutral-50 dark:border-neutral-800 dark:text-neutral-300 dark:hover:bg-neutral-900"
                >
                    New organization
                </button>
            </div>

            {showNewOrg && (
                <div className="flex gap-2">
                    <input
                        value={newOrgName}
                        onChange={(e) => setNewOrgName(e.target.value)}
                        placeholder="Organization name…"
                        className="flex-1 rounded-md border border-neutral-200 bg-white px-3 py-2 text-sm text-neutral-900 outline-none placeholder:text-neutral-400 focus:border-neutral-400 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-100"
                    />
                    <button
                        type="button"
                        disabled={busy || newOrgName.trim().length < 2}
                        onClick={() =>
                            void run(
                                () => createOrganization({ name: newOrgName }),
                                () => {
                                    setNewOrgName("");
                                    setShowNewOrg(false);
                                    setNotice("Organization created. You are OWNER.");
                                },
                            )
                        }
                        className="rounded-md bg-neutral-950 px-3 text-xs font-medium text-white disabled:opacity-40 dark:bg-white dark:text-neutral-950"
                    >
                        Create
                    </button>
                </div>
            )}

            {(error || notice) && (
                <div
                    role="alert"
                    className={`rounded-md border px-3 py-2 text-xs ${
                        error
                            ? "border-red-200 bg-red-50 text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300"
                            : "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300"
                    }`}
                >
                    {error ?? notice}
                    {lastInviteToken && !error && (
                        <>
                            {" "}
                            <a
                                href={`/invite/${lastInviteToken}`}
                                className="underline underline-offset-2"
                            >
                                Open invite link
                            </a>
                        </>
                    )}
                </div>
            )}

            {!organizationId && (
                <div className="rounded-lg border border-neutral-200 p-6 text-sm text-neutral-600 dark:border-neutral-800 dark:text-neutral-400">
                    You are not a member of any organization yet. Create one above or accept an
                    invitation link.
                </div>
            )}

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
                                            disabled={busy || !canManage}
                                            onChange={(e) =>
                                                void run(() =>
                                                    changeMemberRole({
                                                        membershipId: m.id,
                                                        role: e.target.value,
                                                    }),
                                                )
                                            }
                                            aria-label={`Role for ${m.email}`}
                                            className="rounded border border-neutral-200 bg-white px-2 py-1 font-mono text-[11px] text-neutral-700 disabled:opacity-50 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300"
                                        >
                                            {roleOptions.map((r) => (
                                                <option key={r} value={r}>
                                                    {r}
                                                </option>
                                            ))}
                                        </select>
                                    </td>
                                    <td className="px-4 py-2.5">
                                        <span className="rounded border border-emerald-300 bg-emerald-50 px-1.5 py-0.5 font-mono text-[10px] text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-400">
                                            {m.status}
                                        </span>
                                    </td>
                                    <td className="px-2 py-2.5 text-right">
                                        <button
                                            type="button"
                                            title="Remove member"
                                            disabled={busy || !canManage}
                                            onClick={() =>
                                                void run(() => removeMember({ membershipId: m.id }))
                                            }
                                            className="rounded p-1 text-neutral-400 hover:bg-red-50 hover:text-red-600 disabled:opacity-40 dark:hover:bg-red-950/40 dark:hover:text-red-400"
                                        >
                                            <Trash2 size={13} strokeWidth={1.5} />
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                    {members.length === 0 && (
                        <p className="px-4 py-6 text-center text-xs text-neutral-400">
                            No members
                        </p>
                    )}
                </div>

                {canManage && organizationId && (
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
                            onChange={(e) => setInviteRole(e.target.value as Role)}
                            aria-label="Invite role"
                            className="rounded-md border border-neutral-200 bg-white px-2 py-2 font-mono text-xs text-neutral-700 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300"
                        >
                            {roleOptions.map((r) => (
                                <option key={r} value={r}>
                                    {r}
                                </option>
                            ))}
                        </select>
                        <button
                            type="button"
                            onClick={invite}
                            disabled={busy || !inviteEmail.trim()}
                            className="flex items-center gap-1.5 rounded-md bg-neutral-950 px-3 text-xs font-medium text-white disabled:opacity-40 dark:bg-white dark:text-neutral-950"
                        >
                            <UserPlus size={14} strokeWidth={1.5} />
                            Invite
                        </button>
                    </div>
                )}
            </section>

            {pendingInvites.length > 0 && (
                <section>
                    <h2 className="mb-3 text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                        Pending invitations ({pendingInvites.length})
                    </h2>
                    <div className="divide-y divide-neutral-200 rounded-lg border border-neutral-200 dark:divide-neutral-800 dark:border-neutral-800">
                        {pendingInvites.map((i) => (
                            <div
                                key={i.id}
                                className="flex items-center gap-3 px-4 py-2.5 text-sm"
                            >
                                <div className="flex-1 truncate">
                                    <span className="font-mono text-xs text-neutral-800 dark:text-neutral-200">
                                        {i.email}
                                    </span>
                                    <a
                                        href={`/invite/${i.token}`}
                                        className="ml-2 font-mono text-[10px] text-neutral-500 underline underline-offset-2"
                                    >
                                        invite link
                                    </a>
                                    <span className="ml-2 font-mono text-[10px] text-neutral-400">
                                        until {i.expiresAt.slice(0, 10)}
                                    </span>
                                </div>
                                <span className="rounded border border-neutral-200 bg-neutral-50 px-1.5 py-0.5 font-mono text-[10px] text-neutral-600 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-400">
                                    {i.role}
                                </span>
                                {canManage && (
                                    <button
                                        type="button"
                                        title="Revoke invitation"
                                        disabled={busy}
                                        onClick={() =>
                                            void run(() => revokeInvitation({ invitationId: i.id }))
                                        }
                                        className="rounded p-1 text-neutral-400 hover:bg-red-50 hover:text-red-600 disabled:opacity-40 dark:hover:bg-red-950/40 dark:hover:text-red-400"
                                    >
                                        <Trash2 size={13} strokeWidth={1.5} />
                                    </button>
                                )}
                            </div>
                        ))}
                    </div>
                </section>
            )}

            <section>
                <h2 className="mb-3 text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                    Shared with
                </h2>
                <p className="mb-2 text-xs text-neutral-500 dark:text-neutral-400">
                    Explicit grants on boards in this organization (PostgreSQL · server-side ACL).
                </p>
                <div className="divide-y divide-neutral-200 rounded-lg border border-neutral-200 dark:divide-neutral-800 dark:border-neutral-800">
                    {shared.map((grant) => (
                        <div
                            key={grant.id}
                            className="flex items-center gap-3 px-4 py-2.5 text-sm"
                        >
                            <span className="flex-1 truncate font-mono text-xs text-neutral-800 dark:text-neutral-200">
                                {grant.principalLabel}
                                {grant.boardName && (
                                    <span className="ml-2 text-neutral-400">
                                        · {grant.boardName}
                                    </span>
                                )}
                            </span>
                            <span className="rounded border border-neutral-200 bg-neutral-50 px-1.5 py-0.5 font-mono text-[10px] text-neutral-600 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-400">
                                {grant.role}
                            </span>
                            <button
                                type="button"
                                title="Revoke grant"
                                disabled={busy}
                                onClick={() =>
                                    void run(
                                        () => revokeGrant({ grantId: grant.id }),
                                        () =>
                                            setShared((prev) =>
                                                prev.filter((g) => g.id !== grant.id),
                                            ),
                                    )
                                }
                                className="rounded p-1 text-neutral-400 hover:bg-red-50 hover:text-red-600 disabled:opacity-40 dark:hover:bg-red-950/40 dark:hover:text-red-400"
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

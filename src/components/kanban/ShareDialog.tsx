"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Globe, Lock, ShieldCheck, Trash2, X } from "lucide-react";
import type { GrantRole } from "@/lib/acl";
import type { BoardVisibility, Grant } from "@/lib/types";
import {
    addGrant as addGrantAction,
    revokeGrant,
    setBoardVisibility,
    type ActionResult,
} from "@/app/(app)/boards/actions";

const VISIBILITIES: {
    value: BoardVisibility;
    label: string;
    hint: string;
    icon: typeof Lock;
}[] = [
    {
        value: "PRIVATE",
        label: "Private",
        hint: "Only people with an explicit grant",
        icon: Lock,
    },
    {
        value: "ORG",
        label: "Organization",
        hint: "Everyone in the workspace can view",
        icon: Globe,
    },
    {
        value: "RESTRICTED",
        label: "Restricted",
        hint: "Only selected groups and members",
        icon: ShieldCheck,
    },
];

const ROLES: GrantRole[] = ["OWNER", "ADMIN", "MEMBER", "VIEWER"];

export function ShareDialog({
    boardKey,
    boardName,
    initialVisibility,
    initialGrants,
    canAssignRoles,
    onClose,
}: {
    boardKey: string;
    boardName: string;
    initialVisibility: BoardVisibility;
    initialGrants: Grant[];
    canAssignRoles: GrantRole[];
    onClose: () => void;
}) {
    const router = useRouter();
    const [visibility, setVisibility] =
        useState<BoardVisibility>(initialVisibility);
    const [grants, setGrants] = useState<Grant[]>(initialGrants);
    const [email, setEmail] = useState("");
    const [role, setRole] = useState<GrantRole>("MEMBER");
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const canShare = canAssignRoles.length > 0;
    const roleOptions = canShare
        ? ROLES.filter((r) => canAssignRoles.includes(r))
        : [];

    useEffect(() => {
        function onKeyDown(e: KeyboardEvent) {
            if (e.key === "Escape") onClose();
        }
        window.addEventListener("keydown", onKeyDown);
        return () => window.removeEventListener("keydown", onKeyDown);
    }, [onClose]);

    async function run(fn: () => Promise<ActionResult>, onOk: () => void) {
        setBusy(true);
        setError(null);
        try {
            const result = await fn();
            if ("error" in result) {
                setError(result.error);
            } else {
                onOk();
                router.refresh();
            }
        } catch {
            setError("Request failed. Please try again.");
        } finally {
            setBusy(false);
        }
    }

    function changeVisibility(value: BoardVisibility) {
        if (!canShare || busy) return;
        void run(
            () => setBoardVisibility({ boardKey, visibility: value }),
            () => setVisibility(value),
        );
    }

    function addGrant() {
        const label = email.trim();
        if (!label || busy || !canShare) return;
        void run(
            () => addGrantAction({ boardKey, email: label, role }),
            () => {
                setGrants((prev) => [
                    ...prev.filter((g) => g.principalLabel.toLowerCase() !== label.toLowerCase()),
                    { id: `grant-${label}`, principalLabel: label, role },
                ]);
                setEmail("");
            },
        );
    }

    function removeGrant(grantId: string) {
        if (!canShare || busy) return;
        void run(
            () => revokeGrant({ grantId }),
            () => setGrants((prev) => prev.filter((g) => g.id !== grantId)),
        );
    }

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div
                className="absolute inset-0 bg-black/30 dark:bg-black/60"
                onClick={onClose}
            />
            <div
                role="dialog"
                aria-modal="true"
                aria-label="Share board"
                className="relative w-full max-w-lg rounded-lg border border-neutral-200 bg-white shadow-xl dark:border-neutral-800 dark:bg-neutral-950"
            >
                <div className="flex items-center justify-between border-b border-neutral-200 px-5 py-4 dark:border-neutral-800">
                    <div>
                        <h2 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                            Share “{boardName}”
                        </h2>
                        <p className="font-mono text-[10px] uppercase tracking-wide text-neutral-500">
                            Visibility &amp; grants · PostgreSQL · server-side ACL
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        title="Close"
                        className="rounded p-1 text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900 dark:hover:bg-neutral-900 dark:hover:text-neutral-100"
                    >
                        <X size={16} strokeWidth={1.5} />
                    </button>
                </div>

                <div className="space-y-5 p-5">
                    {error && (
                        <div
                            role="alert"
                            className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300"
                        >
                            {error}
                        </div>
                    )}

                    <div>
                        <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-neutral-500">
                            Visibility
                        </h3>
                        <div className="space-y-1.5">
                            {VISIBILITIES.map((item) => {
                                const Icon = item.icon;
                                const selected = visibility === item.value;
                                return (
                                    <button
                                        key={item.value}
                                        type="button"
                                        disabled={!canShare || busy}
                                        onClick={() => changeVisibility(item.value)}
                                        className={`flex w-full items-center gap-3 rounded-md border px-3 py-2.5 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-70 ${
                                            selected
                                                ? "border-neutral-900 bg-neutral-50 dark:border-neutral-200 dark:bg-neutral-900"
                                                : "border-neutral-200 hover:bg-neutral-50 dark:border-neutral-800 dark:hover:bg-neutral-900/60"
                                        }`}
                                    >
                                        <Icon
                                            size={15}
                                            strokeWidth={1.5}
                                            className="text-neutral-600 dark:text-neutral-400"
                                        />
                                        <span className="flex-1">
                                            <span className="block text-sm font-medium text-neutral-900 dark:text-neutral-100">
                                                {item.label}
                                            </span>
                                            <span className="block text-xs text-neutral-500 dark:text-neutral-400">
                                                {item.hint}
                                            </span>
                                        </span>
                                        <span className="font-mono text-[10px] text-neutral-500">
                                            {item.value}
                                        </span>
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    <div>
                        <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-neutral-500">
                            Shared with ({grants.length})
                        </h3>
                        <div className="divide-y divide-neutral-200 rounded-md border border-neutral-200 dark:divide-neutral-800 dark:border-neutral-800">
                            {grants.map((grant) => (
                                <div
                                    key={grant.id}
                                    className="flex items-center gap-2 px-3 py-2"
                                >
                                    <span className="flex-1 truncate font-mono text-xs text-neutral-800 dark:text-neutral-200">
                                        {grant.principalLabel}
                                    </span>
                                    <span className="rounded border border-neutral-200 bg-neutral-50 px-1.5 py-0.5 font-mono text-[10px] text-neutral-600 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-400">
                                        {grant.role}
                                    </span>
                                    {canShare && (
                                        <button
                                            type="button"
                                            title="Revoke grant"
                                            disabled={busy}
                                            onClick={() => removeGrant(grant.id)}
                                            className="rounded p-1 text-neutral-400 hover:bg-red-50 hover:text-red-600 disabled:opacity-40 dark:hover:bg-red-950/40 dark:hover:text-red-400"
                                        >
                                            <Trash2 size={13} strokeWidth={1.5} />
                                        </button>
                                    )}
                                </div>
                            ))}
                            {grants.length === 0 && (
                                <p className="px-3 py-4 text-center text-xs text-neutral-400">
                                    No explicit grants
                                </p>
                            )}
                        </div>

                        {canShare && (
                            <div className="mt-3 flex gap-2">
                                <input
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    onKeyDown={(e) => e.key === "Enter" && addGrant()}
                                    placeholder="member@example.com"
                                    className="flex-1 rounded-md border border-neutral-200 bg-neutral-50 px-3 py-1.5 text-sm text-neutral-900 outline-none placeholder:text-neutral-400 focus:border-neutral-400 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-100"
                                />
                                <select
                                    value={role}
                                    onChange={(e) => setRole(e.target.value as GrantRole)}
                                    aria-label="Grant role"
                                    className="rounded-md border border-neutral-200 bg-white px-2 py-1.5 font-mono text-xs text-neutral-700 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300"
                                >
                                    {roleOptions.map((r) => (
                                        <option key={r} value={r}>
                                            {r}
                                        </option>
                                    ))}
                                </select>
                                <button
                                    type="button"
                                    onClick={addGrant}
                                    disabled={busy || !email.trim()}
                                    className="rounded-md bg-neutral-950 px-3 text-xs font-medium text-white disabled:opacity-40 dark:bg-white dark:text-neutral-950"
                                >
                                    Add
                                </button>
                            </div>
                        )}
                    </div>
                </div>

                <div className="flex items-center justify-between border-t border-neutral-200 px-5 py-3 dark:border-neutral-800">
                    <span className="font-mono text-[10px] text-neutral-400">
                        {canShare ? `can assign: ${canAssignRoles.join(", ")}` : "read-only access"}
                    </span>
                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-md border border-neutral-200 px-3 py-1.5 text-xs font-medium text-neutral-700 hover:bg-neutral-50 dark:border-neutral-800 dark:text-neutral-300 dark:hover:bg-neutral-900"
                    >
                        Done
                    </button>
                </div>
            </div>
        </div>
    );
}

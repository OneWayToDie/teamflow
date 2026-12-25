"use client";

import { useEffect, useState } from "react";
import { Globe, Lock, ShieldCheck, Trash2, X } from "lucide-react";
import type { BoardVisibility, Grant } from "@/lib/types";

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

const ROLES: Grant["role"][] = ["OWNER", "ADMIN", "MEMBER", "VIEWER"];

export function ShareDialog({
    boardName,
    initialVisibility = "ORG",
    initialGrants,
    onClose,
}: {
    boardName: string;
    initialVisibility?: BoardVisibility;
    initialGrants: Grant[];
    onClose: () => void;
}) {
    const [visibility, setVisibility] =
        useState<BoardVisibility>(initialVisibility);
    const [grants, setGrants] = useState<Grant[]>(initialGrants);
    const [email, setEmail] = useState("");
    const [role, setRole] = useState<Grant["role"]>("MEMBER");

    useEffect(() => {
        function onKeyDown(e: KeyboardEvent) {
            if (e.key === "Escape") onClose();
        }
        window.addEventListener("keydown", onKeyDown);
        return () => window.removeEventListener("keydown", onKeyDown);
    }, [onClose]);

    function addGrant() {
        const label = email.trim();
        if (!label) return;
        setGrants((prev) => [
            ...prev,
            { id: `grant-${Date.now()}`, principalLabel: label, role },
        ]);
        setEmail("");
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
                            Visibility & grants · mock (UI-4)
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
                                        onClick={() => setVisibility(item.value)}
                                        className={`flex w-full items-center gap-3 rounded-md border px-3 py-2.5 text-left transition-colors ${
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
                                    <button
                                        type="button"
                                        title="Revoke (mock)"
                                        onClick={() =>
                                            setGrants((prev) =>
                                                prev.filter((g) => g.id !== grant.id),
                                            )
                                        }
                                        className="rounded p-1 text-neutral-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40 dark:hover:text-red-400"
                                    >
                                        <Trash2 size={13} strokeWidth={1.5} />
                                    </button>
                                </div>
                            ))}
                            {grants.length === 0 && (
                                <p className="px-3 py-4 text-center text-xs text-neutral-400">
                                    No explicit grants
                                </p>
                            )}
                        </div>

                        <div className="mt-3 flex gap-2">
                            <input
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                onKeyDown={(e) => e.key === "Enter" && addGrant()}
                                placeholder="name@example.com"
                                className="flex-1 rounded-md border border-neutral-200 bg-neutral-50 px-3 py-1.5 text-sm text-neutral-900 outline-none placeholder:text-neutral-400 focus:border-neutral-400 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-100"
                            />
                            <select
                                value={role}
                                onChange={(e) =>
                                    setRole(e.target.value as Grant["role"])
                                }
                                aria-label="Grant role"
                                className="rounded-md border border-neutral-200 bg-white px-2 py-1.5 font-mono text-xs text-neutral-700 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300"
                            >
                                {ROLES.map((r) => (
                                    <option key={r} value={r}>
                                        {r}
                                    </option>
                                ))}
                            </select>
                            <button
                                type="button"
                                onClick={addGrant}
                                disabled={!email.trim()}
                                className="rounded-md bg-neutral-950 px-3 text-xs font-medium text-white disabled:opacity-40 dark:bg-white dark:text-neutral-950"
                            >
                                Add
                            </button>
                        </div>
                    </div>
                </div>

                <div className="flex items-center justify-between border-t border-neutral-200 px-5 py-3 dark:border-neutral-800">
                    <span className="font-mono text-[10px] text-neutral-400">
                        Server-side ACL — Ф4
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

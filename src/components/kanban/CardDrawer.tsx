import { useEffect } from "react";
import { Calendar, MessageSquare, Trash2, X } from "lucide-react";
import type { Card, UserLite } from "@/lib/types";

export function CardDrawer({
    card,
    columnTitle,
    users,
    readOnly = false,
    onClose,
    onUpdate,
    onDelete,
}: {
    card: Card;
    columnTitle: string;
    users: UserLite[];
    readOnly?: boolean;
    onClose: () => void;
    onUpdate: (patch: Partial<Card>) => void;
    onDelete: () => void;
}) {
    useEffect(() => {
        function onKeyDown(e: KeyboardEvent) {
            if (e.key === "Escape") onClose();
        }
        window.addEventListener("keydown", onKeyDown);
        return () => window.removeEventListener("keydown", onKeyDown);
    }, [onClose]);

    return (
        <div className="fixed inset-0 z-50 flex justify-end">
            <div
                className="flex-1 bg-black/30 dark:bg-black/60"
                onClick={onClose}
            />
            <aside className="flex h-full w-full max-w-md flex-col border-l border-neutral-200 bg-white shadow-xl dark:border-neutral-800 dark:bg-neutral-950">
                <div className="flex h-14 shrink-0 items-center justify-between border-b border-neutral-200 px-5 dark:border-neutral-800">
                    <span className="font-mono text-[11px] uppercase tracking-wide text-neutral-500">
                        {columnTitle} / {card.id}
                    </span>
                    <button
                        type="button"
                        onClick={onClose}
                        title="Close"
                        className="rounded p-1 text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900 dark:hover:bg-neutral-900 dark:hover:text-neutral-100"
                    >
                        <X size={16} strokeWidth={1.5} />
                    </button>
                </div>

                <div className="flex-1 space-y-6 overflow-y-auto p-5">
                    <input
                        value={card.title}
                        disabled={readOnly}
                        onChange={(e) => onUpdate({ title: e.target.value })}
                        aria-label="Card title"
                        className="w-full text-lg font-semibold tracking-tight text-neutral-900 outline-none disabled:opacity-70 dark:text-neutral-100"
                    />

                    <div className="grid grid-cols-2 gap-3 rounded-md border border-neutral-200 p-3 dark:border-neutral-800">
                        <label className="flex flex-col gap-1 text-[11px] font-medium uppercase tracking-wide text-neutral-500">
                            Assignee
                            <select
                                disabled={readOnly}
                                value={card.assigneeId ?? ""}
                                onChange={(e) =>
                                    onUpdate({ assigneeId: e.target.value || undefined })
                                }
                                className="rounded border border-neutral-200 bg-white px-2 py-1.5 text-sm font-normal normal-case text-neutral-900 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-100"
                            >
                                <option value="">Unassigned</option>
                                {users.map((u) => (
                                    <option key={u.id} value={u.id}>
                                        {u.name}
                                    </option>
                                ))}
                            </select>
                        </label>
                        <label className="flex flex-col gap-1 text-[11px] font-medium uppercase tracking-wide text-neutral-500">
                            Due date
                            <input
                                type="date"
                                disabled={readOnly}
                                value={card.dueDate ?? ""}
                                onChange={(e) =>
                                    onUpdate({ dueDate: e.target.value || undefined })
                                }
                                className="rounded border border-neutral-200 bg-white px-2 py-1.5 text-sm font-normal text-neutral-900 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-100"
                            />
                        </label>
                    </div>

                    <div>
                        <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-neutral-500">
                            Description
                        </h3>
                        <textarea
                            disabled={readOnly}
                            value={card.description ?? ""}
                            onChange={(e) => onUpdate({ description: e.target.value })}
                            placeholder="Add a description…"
                            rows={4}
                            className="w-full rounded-md border border-neutral-200 bg-neutral-50 p-3 text-sm text-neutral-900 outline-none placeholder:text-neutral-400 focus:border-neutral-400 dark:border-neutral-800 dark:bg-neutral-900/50 dark:text-neutral-100"
                        />
                    </div>

                    <div>
                        <h3 className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-neutral-500">
                            <MessageSquare size={13} strokeWidth={1.5} />
                            Activity ({card.commentsCount})
                        </h3>
                        <p className="rounded-md border border-dashed border-neutral-200 p-4 text-center text-xs text-neutral-400 dark:border-neutral-800 dark:text-neutral-600">
                            Комментарии и активность — позже (Ф5 / чат)
                        </p>
                    </div>
                </div>

                <div className="flex shrink-0 items-center justify-between border-t border-neutral-200 px-5 py-3 dark:border-neutral-800">
                    {!readOnly ? (
                        <button
                            type="button"
                            onClick={onDelete}
                            className="flex items-center gap-1.5 rounded-md px-2 py-1.5 text-xs text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40"
                        >
                            <Trash2 size={14} strokeWidth={1.5} />
                            Delete card
                        </button>
                    ) : (
                        <span className="text-xs text-neutral-400">Read-only access</span>
                    )}
                    <span className="flex items-center gap-1 font-mono text-[10px] text-neutral-400">
                        <Calendar size={11} strokeWidth={1.5} />
                        {readOnly ? "VIEWER" : "saved to PostgreSQL"}
                    </span>
                </div>
            </aside>
        </div>
    );
}

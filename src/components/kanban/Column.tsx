import { useState } from "react";
import { useDroppable } from "@dnd-kit/core";
import {
    SortableContext,
    verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { MoreHorizontal, Plus, X } from "lucide-react";
import { CardItem } from "./CardItem";
import type { Column as ColumnType, UserLite } from "@/lib/types";

export function Column({
    column,
    users,
    canWrite = true,
    isAdding = false,
    onStartAdd,
    onCancelAdd,
    onSubmitAdd,
    onOpenCard,
}: {
    column: ColumnType;
    users: UserLite[];
    canWrite?: boolean;
    isAdding?: boolean;
    onStartAdd?: (columnId: string) => void;
    onCancelAdd?: () => void;
    onSubmitAdd?: (columnId: string, title: string) => void;
    onOpenCard?: (cardId: string) => void;
}) {
    const [draft, setDraft] = useState("");
    const { setNodeRef, isOver } = useDroppable({
        id: column.id,
        data: { type: "column", columnId: column.id },
    });
    const userById = new Map(users.map((u) => [u.id, u]));

    function submit() {
        const title = draft.trim();
        if (!title || !onSubmitAdd) return;
        onSubmitAdd(column.id, title);
        setDraft("");
    }

    return (
        <section
            ref={setNodeRef}
            className={`flex w-72 shrink-0 flex-col rounded-lg border bg-neutral-50/70 transition-colors dark:bg-neutral-900/40 ${
                isOver
                    ? "border-neutral-400 dark:border-neutral-600"
                    : "border-neutral-200 dark:border-neutral-800"
            }`}
        >
            <div className="flex items-center gap-2 border-b border-neutral-200 px-3 py-2.5 dark:border-neutral-800">
                <h2 className="text-xs font-semibold uppercase tracking-wide text-neutral-700 dark:text-neutral-300">
                    {column.title}
                </h2>
                <span className="rounded bg-neutral-200/80 px-1.5 py-0.5 font-mono text-[10px] text-neutral-600 dark:bg-neutral-800 dark:text-neutral-400">
                    {column.cards.length}
                </span>
                <div className="ml-auto flex items-center gap-0.5 text-neutral-500">
                    {canWrite && (
                        <button
                            type="button"
                            title="Add card"
                            onClick={() => onStartAdd?.(column.id)}
                            className="rounded p-1 hover:bg-neutral-200 hover:text-neutral-900 dark:hover:bg-neutral-800 dark:hover:text-neutral-100"
                        >
                            <Plus size={14} strokeWidth={1.5} />
                        </button>
                    )}
                    <button
                        type="button"
                        title="Column actions — позже"
                        className="rounded p-1 hover:bg-neutral-200 hover:text-neutral-900 dark:hover:bg-neutral-800 dark:hover:text-neutral-100"
                    >
                        <MoreHorizontal size={14} strokeWidth={1.5} />
                    </button>
                </div>
            </div>

            <SortableContext
                items={column.cards.map((c) => c.id)}
                strategy={verticalListSortingStrategy}
            >
                <div className="flex flex-1 flex-col gap-2 p-2">
                    {column.cards.map((card) => (
                        <CardItem
                            key={card.id}
                            card={card}
                            assignee={
                                card.assigneeId
                                    ? userById.get(card.assigneeId)
                                    : undefined
                            }
                            onOpen={onOpenCard ? () => onOpenCard(card.id) : undefined}
                        />
                    ))}
                    {column.cards.length === 0 && !isAdding && (
                        <p className="py-6 text-center text-xs text-neutral-400 dark:text-neutral-600">
                            No cards
                        </p>
                    )}

                    {isAdding && (
                        <div className="rounded-md border border-neutral-300 bg-white p-2 dark:border-neutral-700 dark:bg-neutral-900">
                            <input
                                autoFocus
                                value={draft}
                                onChange={(e) => setDraft(e.target.value)}
                                onKeyDown={(e) => {
                                    if (e.key === "Enter") submit();
                                    if (e.key === "Escape") onCancelAdd?.();
                                }}
                                placeholder="Card title…"
                                className="w-full bg-transparent text-sm text-neutral-900 outline-none placeholder:text-neutral-400 dark:text-neutral-100"
                            />
                            <div className="mt-2 flex items-center gap-1.5">
                                <button
                                    type="button"
                                    onClick={submit}
                                    disabled={!draft.trim()}
                                    className="rounded bg-neutral-950 px-2 py-1 text-xs font-medium text-white disabled:opacity-40 dark:bg-white dark:text-neutral-950"
                                >
                                    Add card
                                </button>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setDraft("");
                                        onCancelAdd?.();
                                    }}
                                    title="Cancel"
                                    className="rounded p-1 text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                                >
                                    <X size={14} strokeWidth={1.5} />
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            </SortableContext>

            {canWrite && !isAdding && (
                <div className="p-2 pt-0">
                    <button
                        type="button"
                        onClick={() => onStartAdd?.(column.id)}
                        className="flex w-full items-center justify-center gap-1.5 rounded-md border border-dashed border-neutral-300 py-1.5 text-xs text-neutral-500 hover:border-neutral-400 hover:bg-white hover:text-neutral-900 dark:border-neutral-700 dark:hover:border-neutral-600 dark:hover:bg-neutral-900 dark:hover:text-neutral-100"
                    >
                        <Plus size={13} strokeWidth={1.5} />
                        Add card
                    </button>
                </div>
            )}
        </section>
    );
}

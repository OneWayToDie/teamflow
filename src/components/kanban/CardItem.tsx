import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Calendar, GripVertical, MessageSquare } from "lucide-react";
import type { Card, UserLite } from "@/lib/types";

export function CardItem({
    card,
    assignee,
    onOpen,
}: {
    card: Card;
    assignee?: UserLite;
    onOpen?: () => void;
}) {
    const {
        attributes,
        listeners,
        setNodeRef,
        transform,
        transition,
        isDragging,
    } = useSortable({ id: card.id, data: { type: "card" } });

    return (
        <button
            ref={setNodeRef}
            type="button"
            onClick={onOpen}
            style={{
                transform: CSS.Transform.toString(transform),
                transition,
                opacity: isDragging ? 0.5 : 1,
                zIndex: isDragging ? 20 : undefined,
            }}
            {...attributes}
            {...listeners}
            className={`relative w-full touch-none rounded-md border border-neutral-200 bg-white p-3 text-left shadow-[0_1px_2px_rgba(0,0,0,0.03)] transition-colors hover:border-neutral-300 dark:border-neutral-800 dark:bg-neutral-900/60 dark:hover:border-neutral-700 ${onOpen ? "cursor-grab active:cursor-grabbing" : "cursor-default"}`}
        >
            {card.labels.length > 0 && (
                <div className="mb-2 flex flex-wrap items-center gap-1">
                    <GripVertical
                        size={12}
                        strokeWidth={1.5}
                        className="mr-auto text-neutral-300 dark:text-neutral-700"
                    />
                    {card.labels.map((label) => (
                        <span
                            key={label}
                            className="rounded border border-neutral-200 bg-neutral-50 px-1.5 py-0.5 font-mono text-[10px] text-neutral-600 dark:border-neutral-700 dark:bg-neutral-800/80 dark:text-neutral-300"
                        >
                            {label}
                        </span>
                    ))}
                </div>
            )}
            {card.labels.length === 0 && (
                <GripVertical
                    size={12}
                    strokeWidth={1.5}
                    className="mb-1 text-neutral-300 dark:text-neutral-700"
                />
            )}

            <h3 className="text-sm font-medium leading-snug text-neutral-900 dark:text-neutral-100">
                {card.title}
            </h3>

            <div className="mt-3 flex items-center gap-3 text-xs text-neutral-500 dark:text-neutral-400">
                {card.commentsCount > 0 && (
                    <span className="flex items-center gap-1 font-mono text-[11px]">
                        <MessageSquare size={12} strokeWidth={1.5} />
                        {card.commentsCount}
                    </span>
                )}
                {card.dueDate && (
                    <span className="flex items-center gap-1 font-mono text-[11px]">
                        <Calendar size={12} strokeWidth={1.5} />
                        {card.dueDate}
                    </span>
                )}
                {assignee && (
                    <span
                        className={`ml-auto flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-semibold text-white ${assignee.avatarColor}`}
                        title={`${assignee.name} (${assignee.email})`}
                    >
                        {assignee.name[0]}
                    </span>
                )}
            </div>
        </button>
    );
}

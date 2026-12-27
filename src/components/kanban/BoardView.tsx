import { Share2 } from "lucide-react";
import { Column } from "./Column";
import type { Board, BoardVisibility, UserLite } from "@/lib/types";

export function BoardView({
    board,
    users,
    visibility = "ORG",
    canWrite = true,
    canShare = false,
    addingColumnId = null,
    onStartAdd,
    onCancelAdd,
    onAddCard,
    onOpenCard,
    onShare,
}: {
    board: Board;
    users: UserLite[];
    visibility?: BoardVisibility;
    canWrite?: boolean;
    canShare?: boolean;
    addingColumnId?: string | null;
    onStartAdd?: (columnId: string) => void;
    onCancelAdd?: () => void;
    onAddCard?: (columnId: string, title: string) => void;
    onOpenCard?: (cardId: string) => void;
    onShare?: () => void;
}) {
    const cardCount = board.columns.reduce((n, c) => n + c.cards.length, 0);

    return (
        <div className="flex h-full flex-col">
            <div className="flex shrink-0 flex-wrap items-center gap-3 border-b border-neutral-200 pb-4 dark:border-neutral-800">
                <h1 className="text-xl font-semibold tracking-tight text-neutral-900 dark:text-neutral-100">
                    {board.name}
                </h1>
                <span className="rounded border border-neutral-200 bg-neutral-50 px-1.5 py-0.5 font-mono text-[10px] text-neutral-600 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-400">
                    {visibility}
                </span>
                <span className="font-mono text-xs text-neutral-500 dark:text-neutral-400">
                    {board.columns.length} columns · {cardCount} cards
                </span>
                {canShare && (
                    <button
                        type="button"
                        onClick={onShare}
                        title="Share / Access"
                        className="ml-auto flex h-8 items-center gap-1.5 rounded-md border border-neutral-200 bg-white px-3 text-xs font-medium text-neutral-700 hover:bg-neutral-50 dark:border-neutral-800 dark:bg-neutral-950 dark:text-neutral-300 dark:hover:bg-neutral-900"
                    >
                        <Share2 size={13} strokeWidth={1.5} />
                        Share
                    </button>
                )}
            </div>

            <div className="flex flex-1 gap-3 overflow-x-auto py-4">
                {board.columns.map((column) => (
                    <Column
                        key={column.id}
                        column={column}
                        users={users}
                        canWrite={canWrite}
                        isAdding={addingColumnId === column.id}
                        onStartAdd={onStartAdd}
                        onCancelAdd={onCancelAdd}
                        onSubmitAdd={onAddCard}
                        onOpenCard={onOpenCard}
                    />
                ))}
            </div>
        </div>
    );
}

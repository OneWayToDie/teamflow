"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
    closestCorners,
    DndContext,
    KeyboardSensor,
    PointerSensor,
    useSensor,
    useSensors,
    type DragEndEvent,
    type DragOverEvent,
} from "@dnd-kit/core";
import { arrayMove, sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import { BoardView } from "./BoardView";
import { CardDrawer } from "./CardDrawer";
import { ShareDialog } from "./ShareDialog";
import type { GrantRole } from "@/lib/acl";
import type {
    Board,
    BoardVisibility,
    Card,
    Column as ColumnType,
    Grant,
    UserLite,
} from "@/lib/types";
import {
    createCard,
    deleteCard,
    moveCard,
    updateCard as updateCardAction,
} from "@/app/(app)/boards/actions";

export function BoardClient({
    board,
    users,
    boardKey,
    visibility,
    initialGrants,
    canWrite,
    canAssignRoles,
}: {
    board: Board;
    users: UserLite[];
    boardKey: string;
    visibility: BoardVisibility;
    initialGrants: Grant[];
    canWrite: boolean;
    canAssignRoles: GrantRole[];
}) {
    const router = useRouter();
    const [columns, setColumns] = useState<ColumnType[]>(board.columns);
    const [addingColumnId, setAddingColumnId] = useState<string | null>(null);
    const [selectedCardId, setSelectedCardId] = useState<string | null>(null);
    const [shareOpen, setShareOpen] = useState(false);
    const [error, setError] = useState<string | null>(null);

    // Редактирование поля в Drawer приходит по каждому keystroke:
    // склеиваем patch и отправляем на сервер с коротким debounce.
    const pendingPatches = useRef(new Map<string, Partial<Card>>());
    const pendingTimers = useRef(new Map<string, ReturnType<typeof setTimeout>>());

    const sensors = useSensors(
        useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
        useSensor(KeyboardSensor, {
            coordinateGetter: sortableKeyboardCoordinates,
        }),
    );

    useEffect(() => {
        const timers = pendingTimers.current;
        return () => {
            for (const timer of timers.values()) clearTimeout(timer);
        };
    }, []);

    const reportError = useCallback(
        (message: string) => {
            setError(message);
            router.refresh();
        },
        [router],
    );

    const persistPatch = useCallback(
        (cardId: string) => {
            const timer = pendingTimers.current.get(cardId);
            if (timer) clearTimeout(timer);
            pendingTimers.current.delete(cardId);
            const patch = pendingPatches.current.get(cardId);
            if (!patch) return;
            pendingPatches.current.delete(cardId);
            void updateCardAction({ boardKey, cardId, patch }).then((result) => {
                if ("error" in result) reportError(result.error);
            });
        },
        [boardKey, reportError],
    );

    const selected = columns
        .flatMap((col) =>
            col.cards.map((card) => ({ card, columnTitle: col.title })),
        )
        .find((entry) => entry.card.id === selectedCardId);

    const addCard = useCallback(
        (columnId: string, title: string) => {
            if (!canWrite) return;
            const tempId = `card-${Date.now()}`;
            setColumns((prev) =>
                prev.map((col) =>
                    col.id === columnId
                        ? {
                              ...col,
                              cards: [
                                  ...col.cards,
                                  {
                                      id: tempId,
                                      title,
                                      labels: [],
                                      commentsCount: 0,
                                  },
                              ],
                          }
                        : col,
                ),
            );
            setAddingColumnId(null);
            void createCard({ boardKey, columnId, title }).then((result) => {
                if ("error" in result) {
                    reportError(result.error);
                    return;
                }
                const created = result.card;
                if (created) {
                    setColumns((prev) =>
                        prev.map((col) =>
                            col.id === columnId
                                ? {
                                      ...col,
                                      cards: col.cards.map((c) =>
                                          c.id === tempId ? created : c,
                                      ),
                                  }
                                : col,
                        ),
                    );
                }
            });
        },
        [boardKey, canWrite, reportError],
    );

    const updateCard = useCallback(
        (cardId: string, patch: Partial<Card>) => {
            if (!canWrite) return;
            setColumns((prev) =>
                prev.map((col) => ({
                    ...col,
                    cards: col.cards.map((card) =>
                        card.id === cardId ? { ...card, ...patch } : card,
                    ),
                })),
            );
            pendingPatches.current.set(cardId, {
                ...(pendingPatches.current.get(cardId) ?? {}),
                ...patch,
            });
            const previous = pendingTimers.current.get(cardId);
            if (previous) clearTimeout(previous);
            pendingTimers.current.set(
                cardId,
                setTimeout(() => persistPatch(cardId), 350),
            );
        },
        [canWrite, persistPatch],
    );

    const deleteCardAction = useCallback(
        (cardId: string) => {
            if (!canWrite) return;
            const timer = pendingTimers.current.get(cardId);
            if (timer) clearTimeout(timer);
            pendingTimers.current.delete(cardId);
            pendingPatches.current.delete(cardId);
            setColumns((prev) =>
                prev.map((col) => ({
                    ...col,
                    cards: col.cards.filter((card) => card.id !== cardId),
                })),
            );
            setSelectedCardId(null);
            void deleteCard({ boardKey, cardId }).then((result) => {
                if ("error" in result) reportError(result.error);
            });
        },
        [boardKey, canWrite, reportError],
    );

    const closeDrawer = useCallback(() => {
        if (selectedCardId) persistPatch(selectedCardId);
        setSelectedCardId(null);
    }, [persistPatch, selectedCardId]);

    // Move between columns during the drag so the target column visibly updates.
    function onDragOver(event: DragOverEvent) {
        if (!canWrite) return;
        const { active, over } = event;
        if (!over) return;
        const activeId = String(active.id);
        const overId = String(over.id);
        if (activeId === overId) return;

        setColumns((prev) => {
            const from = prev.find((col) =>
                col.cards.some((card) => card.id === activeId),
            );
            const to = prev.find(
                (col) => col.id === overId || col.cards.some((c) => c.id === overId),
            );
            if (!from || !to || from.id === to.id) return prev;

            const activeIndex = from.cards.findIndex((c) => c.id === activeId);
            const overIndex = to.cards.findIndex((c) => c.id === overId);
            const insertAt = overIndex >= 0 ? overIndex : to.cards.length;
            const moved = from.cards[activeIndex];

            return prev.map((col) => {
                if (col.id === from.id) {
                    return {
                        ...col,
                        cards: col.cards.filter((c) => c.id !== activeId),
                    };
                }
                if (col.id === to.id) {
                    const next = [...col.cards];
                    next.splice(insertAt, 0, moved);
                    return { ...col, cards: next };
                }
                return col;
            });
        });
    }

    // Reorder inside the destination column on drop, then persist the final position.
    function onDragEnd(event: DragEndEvent) {
        if (!canWrite) return;
        const { active, over } = event;
        if (!over) return;
        const activeId = String(active.id);
        const overId = String(over.id);

        const from = columns.find((col) =>
            col.cards.some((card) => card.id === activeId),
        );
        const to = columns.find(
            (col) => col.id === overId || col.cards.some((c) => c.id === overId),
        );
        if (!from || !to) return;

        let next: ColumnType[];
        let toIndex: number;
        if (from.id === to.id) {
            const oldIndex = from.cards.findIndex((c) => c.id === activeId);
            const overIndex = to.cards.findIndex((c) => c.id === overId);
            if (overIndex < 0 || oldIndex === overIndex) return;
            toIndex = overIndex;
            next = columns.map((col) =>
                col.id === from.id
                    ? { ...col, cards: arrayMove(col.cards, oldIndex, overIndex) }
                    : col,
            );
        } else {
            const overIndex = to.cards.findIndex((c) => c.id === overId);
            toIndex = overIndex >= 0 ? overIndex : to.cards.length;
            const moved = from.cards.find((c) => c.id === activeId);
            if (!moved) return;
            next = columns.map((col) => {
                if (col.id === from.id) {
                    return {
                        ...col,
                        cards: col.cards.filter((c) => c.id !== activeId),
                    };
                }
                if (col.id === to.id) {
                    const arr = [...col.cards];
                    arr.splice(toIndex, 0, moved);
                    return { ...col, cards: arr };
                }
                return col;
            });
        }

        setColumns(next);
        void moveCard({ boardKey, cardId: activeId, toColumnId: to.id, toIndex }).then(
            (result) => {
                if ("error" in result) reportError(result.error);
            },
        );
    }

    return (
        <div className="flex h-full flex-col">
            {error && (
                <div
                    role="alert"
                    className="mb-3 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300"
                >
                    {error}
                </div>
            )}
            <DndContext
                // Явный стабильный id: иначе @dnd-kit/utilities.useUniqueId
                // использует модульный счётчик и SSR/клиент расходятся в aria-describedby.
                id={`dnd-${board.id}`}
                sensors={sensors}
                collisionDetection={closestCorners}
                onDragOver={onDragOver}
                onDragEnd={onDragEnd}
            >
                <BoardView
                    board={{ ...board, columns }}
                    users={users}
                    visibility={visibility}
                    canWrite={canWrite}
                    canShare={canAssignRoles.length > 0}
                    addingColumnId={addingColumnId}
                    onStartAdd={canWrite ? setAddingColumnId : undefined}
                    onCancelAdd={() => setAddingColumnId(null)}
                    onAddCard={addCard}
                    onOpenCard={setSelectedCardId}
                    onShare={() => setShareOpen(true)}
                />

                {selected && (
                    <CardDrawer
                        card={selected.card}
                        columnTitle={selected.columnTitle}
                        users={users}
                        readOnly={!canWrite}
                        onClose={closeDrawer}
                        onUpdate={(patch) => updateCard(selected.card.id, patch)}
                        onDelete={() => deleteCardAction(selected.card.id)}
                    />
                )}

                {shareOpen && (
                    <ShareDialog
                        boardKey={boardKey}
                        boardName={board.name}
                        initialVisibility={visibility}
                        initialGrants={initialGrants}
                        canAssignRoles={canAssignRoles}
                        onClose={() => setShareOpen(false)}
                    />
                )}
            </DndContext>
        </div>
    );
}

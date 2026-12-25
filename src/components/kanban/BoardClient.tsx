"use client";

import { useCallback, useState } from "react";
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
import { mockGrants } from "@/lib/mock-data";
import type { Board, Card, Column as ColumnType, UserLite } from "@/lib/types";

export function BoardClient({
    board,
    users,
}: {
    board: Board;
    users: UserLite[];
}) {
    const [columns, setColumns] = useState<ColumnType[]>(board.columns);
    const [addingColumnId, setAddingColumnId] = useState<string | null>(null);
    const [selectedCardId, setSelectedCardId] = useState<string | null>(null);
    const [shareOpen, setShareOpen] = useState(false);

    const sensors = useSensors(
        useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
        useSensor(KeyboardSensor, {
            coordinateGetter: sortableKeyboardCoordinates,
        }),
    );

    const selected = columns
        .flatMap((col) =>
            col.cards.map((card) => ({ card, columnTitle: col.title })),
        )
        .find((entry) => entry.card.id === selectedCardId);

    const addCard = useCallback((columnId: string, title: string) => {
        setColumns((prev) =>
            prev.map((col) =>
                col.id === columnId
                    ? {
                          ...col,
                          cards: [
                              ...col.cards,
                              {
                                  id: `card-${Date.now()}`,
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
    }, []);

    const updateCard = useCallback((cardId: string, patch: Partial<Card>) => {
        setColumns((prev) =>
            prev.map((col) => ({
                ...col,
                cards: col.cards.map((card) =>
                    card.id === cardId ? { ...card, ...patch } : card,
                ),
            })),
        );
    }, []);

    const deleteCard = useCallback((cardId: string) => {
        setColumns((prev) =>
            prev.map((col) => ({
                ...col,
                cards: col.cards.filter((card) => card.id !== cardId),
            })),
        );
        setSelectedCardId(null);
    }, []);

    const closeDrawer = useCallback(() => setSelectedCardId(null), []);

    // Move between columns during the drag so the target column visibly updates.
    function onDragOver(event: DragOverEvent) {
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

    // Reorder inside the destination column on drop.
    function onDragEnd(event: DragEndEvent) {
        const { active, over } = event;
        if (!over) return;
        const activeId = String(active.id);
        const overId = String(over.id);

        setColumns((prev) => {
            const from = prev.find((col) =>
                col.cards.some((card) => card.id === activeId),
            );
            const to = prev.find(
                (col) => col.id === overId || col.cards.some((c) => c.id === overId),
            );
            if (!from || !to || from.id !== to.id) return prev;

            const oldIndex = from.cards.findIndex((c) => c.id === activeId);
            const newIndex = to.cards.findIndex((c) => c.id === overId);
            if (newIndex < 0 || oldIndex === newIndex) return prev;
            return prev.map((col) =>
                col.id === from.id
                    ? { ...col, cards: arrayMove(col.cards, oldIndex, newIndex) }
                    : col,
            );
        });
    }

    return (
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
                addingColumnId={addingColumnId}
                onStartAdd={setAddingColumnId}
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
                    onClose={closeDrawer}
                    onUpdate={(patch) => updateCard(selected.card.id, patch)}
                    onDelete={() => deleteCard(selected.card.id)}
                />
            )}

            {shareOpen && (
                <ShareDialog
                    boardName={board.name}
                    initialVisibility="ORG"
                    initialGrants={mockGrants}
                    onClose={() => setShareOpen(false)}
                />
            )}
        </DndContext>
    );
}

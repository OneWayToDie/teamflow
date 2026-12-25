import { Suspense } from "react";
import { notFound } from "next/navigation";
import { BoardClient } from "@/components/kanban/BoardClient";
import { getMockBoard, mockUsers } from "@/lib/mock-data";

type Props = { params: Promise<{ boardId: string }> };

async function BoardContent({ params }: Props) {
    const { boardId } = await params;
    const board = getMockBoard(boardId);
    if (!board) notFound();

    return <BoardClient key={board.id} board={board} users={mockUsers} />;
}

export default function BoardPage({ params }: Props) {
    return (
        <Suspense
            fallback={
                <div className="p-6 font-mono text-xs text-neutral-500">
                    Loading board…
                </div>
            }
        >
            <BoardContent params={params} />
        </Suspense>
    );
}

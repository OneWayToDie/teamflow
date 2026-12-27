import { Suspense } from "react";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { BoardClient } from "@/components/kanban/BoardClient";
import { requireUser } from "@/lib/auth";
import { getBoardForUser } from "@/lib/board";

type Props = { params: Promise<{ boardId: string }> };

async function BoardContent({ params }: Props) {
    await connection();
    const user = await requireUser();
    const { boardId } = await params;
    const data = await getBoardForUser(user.id, boardId);
    if (!data) notFound();

    return (
        <BoardClient
            key={data.board.id}
            board={data.board}
            users={data.users}
            boardKey={data.board.id}
            visibility={data.visibility}
            initialGrants={data.grants}
            canWrite={data.permissions.canWrite}
            canAssignRoles={data.permissions.canAssignRoles}
        />
    );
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

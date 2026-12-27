"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/prisma/db";
import { can, canAssignGrant, type GrantRole } from "@/lib/acl";
import { getBoardAccess, GRANT_ROLES } from "@/lib/board";
import { requireUser } from "@/lib/auth";
import type { BoardVisibility, Card } from "@/lib/types";

export type ActionResult = { ok: true; card?: Card } | { error: string };

const VISIBILITIES: BoardVisibility[] = ["PRIVATE", "ORG", "RESTRICTED"];
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function isGrantRole(value: string): value is GrantRole {
    return (GRANT_ROLES as string[]).includes(value);
}

function isVisibility(value: string): value is BoardVisibility {
    return (VISIBILITIES as string[]).includes(value);
}

function revalidateBoard(board: { id: string; slug: string }) {
    // Доска открывается и по slug, и по id — инвалидируем оба пути.
    revalidatePath(`/boards/${board.slug}`);
    revalidatePath(`/boards/${board.id}`);
    revalidatePath("/settings");
    revalidatePath("/", "layout");
}

// Все мутации проходят через requireUser() + getBoardAccess() (проверка журнала
// организации, visibility и явных грантов через чистую функцию can).
export async function createCard(input: {
    boardKey: string;
    columnId: string;
    title: string;
}): Promise<ActionResult> {
    const user = await requireUser();
    const access = await getBoardAccess(user.id, input.boardKey);
    if (!access) return { error: "Board not found or access denied." };
    if (!can(access.subject, "board:write", access.resource)) {
        return { error: "You do not have permission to edit this board." };
    }

    const title = input.title.trim();
    if (!title || title.length > 200) {
        return { error: "Card title must be 1–200 characters." };
    }
    const column = await db.orm.public.Column.where({ id: input.columnId }).first();
    if (!column || column.boardId !== access.board.id) {
        return { error: "Column not found on this board." };
    }

    const existing = await db.orm.public.Card
        .where({ columnId: column.id })
        .orderBy((c) => c.position.desc())
        .first();
    const position = existing ? existing.position + 1 : 0;

    const row = await db.orm.public.Card.create({
        columnId: column.id,
        title,
        labels: [],
        position,
        commentsCount: 0,
    });

    revalidateBoard(access.board);
    return {
        ok: true,
        card: {
            id: row.id,
            title: row.title,
            labels: [...row.labels],
            commentsCount: row.commentsCount,
        },
    };
}

export async function updateCard(input: {
    boardKey: string;
    cardId: string;
    patch: {
        title?: string;
        description?: string | null;
        assigneeId?: string | null;
        dueDate?: string | null;
        labels?: string[];
    };
}): Promise<ActionResult> {
    const user = await requireUser();
    const access = await getBoardAccess(user.id, input.boardKey);
    if (!access) return { error: "Board not found or access denied." };
    if (!can(access.subject, "board:write", access.resource)) {
        return { error: "You do not have permission to edit this board." };
    }

    const card = await db.orm.public.Card
        .where({ id: input.cardId })
        .include("column", (c) => c.select("id", "boardId"))
        .first();
    if (!card || card.column?.boardId !== access.board.id) {
        return { error: "Card not found on this board." };
    }

    const data: {
        title?: string;
        description?: string | null;
        assigneeId?: string | null;
        dueDate?: string | null;
        labels?: string[];
    } = {};

    if (input.patch.title !== undefined) {
        const title = input.patch.title.trim();
        if (!title || title.length > 200) {
            return { error: "Card title must be 1–200 characters." };
        }
        data.title = title;
    }
    if (input.patch.description !== undefined) {
        const description = input.patch.description?.trim() ?? "";
        if (description.length > 4000) {
            return { error: "Description is too long." };
        }
        data.description = description || null;
    }
    if (input.patch.assigneeId !== undefined) {
        const assigneeId = input.patch.assigneeId || null;
        if (assigneeId) {
            const membership = await db.orm.public.Membership
                .where({ organizationId: access.organizationId, userId: assigneeId })
                .first();
            if (!membership) {
                return { error: "Assignee must be a member of this organization." };
            }
        }
        data.assigneeId = assigneeId;
    }
    if (input.patch.dueDate !== undefined) {
        const dueDate = input.patch.dueDate || null;
        if (dueDate && !/^\d{4}-\d{2}-\d{2}$/.test(dueDate)) {
            return { error: "Due date must be an ISO date (YYYY-MM-DD)." };
        }
        data.dueDate = dueDate;
    }
    if (input.patch.labels !== undefined) {
        data.labels = input.patch.labels
            .map((l) => l.trim())
            .filter(Boolean)
            .slice(0, 10);
    }

    if (Object.keys(data).length > 0) {
        await db.orm.public.Card.where({ id: card.id }).updateFirst(data);
    }

    revalidateBoard(access.board);
    return { ok: true };
}

export async function deleteCard(input: {
    boardKey: string;
    cardId: string;
}): Promise<ActionResult> {
    const user = await requireUser();
    const access = await getBoardAccess(user.id, input.boardKey);
    if (!access) return { error: "Board not found or access denied." };
    if (!can(access.subject, "board:write", access.resource)) {
        return { error: "You do not have permission to edit this board." };
    }

    const card = await db.orm.public.Card
        .where({ id: input.cardId })
        .include("column", (c) => c.select("id", "boardId"))
        .first();
    if (!card || card.column?.boardId !== access.board.id) {
        return { error: "Card not found on this board." };
    }

    const sourceColumnId = card.columnId;
    await db.transaction(async (tx) => {
        await tx.orm.public.Card.where({ id: card.id }).deleteFirst();
        const remaining = await tx.orm.public.Card
            .where({ columnId: sourceColumnId })
            .orderBy((c) => c.position.asc())
            .all();
        for (let i = 0; i < remaining.length; i++) {
            if (remaining[i].position !== i) {
                await tx.orm.public.Card
                    .where({ id: remaining[i].id })
                    .updateFirst({ position: i });
            }
        }
    });

    revalidateBoard(access.board);
    return { ok: true };
}

// Перемещение/перестановка карточки: одна транзакция пересчитывает position
// в исходной и целевой колонках, поэтому порядок переживает F5.
export async function moveCard(input: {
    boardKey: string;
    cardId: string;
    toColumnId: string;
    toIndex: number;
}): Promise<ActionResult> {
    const user = await requireUser();
    const access = await getBoardAccess(user.id, input.boardKey);
    if (!access) return { error: "Board not found or access denied." };
    if (!can(access.subject, "board:write", access.resource)) {
        return { error: "You do not have permission to edit this board." };
    }

    const card = await db.orm.public.Card
        .where({ id: input.cardId })
        .include("column", (c) => c.select("id", "boardId"))
        .first();
    const target = await db.orm.public.Column.where({ id: input.toColumnId }).first();
    if (!card || card.column?.boardId !== access.board.id || !target || target.boardId !== access.board.id) {
        return { error: "Card or column not found on this board." };
    }

    const fromColumnId = card.columnId;
    await db.transaction(async (tx) => {
        const [source, dest] = await Promise.all([
            tx.orm.public.Card
                .where({ columnId: fromColumnId })
                .orderBy((c) => c.position.asc())
                .all(),
            tx.orm.public.Card
                .where({ columnId: target.id })
                .orderBy((c) => c.position.asc())
                .all(),
        ]);

        const sourceRest = source.filter((c) => c.id !== card.id).map((c) => c.id);
        const destRest = dest.filter((c) => c.id !== card.id).map((c) => c.id);
        const index = Math.max(0, Math.min(Math.trunc(input.toIndex), destRest.length));
        destRest.splice(index, 0, card.id);

        for (let i = 0; i < sourceRest.length; i++) {
            await tx.orm.public.Card
                .where({ id: sourceRest[i] })
                .updateFirst({ position: i });
        }
        for (let i = 0; i < destRest.length; i++) {
            await tx.orm.public.Card
                .where({ id: destRest[i] })
                .updateFirst({ columnId: target.id, position: i });
        }
    });

    revalidateBoard(access.board);
    return { ok: true };
}

export async function setBoardVisibility(input: {
    boardKey: string;
    visibility: string;
}): Promise<ActionResult> {
    const user = await requireUser();
    const access = await getBoardAccess(user.id, input.boardKey);
    if (!access) return { error: "Board not found or access denied." };
    if (!can(access.subject, "board:share", access.resource)) {
        return { error: "Only board ADMIN or OWNER can change visibility." };
    }
    if (!isVisibility(input.visibility)) return { error: "Unknown visibility." };

    await db.orm.public.Board
        .where({ id: access.board.id })
        .updateFirst({ visibility: input.visibility });

    revalidateBoard(access.board);
    return { ok: true };
}

export async function addGrant(input: {
    boardKey: string;
    email: string;
    role: string;
}): Promise<ActionResult> {
    const user = await requireUser();
    const access = await getBoardAccess(user.id, input.boardKey);
    if (!access) return { error: "Board not found or access denied." };
    if (!isGrantRole(input.role)) return { error: "Unknown grant role." };
    if (!canAssignGrant(access.subject, input.role, access.resource)) {
        return { error: "You cannot assign a role above your own on this board." };
    }

    const email = input.email.trim().toLowerCase();
    if (!EMAIL_RE.test(email)) return { error: "Enter a valid email address." };

    const targetUser = await db.orm.public.User.where({ email }).first();
    if (!targetUser) return { error: "No user with this email." };
    const membership = await db.orm.public.Membership
        .where({ organizationId: access.organizationId, userId: targetUser.id })
        .first();
    if (!membership) return { error: "This user is not a member of the organization." };

    const existing = await db.orm.public.Grant
        .where({ boardId: access.board.id, userId: targetUser.id })
        .first();
    if (existing) {
        if (!canAssignGrant(access.subject, existing.role as GrantRole, access.resource)) {
            return { error: "Cannot modify a grant with a higher role than yours." };
        }
        await db.orm.public.Grant.where({ id: existing.id }).updateFirst({ role: input.role });
    } else {
        await db.orm.public.Grant.create({
            boardId: access.board.id,
            userId: targetUser.id,
            role: input.role,
        });
    }

    revalidateBoard(access.board);
    return { ok: true };
}

export async function revokeGrant(input: { grantId: string }): Promise<ActionResult> {
    const user = await requireUser();
    const grant = await db.orm.public.Grant
        .where({ id: input.grantId })
        .include("board", (b) => b.select("id", "slug"))
        .first();
    if (!grant || !grant.board) return { error: "Grant not found." };

    const access = await getBoardAccess(user.id, grant.board.slug);
    if (!access) return { error: "Board not found or access denied." };
    if (!can(access.subject, "board:share", access.resource)) {
        return { error: "Only board ADMIN or OWNER can revoke grants." };
    }

    await db.orm.public.Grant.where({ id: grant.id }).deleteFirst();
    revalidateBoard(access.board);
    return { ok: true };
}

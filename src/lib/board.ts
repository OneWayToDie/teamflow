import "server-only";
import { db } from "@/prisma/db";
import {
    can,
    canAssignGrant,
    GRANT_RANK,
    type AclBoardResource,
    type AclSubject,
    type GrantRole,
    type OrgRole,
} from "@/lib/acl";
import { getActiveMembership } from "@/lib/org";
import type {
    Board,
    BoardSummary,
    BoardVisibility,
    Card,
    Column,
    Grant,
    UserLite,
} from "@/lib/types";

const AVATAR_COLORS = [
    "bg-rose-500",
    "bg-sky-500",
    "bg-emerald-500",
    "bg-amber-500",
    "bg-violet-500",
    "bg-cyan-500",
];

export type BoardGrant = Grant & { userId: string; boardName?: string; boardKey?: string };

export type BoardPermissions = {
    canWrite: boolean;
    canShare: boolean;
    canAssignRoles: GrantRole[];
};

export type BoardData = {
    board: Board;
    users: UserLite[];
    organizationId: string;
    visibility: BoardVisibility;
    grants: BoardGrant[];
    permissions: BoardPermissions;
};

export type BoardAccess = {
    userId: string;
    organizationId: string;
    orgRole: OrgRole;
    subject: AclSubject;
    boardKey: string;
    board: {
        id: string;
        slug: string;
        name: string;
        visibility: BoardVisibility;
        organizationId: string;
    };
    resource: AclBoardResource;
    grants: BoardGrant[];
    permissions: BoardPermissions;
    columns: {
        id: string;
        title: string;
        cards: Card[];
    }[];
};

export const GRANT_ROLES: GrantRole[] = ["VIEWER", "MEMBER", "ADMIN", "OWNER"];

function permissionsFor(subject: AclSubject, resource: AclBoardResource): BoardPermissions {
    return {
        canWrite: can(subject, "board:write", resource),
        canShare: can(subject, "board:share", resource),
        canAssignRoles: GRANT_ROLES.filter((role) => canAssignGrant(subject, role, resource)),
    };
}

// Участники активной организации — единственный источник аватаров и адресов для грантов.
export async function getOrgUsers(organizationId: string): Promise<UserLite[]> {
    const rows = await db.orm.public.Membership
        .where({ organizationId })
        .include("user", (u) => u.select("id", "name", "email"))
        .orderBy((m) => m.createdAt.asc())
        .all();

    return rows.flatMap((m, i) => {
        if (!m.user) return [];
        return [{
            id: m.user.id,
            name: m.user.name ?? m.user.email.split("@")[0] ?? "User",
            email: m.user.email,
            avatarColor: AVATAR_COLORS[i % AVATAR_COLORS.length],
        }];
    });
}

// Сайдбар показывает только те доски, которые пользователь имеет право читать.
export async function getBoardSummaries(
    organizationId: string,
    subject: AclSubject,
): Promise<BoardSummary[]> {
    const rows = await db.orm.public.Board
        .where({ organizationId })
        .include("grants", (g) => g.select("userId", "role"))
        .orderBy((b) => b.createdAt.asc())
        .all();

    return rows.flatMap((b) => {
        const resource: AclBoardResource = {
            visibility: b.visibility as BoardVisibility,
            grants: Object.fromEntries(b.grants.map((g) => [g.userId, g.role as GrantRole])),
        };
        if (!can(subject, "board:read", resource)) return [];
        // id = slug: существующие ссылки /boards/product и /boards/marketing продолжают работать.
        return [{ id: b.slug, name: b.name }];
    });
}

// Единая серверная точка доступа к доске: organization scope + can("board:read").
// Возвращает null и для несуществующей доски, и для доски без прав (без утечки существования).
export async function getBoardAccess(
    userId: string,
    boardKey: string,
): Promise<BoardAccess | null> {
    const active = await getActiveMembership(userId);
    if (!active) return null;
    const orgRole = active.role as OrgRole;
    const organizationId = active.organizationId;
    const subject: AclSubject = { userId, orgRole };

    const boards = await db.orm.public.Board
        .where({ organizationId })
        .include("columns", (c) =>
            c
                .orderBy((c) => c.position.asc())
                .include("cards", (card) => card.orderBy((card) => card.position.asc())),
        )
        .include("grants", (g) =>
            g.include("user", (u) => u.select("id", "email", "name")),
        )
        .orderBy((b) => b.createdAt.asc())
        .all();

    const boardRow = boards.find((b) => b.slug === boardKey || b.id === boardKey);
    if (!boardRow) return null;

    const grants: BoardGrant[] = boardRow.grants.flatMap((g) => {
        if (!g.user) return [];
        return [{
            id: g.id,
            userId: g.userId,
            principalLabel: g.user.email,
            role: g.role as GrantRole,
        }];
    });

    const resource: AclBoardResource = {
        visibility: boardRow.visibility as BoardVisibility,
        grants: Object.fromEntries(grants.map((g) => [g.userId, g.role])),
    };
    if (!can(subject, "board:read", resource)) return null;

    const columns: Column[] = boardRow.columns.map((col) => ({
        id: col.id,
        title: col.title,
        cards: col.cards.map((card): Card => ({
            id: card.id,
            title: card.title,
            description: card.description ?? undefined,
            labels: [...card.labels],
            assigneeId: card.assigneeId ?? undefined,
            dueDate: card.dueDate ?? undefined,
            commentsCount: card.commentsCount,
        })),
    }));

    return {
        userId,
        organizationId,
        orgRole,
        subject,
        boardKey,
        board: {
            id: boardRow.id,
            slug: boardRow.slug,
            name: boardRow.name,
            visibility: boardRow.visibility as BoardVisibility,
            organizationId: boardRow.organizationId,
        },
        resource,
        grants,
        permissions: permissionsFor(subject, resource),
        columns,
    };
}

export async function getBoardForUser(
    userId: string,
    boardKey: string,
): Promise<BoardData | null> {
    const access = await getBoardAccess(userId, boardKey);
    if (!access) return null;

    return {
        board: { id: access.board.id, name: access.board.name, columns: access.columns },
        users: await getOrgUsers(access.organizationId),
        organizationId: access.organizationId,
        visibility: access.board.visibility,
        grants: access.grants,
        permissions: access.permissions,
    };
}

// Явные гранты по всем доскам активной организации для раздела «Shared with» в /settings.
export async function getSharedWithData(userId: string): Promise<BoardGrant[]> {
    const active = await getActiveMembership(userId);
    if (!active) return [];
    const orgRole = active.role as OrgRole;
    const subject: AclSubject = { userId, orgRole };

    const rows = await db.orm.public.Board
        .where({ organizationId: active.organizationId })
        .include("grants", (g) =>
            g.include("user", (u) => u.select("id", "email", "name")),
        )
        .orderBy((b) => b.createdAt.asc())
        .all();

    return rows.flatMap((b) => {
        const resource: AclBoardResource = {
            visibility: b.visibility as BoardVisibility,
            grants: Object.fromEntries(
                b.grants.flatMap((g) => (g.user ? [[g.userId, g.role as GrantRole]] : [])),
            ),
        };
        // Не показываем участникам чужие гранты на доски, к которым у них нет доступа manage.
        if (!can(subject, "board:share", resource)) return [];
        return b.grants.flatMap((g) => {
            if (!g.user) return [];
            return [{
                id: g.id,
                userId: g.userId,
                principalLabel: g.user.email,
                role: g.role as GrantRole,
                boardName: b.name,
                boardKey: b.slug,
            }];
        });
    });
}

// Сортировка ролей для подсказок UI (высшая роль первой).
export function sortGrantRoles(roles: GrantRole[]): GrantRole[] {
    return [...roles].sort((a, b) => GRANT_RANK[b] - GRANT_RANK[a]);
}

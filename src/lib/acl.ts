// Чистая функция авторизации: без БД, без Next.js, без побочных эффектов.
// Её же вызывают серверный DAL и Server Actions, а тесты проверяют матрицу прав напрямую.

import type { BoardVisibility, Grant } from "@/lib/types";

export type OrgRole = "OWNER" | "ADMIN" | "MEMBER";
export type GrantRole = Grant["role"]; // OWNER | ADMIN | MEMBER | VIEWER

export type AclSubject = {
    userId: string;
    orgRole: OrgRole | null; // null = пользователь не состоит в организации доски
};

export type AclBoardResource = {
    visibility: BoardVisibility;
    grants: Record<string, GrantRole>; // userId → явная роль на доске
};

export type AclAction = "board:read" | "board:write" | "board:share";

export const ORG_TO_GRANT: Record<OrgRole, GrantRole> = {
    OWNER: "OWNER",
    ADMIN: "ADMIN",
    MEMBER: "MEMBER",
};

export const GRANT_RANK: Record<GrantRole, number> = {
    VIEWER: 0,
    MEMBER: 1,
    ADMIN: 2,
    OWNER: 3,
};

// Эффективная роль на доске.
// - Не участник организации не имеет доступа, даже если в grants есть запись.
// - OWNER организации всегда сохраняет контроль (break-glass) над всеми досками org.
// - При visibility=ORG роль из Membership даёт базовый доступ; явный Grant может её повысить.
// - При PRIVATE/RESTRICTED базового доступа нет — нужна явная роль в grants.
export function effectiveBoardRole(
    subject: AclSubject,
    resource: AclBoardResource,
): GrantRole | null {
    if (!subject.orgRole) return null;
    if (subject.orgRole === "OWNER") return "OWNER";

    const explicit = resource.grants[subject.userId] ?? null;
    const baseline =
        resource.visibility === "ORG" ? ORG_TO_GRANT[subject.orgRole] : null;
    if (!baseline) return explicit;
    if (!explicit) return baseline;
    return GRANT_RANK[explicit] > GRANT_RANK[baseline] ? explicit : baseline;
}

export function can(
    subject: AclSubject,
    action: AclAction,
    resource: AclBoardResource,
): boolean {
    const role = effectiveBoardRole(subject, resource);
    if (!role) return false;

    switch (action) {
        case "board:read":
            return true; // VIEWER и выше могут смотреть доску
        case "board:write":
            return GRANT_RANK[role] >= GRANT_RANK.MEMBER;
        case "board:share":
            return GRANT_RANK[role] >= GRANT_RANK.ADMIN;
        default:
            return false;
    }
}

// Нельзя выдать роль выше собственной (защита от эскалации при выдаче прав).
export function canAssignGrant(
    subject: AclSubject,
    targetRole: GrantRole,
    resource: AclBoardResource,
): boolean {
    if (!can(subject, "board:share", resource)) return false;
    const role = effectiveBoardRole(subject, resource);
    return role !== null && GRANT_RANK[targetRole] <= GRANT_RANK[role];
}

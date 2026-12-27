// Чистая ACL для каналов: без БД, без Next.js. Проверяет чтение/запись
// и используется и DAL, и Server Actions, и SSE Route Handler, и тестами.

import type { OrgRole } from "@/lib/acl";

export type ChannelVisibility = "ORG" | "PRIVATE";
export type ChannelRole = "VIEWER" | "MEMBER";
export type ChannelAction = "channel:read" | "channel:write";

export type ChannelSubject = {
    userId: string;
    orgRole: OrgRole | null; // null = не состоит в организации канала
};

export type ChannelResource = {
    visibility: ChannelVisibility;
    members: Record<string, ChannelRole>; // userId → явная роль в канале
};

// Эффективная роль:
// - не участник организации → нет доступа, даже при явном ChannelMember;
// - OWNER организации всегда сохраняет break-glass доступ;
// - ORG: базовая роль MEMBER для всех участников, явный VIEWER может
//   ограничить пользователя до read-only;
// - PRIVATE: доступ только по явному ChannelMember.
export function effectiveChannelRole(
    subject: ChannelSubject,
    resource: ChannelResource,
): ChannelRole | null {
    if (!subject.orgRole) return null;
    if (subject.orgRole === "OWNER") return "MEMBER";

    const explicit = resource.members[subject.userId] ?? null;
    if (resource.visibility === "ORG") return explicit ?? "MEMBER";
    return explicit;
}

export function canChannel(
    subject: ChannelSubject,
    action: ChannelAction,
    resource: ChannelResource,
): boolean {
    const role = effectiveChannelRole(subject, resource);
    if (!role) return false;
    switch (action) {
        case "channel:read":
            return true;
        case "channel:write":
            return role === "MEMBER";
        default:
            return false;
    }
}

import "server-only";
import { cookies } from "next/headers";
import { db } from "@/prisma/db";

export type Role = "OWNER" | "ADMIN" | "MEMBER";

export const ROLE_RANK: Record<Role, number> = {
    OWNER: 3,
    ADMIN: 2,
    MEMBER: 1,
};

export function hasRole(role: Role, minRole: Role): boolean {
    return ROLE_RANK[role] >= ROLE_RANK[minRole];
}

export const ACTIVE_ORG_COOKIE = "tf_org";

export type OrganizationLite = {
    id: string;
    name: string;
    slug: string;
};

export type MembershipWithOrg = {
    id: string;
    organizationId: string;
    role: Role;
    organization: OrganizationLite;
};

export type MemberRow = {
    id: string;
    userId: string;
    name: string;
    email: string;
    role: Role;
    status: "ACTIVE";
};

export type PendingInviteRow = {
    id: string;
    email: string;
    role: Role;
    token: string;
    expiresAt: string;
};

export type SettingsData = {
    organization: OrganizationLite | null;
    myRole: Role | null;
    members: MemberRow[];
    pendingInvites: PendingInviteRow[];
};

// Все организации пользователя (для переключателя в Sidebar).
export async function getMembershipsForUser(userId: string): Promise<MembershipWithOrg[]> {
    const rows = await db.orm.public.Membership
        .where({ userId })
        .include("organization", (o) => o.select("id", "name", "slug"))
        .orderBy((m) => m.createdAt.asc())
        .all();

    return rows.flatMap((m) => {
        if (!m.organization) return [];
        return [{
            id: m.id,
            organizationId: m.organizationId,
            role: m.role as Role,
            organization: {
                id: m.organization.id,
                name: m.organization.name,
                slug: m.organization.slug,
            },
        }];
    });
}

// Активная организация: choice из cookie tf_org, иначе первая по дате вступления.
// Читает cookies(), поэтому вызывается только внутри <Suspense> (cacheComponents).
export async function getActiveMembership(userId: string): Promise<MembershipWithOrg | null> {
    const memberships = await getMembershipsForUser(userId);
    if (memberships.length === 0) return null;

    const cookieStore = await cookies();
    const selectedId = cookieStore.get(ACTIVE_ORG_COOKIE)?.value;
    return memberships.find((m) => m.organizationId === selectedId) ?? memberships[0];
}

export async function getSettingsData(userId: string): Promise<SettingsData> {
    const active = await getActiveMembership(userId);
    if (!active) {
        return { organization: null, myRole: null, members: [], pendingInvites: [] };
    }

    const organization = active.organization;
    const myRole = active.role;

    const [memberships, invitations] = await Promise.all([
        db.orm.public.Membership
            .where({ organizationId: organization.id })
            .include("user", (u) => u.select("id", "name", "email"))
            .orderBy((m) => m.createdAt.asc())
            .all(),
        db.orm.public.Invitation
            .where({ organizationId: organization.id, status: "PENDING" })
            .orderBy((i) => i.createdAt.desc())
            .all(),
    ]);

    return {
        organization,
        myRole,
        members: memberships.flatMap((m) => {
            if (!m.user) return [];
            return [{
                id: m.id,
                userId: m.user.id,
                name: m.user.name ?? m.user.email.split("@")[0] ?? "User",
                email: m.user.email,
                role: m.role as Role,
                status: "ACTIVE" as const,
            }];
        }),
        pendingInvites: invitations.map((i) => ({
            id: i.id,
            email: i.email,
            role: i.role as Role,
            token: i.token,
            expiresAt: i.expiresAt.toISOString(),
        })),
    };
}

export async function actorRole(userId: string, organizationId: string): Promise<Role | null> {
    const membership = await db.orm.public.Membership
        .where({ organizationId, userId })
        .first();
    return membership ? (membership.role as Role) : null;
}

export type InvitationView = {
    organization: OrganizationLite;
    email: string;
    role: Role;
    expiresAt: string;
    canAccept: boolean;
    message: string | null;
};

// Серверная проверка токена: время и статус не вычисляются при рендере компонента
// (react-hooks/purity), а также не доверяется клиентскому состоянию.
export async function getInvitationView(
    token: string,
    userEmail: string,
): Promise<InvitationView | null> {
    const invitation = await db.orm.public.Invitation
        .where({ token })
        .include("organization", (o) => o.select("id", "name", "slug"))
        .first();
    if (!invitation || !invitation.organization) return null;

    const base = {
        organization: {
            id: invitation.organization.id,
            name: invitation.organization.name,
            slug: invitation.organization.slug,
        },
        email: invitation.email,
        role: invitation.role as Role,
        expiresAt: invitation.expiresAt.toISOString(),
        canAccept: false,
        message: null as string | null,
    };

    if (invitation.status !== "PENDING") {
        return { ...base, message: `This invitation is already ${invitation.status.toLowerCase()}.` };
    }
    if (invitation.expiresAt.getTime() < Date.now()) {
        return {
            ...base,
            message: "This invitation has expired. Ask an OWNER or ADMIN for a new link.",
        };
    }
    if (invitation.email.toLowerCase() !== userEmail.toLowerCase()) {
        return {
            ...base,
            message: `This invitation is addressed to ${invitation.email}, but you are signed in as ${userEmail}. Sign out and log in with the invited email.`,
        };
    }

    return { ...base, canAccept: true };
}

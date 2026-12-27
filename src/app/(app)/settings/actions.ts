"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "@/prisma/db";
import { requireUser } from "@/lib/auth";
import { ACTIVE_ORG_COOKIE, actorRole, getMembershipsForUser, hasRole, type Role } from "@/lib/org";

export type ActionResult = { ok: true; token?: string } | { error: string };

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ROLES: Role[] = ["OWNER", "ADMIN", "MEMBER"];
const INVITE_TTL_MS = 7 * 24 * 60 * 60 * 1000;

function isRole(value: string): value is Role {
    return (ROLES as string[]).includes(value);
}

// Переключение активной организации: cookie читается в getActiveMembership().
export async function switchOrganization(input: { organizationId: string }): Promise<ActionResult> {
    const user = await requireUser();
    const memberships = await getMembershipsForUser(user.id);
    if (!memberships.some((m) => m.organizationId === input.organizationId)) {
        return { error: "You are not a member of this organization." };
    }

    const cookieStore = await cookies();
    cookieStore.set(ACTIVE_ORG_COOKIE, input.organizationId, {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        maxAge: 60 * 60 * 24 * 30,
    });

    revalidatePath("/", "layout");
    return { ok: true };
}

export async function createOrganization(input: { name: string }): Promise<ActionResult> {
    const user = await requireUser();
    const name = input.name.trim();
    if (name.length < 2 || name.length > 60) {
        return { error: "Organization name must be 2–60 characters." };
    }

    const base = name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "")
        .slice(0, 40) || "workspace";
    let slug = base;
    const existing = await db.orm.public.Organization.where({ slug }).first();
    if (existing) {
        slug = `${base}-${randomBytes(3).toString("hex")}`;
    }

    const orgId = await db.transaction(async (tx) => {
        const org = await tx.orm.public.Organization.create({ name, slug });
        await tx.orm.public.Membership.create({
            organizationId: org.id,
            userId: user.id,
            role: "OWNER",
        });
        return org.id;
    });

    const cookieStore = await cookies();
    cookieStore.set(ACTIVE_ORG_COOKIE, orgId, {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        maxAge: 60 * 60 * 24 * 30,
    });

    revalidatePath("/", "layout");
    return { ok: true };
}

export async function inviteMember(input: {
    organizationId: string;
    email: string;
    role: string;
}): Promise<ActionResult> {
    const user = await requireUser();
    const email = input.email.trim().toLowerCase();
    if (!EMAIL_RE.test(email)) {
        return { error: "Enter a valid email address." };
    }
    if (!isRole(input.role)) {
        return { error: "Unknown role." };
    }

    const myRole = await actorRole(user.id, input.organizationId);
    if (!myRole) {
        return { error: "You are not a member of this organization." };
    }
    if (!hasRole(myRole, "ADMIN")) {
        return { error: "Only OWNER or ADMIN can invite members." };
    }
    if ((input.role === "OWNER" || input.role === "ADMIN") && myRole !== "OWNER") {
        return { error: "Only OWNER can invite OWNER or ADMIN." };
    }

    const existingUser = await db.orm.public.User.where({ email }).first();
    if (existingUser) {
        const existingMembership = await db.orm.public.Membership
            .where({ organizationId: input.organizationId, userId: existingUser.id })
            .first();
        if (existingMembership) {
            return { error: "This user is already a member." };
        }
    }

    const pending = await db.orm.public.Invitation
        .where({ organizationId: input.organizationId, email, status: "PENDING" })
        .first();
    if (pending) {
        return { error: "An invitation for this email is already pending." };
    }

    const token = randomBytes(24).toString("hex");
    await db.orm.public.Invitation.create({
        organizationId: input.organizationId,
        email,
        role: input.role,
        token,
        status: "PENDING",
        invitedById: user.id,
        expiresAt: new Date(Date.now() + INVITE_TTL_MS),
    });

    revalidatePath("/settings");
    return { ok: true, token };
}

export async function acceptInvitation(token: string): Promise<ActionResult> {
    const user = await requireUser();
    const invitation = await db.orm.public.Invitation.where({ token }).first();
    if (!invitation || invitation.status !== "PENDING") {
        return { error: "Invitation not found or already used." };
    }
    if (invitation.email.toLowerCase() !== user.email.toLowerCase()) {
        return { error: "This invitation is addressed to a different email." };
    }
    if (invitation.expiresAt.getTime() < Date.now()) {
        return { error: "Invitation has expired." };
    }

    await db.transaction(async (tx) => {
        const existing = await tx.orm.public.Membership
            .where({ organizationId: invitation.organizationId, userId: user.id })
            .first();
        if (!existing) {
            await tx.orm.public.Membership.create({
                organizationId: invitation.organizationId,
                userId: user.id,
                role: invitation.role,
            });
        }
        await tx.orm.public.Invitation
            .where({ id: invitation.id })
            .updateFirst({ status: "ACCEPTED", acceptedById: user.id });
    });

    const cookieStore = await cookies();
    cookieStore.set(ACTIVE_ORG_COOKIE, invitation.organizationId, {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        maxAge: 60 * 60 * 24 * 30,
    });

    revalidatePath("/", "layout");
    redirect("/settings");
}

export async function changeMemberRole(input: {
    membershipId: string;
    role: string;
}): Promise<ActionResult> {
    const user = await requireUser();
    if (!isRole(input.role)) return { error: "Unknown role." };

    const target = await db.orm.public.Membership.where({ id: input.membershipId }).first();
    if (!target) return { error: "Membership not found." };

    const myRole = await actorRole(user.id, target.organizationId);
    if (!myRole || !hasRole(myRole, "ADMIN")) {
        return { error: "Only OWNER or ADMIN can change roles." };
    }
    if (myRole !== "OWNER" && (input.role === "OWNER" || input.role === "ADMIN" || target.role === "OWNER" || target.role === "ADMIN")) {
        return { error: "Only OWNER can manage OWNER/ADMIN roles." };
    }

    // Всегда сохраняем хотя бы одного OWNER в организации.
    if (target.role === "OWNER" && input.role !== "OWNER") {
        const owners = await db.orm.public.Membership
            .where({ organizationId: target.organizationId, role: "OWNER" })
            .all();
        if (owners.length <= 1) {
            return { error: "Cannot demote the last OWNER." };
        }
    }

    await db.orm.public.Membership
        .where({ id: target.id })
        .updateFirst({ role: input.role });

    revalidatePath("/settings");
    return { ok: true };
}

export async function removeMember(input: { membershipId: string }): Promise<ActionResult> {
    const user = await requireUser();
    const target = await db.orm.public.Membership.where({ id: input.membershipId }).first();
    if (!target) return { error: "Membership not found." };

    const myRole = await actorRole(user.id, target.organizationId);
    if (!myRole || !hasRole(myRole, "ADMIN")) {
        return { error: "Only OWNER or ADMIN can remove members." };
    }
    if (myRole !== "OWNER" && target.role !== "MEMBER") {
        return { error: "Only OWNER can remove OWNER/ADMIN." };
    }
    if (target.role === "OWNER") {
        const owners = await db.orm.public.Membership
            .where({ organizationId: target.organizationId, role: "OWNER" })
            .all();
        if (owners.length <= 1) {
            return { error: "Cannot remove the last OWNER." };
        }
    }

    await db.orm.public.Membership.where({ id: target.id }).deleteFirst();
    revalidatePath("/settings");
    return { ok: true };
}

export async function revokeInvitation(input: { invitationId: string }): Promise<ActionResult> {
    const user = await requireUser();
    const invitation = await db.orm.public.Invitation.where({ id: input.invitationId }).first();
    if (!invitation) return { error: "Invitation not found." };

    const myRole = await actorRole(user.id, invitation.organizationId);
    if (!myRole || !hasRole(myRole, "ADMIN")) {
        return { error: "Only OWNER or ADMIN can revoke invitations." };
    }

    await db.orm.public.Invitation
        .where({ id: invitation.id, status: "PENDING" })
        .updateFirst({ status: "REVOKED" });

    revalidatePath("/settings");
    return { ok: true };
}

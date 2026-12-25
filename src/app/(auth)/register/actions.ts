"use server";

import bcrypt from "bcryptjs";
import { db } from "@/prisma/db";

export type RegisterResult = { ok: true } | { error: string };

export async function registerUser(input: {
    name: string;
    email: string;
    password: string;
}): Promise<RegisterResult> {
    const name = input.name.trim();
    const email = input.email.trim().toLowerCase();
    const password = input.password;

    if (!name || !email || password.length < 8) {
        return { error: "Fill in name, email and a password of at least 8 characters." };
    }

    const existing = await db.orm.public.User.where({ email }).first();
    if (existing) {
        return { error: "This email is already registered." };
    }

    const passwordHash = await bcrypt.hash(password, 10);
    await db.orm.public.User.create({ email, name, passwordHash });
    return { ok: true };
}

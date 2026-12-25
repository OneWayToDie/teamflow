import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { db } from "@/prisma/db";
import { authConfig } from "./auth.config";

export const { handlers, auth, signIn, signOut } = NextAuth({
    ...authConfig,
    providers: [
        Credentials({
            credentials: {
                email: { label: "Email", type: "email" },
                password: { label: "Password", type: "password" },
            },
            async authorize(credentials) {
                const email = typeof credentials?.email === "string" ? credentials.email.trim().toLowerCase() : "";
                const password = typeof credentials?.password === "string" ? credentials.password : "";
                if (!email || !password) return null;

                const user = await db.orm.public.User.where({ email }).first();
                if (!user?.passwordHash) return null;

                const matches = await bcrypt.compare(password, user.passwordHash);
                if (!matches) return null;

                return { id: user.id, email: user.email, name: user.name ?? user.email };
            },
        }),
    ],
});

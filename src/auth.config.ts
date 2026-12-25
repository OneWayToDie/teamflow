import type { NextAuthConfig } from "next-auth";

// Edge/Proxy-безопасная часть конфигурации: без Prisma и bcryptjs.
// Используется в src/proxy.ts для быстрой проверки наличия сессии.
export const authConfig: NextAuthConfig = {
    session: { strategy: "jwt" },
    trustHost: true,
    pages: { signIn: "/login" },
    providers: [],
    callbacks: {
        jwt({ token, user }) {
            if (user?.id) token.id = user.id;
            return token;
        },
        session({ session, token }) {
            if (typeof token.id === "string") {
                session.user.id = token.id;
            }
            return session;
        },
        authorized({ auth }) {
            return !!auth?.user;
        },
    },
};

import NextAuth from "next-auth";
import { authConfig } from "@/auth.config";

// Next.js 16: middleware.ts переименован в proxy.ts (Node.js runtime).
// Быстрая проверка сессии перед рендером защищённых страниц.
// Авторизация операций с данными всё равно проверяется на сервере (src/lib/auth.ts).
export default NextAuth(authConfig).auth;

export const config = {
    matcher: ["/((?!api|_next/static|_next/image|favicon.ico|login|register).*)"],
};

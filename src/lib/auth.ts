import "server-only";
import { redirect } from "next/navigation";
import { auth } from "@/auth";

export type SessionUser = {
    id: string;
    name: string;
    email: string;
};

// Единая точка чтения текущего пользователя (Data Access Layer).
// Читает cookie сессии, поэтому вызывается только внутри <Suspense>.
export async function getCurrentUser(): Promise<SessionUser | null> {
    const session = await auth();
    if (!session?.user?.id) return null;

    return {
        id: session.user.id,
        name: session.user.name ?? session.user.email ?? "User",
        email: session.user.email ?? "",
    };
}

export async function requireUser(): Promise<SessionUser> {
    const user = await getCurrentUser();
    if (!user) redirect("/login");
    return user;
}

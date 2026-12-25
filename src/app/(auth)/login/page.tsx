import { Suspense } from "react";
import type { Metadata } from "next";
import { AuthForm } from "@/components/auth/AuthForm";

export const metadata: Metadata = { title: "Sign in · TeamFlow" };

async function AuthError({
    searchParams,
}: {
    searchParams: Promise<{ error?: string }>;
}) {
    const { error } = await searchParams;
    if (!error) return null;

    return (
        <p
            role="alert"
            className="mb-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300"
        >
            Неверный email или пароль. Попробуйте ещё раз.
        </p>
    );
}

export default function LoginPage({
    searchParams,
}: {
    searchParams: Promise<{ error?: string }>;
}) {
    return (
        <>
            <Suspense fallback={null}>
                <AuthError searchParams={searchParams} />
            </Suspense>
            <AuthForm mode="login" />
        </>
    );
}

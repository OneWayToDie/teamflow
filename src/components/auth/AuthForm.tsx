"use client";

import { useState } from "react";
import Link from "next/link";
import { signIn } from "next-auth/react";
import { registerUser } from "@/app/(auth)/register/actions";

export function AuthForm({ mode }: { mode: "login" | "register" }) {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [name, setName] = useState("");
    const [error, setError] = useState<string | null>(null);
    const [busy, setBusy] = useState(false);

    const isRegister = mode === "register";

    async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault();
        setError(null);
        setBusy(true);
        try {
            if (isRegister) {
                const result = await registerUser({ name, email, password });
                if ("error" in result) {
                    setError(result.error);
                    return;
                }
            }

            // redirect: true (по умолчанию) — Auth.js сам делает
            // window.location.href на redirectTo с уже установленной cookie,
            // без гонки router.push()/router.refresh() под cacheComponents.
            await signIn("credentials", {
                email,
                password,
                redirectTo: "/boards/product",
            });
        } catch {
            setError("Request failed. Please try again.");
        } finally {
            setBusy(false);
        }
    }

    return (
        <form onSubmit={handleSubmit} className="space-y-4">
            <div>
                <h1 className="text-xl font-semibold tracking-tight text-neutral-900 dark:text-neutral-100">
                    {isRegister ? "Create an account" : "Sign in to TeamFlow"}
                </h1>
                <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">
                    {isRegister
                        ? "Start organizing boards with your team."
                        : "Welcome back. Enter your credentials."}
                </p>
            </div>

            {isRegister && (
                <label className="block space-y-1.5">
                    <span className="text-xs font-medium text-neutral-700 dark:text-neutral-300">
                        Name
                    </span>
                    <input
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        required
                        placeholder="Alice"
                        className="w-full rounded-md border border-neutral-200 bg-white px-3 py-2 text-sm text-neutral-900 outline-none placeholder:text-neutral-400 focus:border-neutral-400 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-100"
                    />
                </label>
            )}

            <label className="block space-y-1.5">
                <span className="text-xs font-medium text-neutral-700 dark:text-neutral-300">
                    Email
                </span>
                <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    placeholder="you@example.com"
                    className="w-full rounded-md border border-neutral-200 bg-white px-3 py-2 text-sm text-neutral-900 outline-none placeholder:text-neutral-400 focus:border-neutral-400 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-100"
                />
            </label>

            <label className="block space-y-1.5">
                <span className="text-xs font-medium text-neutral-700 dark:text-neutral-300">
                    Password
                </span>
                <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    minLength={8}
                    placeholder="••••••••"
                    className="w-full rounded-md border border-neutral-200 bg-white px-3 py-2 text-sm text-neutral-900 outline-none placeholder:text-neutral-400 focus:border-neutral-400 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-100"
                />
            </label>

            {error && (
                <p
                    role="alert"
                    className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300"
                >
                    {error}
                </p>
            )}

            <button
                type="submit"
                disabled={busy}
                className="w-full rounded-md bg-neutral-950 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-800 disabled:opacity-60 dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-200"
            >
                {busy
                    ? "Please wait…"
                    : isRegister
                        ? "Create account"
                        : "Sign in"}
            </button>

            <p className="text-center text-xs text-neutral-500 dark:text-neutral-400">
                {isRegister ? "Already have an account? " : "New to TeamFlow? "}
                <Link
                    href={isRegister ? "/login" : "/register"}
                    className="font-medium text-neutral-900 underline underline-offset-2 dark:text-neutral-100"
                >
                    {isRegister ? "Sign in" : "Create an account"}
                </Link>
            </p>
        </form>
    );
}

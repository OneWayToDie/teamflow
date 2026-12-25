import Link from "next/link";

export default function AuthLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <div className="flex min-h-full flex-col items-center justify-center bg-white bg-[radial-gradient(#e5e5e5_1px,transparent_1px)] [background-size:16px_16px] px-4 py-12 dark:bg-neutral-950 dark:bg-[radial-gradient(#262626_1px,transparent_1px)]">
            <Link
                href="/boards/product"
                className="mb-8 flex items-center gap-2 text-sm font-semibold tracking-tight text-neutral-900 dark:text-neutral-100"
            >
                <span className="flex h-7 w-7 items-center justify-center rounded-md bg-neutral-950 text-sm font-semibold text-white dark:bg-white dark:text-neutral-950">
                    T
                </span>
                TeamFlow
            </Link>

            <div className="w-full max-w-sm rounded-lg border border-neutral-200 bg-white p-6 shadow-sm dark:border-neutral-800 dark:bg-neutral-950">
                {children}
            </div>

            <p className="mt-6 font-mono text-[10px] uppercase tracking-wide text-neutral-400">
                Auth.js v5 · credentials · PostgreSQL
            </p>
        </div>
    );
}

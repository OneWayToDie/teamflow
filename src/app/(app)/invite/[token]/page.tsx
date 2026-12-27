import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { ArrowRight, MailCheck } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { getInvitationView } from "@/lib/org";
import { acceptInvitation } from "@/app/(app)/settings/actions";

async function InviteContent({ token }: { token: string }) {
    await connection();
    const user = await requireUser();
    const view = await getInvitationView(token, user.email);

    return (
        <div className="mx-auto max-w-lg space-y-6 py-10">
            <div className="rounded-lg border border-neutral-200 bg-neutral-50/50 p-6 dark:border-neutral-800 dark:bg-neutral-900/40">
                <div className="mb-4 flex items-center gap-2 text-neutral-500">
                    <MailCheck size={16} strokeWidth={1.5} />
                    <span className="font-mono text-[11px] uppercase tracking-wider">
                        Workspace invitation
                    </span>
                </div>

                {view ? (
                    <div className="space-y-2">
                        <h1 className="text-xl font-semibold tracking-tight text-neutral-900 dark:text-neutral-100">
                            Join {view.organization.name}
                        </h1>
                        <p className="text-sm text-neutral-600 dark:text-neutral-400">
                            You have been invited as{" "}
                            <span className="rounded border border-neutral-200 bg-white px-1.5 py-0.5 font-mono text-[11px] text-neutral-800 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200">
                                {view.role}
                            </span>{" "}
                            with <span className="font-mono text-xs">{view.email}</span>.
                        </p>
                        <p className="font-mono text-[11px] text-neutral-500">
                            Valid until {view.expiresAt.slice(0, 10)}
                        </p>
                    </div>
                ) : (
                    <h1 className="text-xl font-semibold tracking-tight text-neutral-900 dark:text-neutral-100">
                        Invitation
                    </h1>
                )}

                {(!view || view.message) && (
                    <div
                        role="alert"
                        className="mt-5 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-300"
                    >
                        {view?.message ?? "Invitation link not found."}
                    </div>
                )}

                <div className="mt-6 flex items-center gap-3">
                    {view?.canAccept && (
                        <form
                            action={async () => {
                                "use server";
                                await acceptInvitation(token);
                            }}
                        >
                            <button
                                type="submit"
                                className="flex items-center gap-1.5 rounded-md bg-neutral-950 px-3.5 py-2 text-xs font-medium text-white hover:bg-neutral-800 dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-200"
                            >
                                Accept invitation
                                <ArrowRight size={14} strokeWidth={1.5} />
                            </button>
                        </form>
                    )}
                    <Link
                        href="/settings"
                        className="text-xs text-neutral-500 underline underline-offset-2 hover:text-neutral-800 dark:hover:text-neutral-200"
                    >
                        Back to settings
                    </Link>
                </div>
            </div>
        </div>
    );
}

async function InvitePageInner({ params }: { params: Promise<{ token: string }> }) {
    const { token } = await params;
    return <InviteContent token={token} />;
}

export default function InvitePage({
    params,
}: {
    params: Promise<{ token: string }>;
}) {
    return (
        <Suspense
            fallback={
                <div className="mx-auto max-w-lg p-10 font-mono text-xs text-neutral-500">
                    Loading invitation…
                </div>
            }
        >
            <InvitePageInner params={params} />
        </Suspense>
    );
}

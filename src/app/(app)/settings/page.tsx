import { Suspense } from "react";
import { connection } from "next/server";
import { SettingsView } from "@/components/settings/SettingsView";
import { requireUser } from "@/lib/auth";
import { getSettingsData } from "@/lib/org";
import { getSharedWithData } from "@/lib/board";

async function SettingsContent() {
    await connection();
    const user = await requireUser();
    const [data, grants] = await Promise.all([
        getSettingsData(user.id),
        getSharedWithData(user.id),
    ]);

    return (
        <SettingsView
            organizationId={data.organization?.id ?? null}
            organizationName={data.organization?.name ?? "No organization"}
            myRole={data.myRole}
            members={data.members}
            pendingInvites={data.pendingInvites}
            grants={grants}
        />
    );
}

export default function SettingsPage() {
    return (
        <Suspense
            fallback={
                <div className="mx-auto max-w-4xl p-6 font-mono text-xs text-neutral-500">
                    Loading organization…
                </div>
            }
        >
            <SettingsContent />
        </Suspense>
    );
}

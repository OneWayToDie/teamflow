import { Suspense } from "react";
import { notFound } from "next/navigation";
import { ChatView } from "@/components/chat/ChatView";
import { requireUser } from "@/lib/auth";
import { getChatData } from "@/lib/chat";

type Props = { params: Promise<{ channelId: string }> };

async function ChatContent({ params }: Props) {
    const { channelId } = await params;
    const user = await requireUser();
    const data = await getChatData(user.id, channelId);
    if (!data) notFound();

    // key по каналу: при переключении состояние треда/черновика сбрасывается без эффектов.
    return <ChatView key={channelId} {...data} />;
}

export default function ChatPage({ params }: Props) {
    return (
        <Suspense
            fallback={
                <div className="p-6 font-mono text-xs text-neutral-500">
                    Loading chat…
                </div>
            }
        >
            <ChatContent params={params} />
        </Suspense>
    );
}

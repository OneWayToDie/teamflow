import { Suspense } from "react";
import { notFound } from "next/navigation";
import { ChatView } from "@/components/chat/ChatView";
import { getMockChannel, mockChannels, mockMessages, mockUsers } from "@/lib/mock-data";

type Props = { params: Promise<{ channelId: string }> };

async function ChatContent({ params }: Props) {
    const { channelId } = await params;
    if (!getMockChannel(channelId)) notFound();

    return (
        <ChatView
            channels={mockChannels}
            messages={mockMessages}
            users={mockUsers}
            channelId={channelId}
        />
    );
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

import { getCurrentUser } from "@/lib/auth";
import { getChannelAccess } from "@/lib/chat";
import { subscribeChatEvents, type ChatEvent } from "@/lib/events";

// SSE-поток на отдельном pg.Client с LISTEN "teamflow_chat_events".
// Подписка живёт до отключения браузера; каждое событие перепроверяется
// против текущих прав пользователя (ACL может измениться во время сессии).
export async function GET(request: Request) {
    const user = await getCurrentUser();
    if (!user) return new Response("Unauthorized", { status: 401 });

    const channelKey = new URL(request.url).searchParams.get("channelId");
    if (!channelKey) return new Response("channelId is required", { status: 400 });

    const access = await getChannelAccess(user.id, channelKey);
    if (!access) return new Response("Channel not found", { status: 404 });

    const encoder = new TextEncoder();
    let unsubscribe: (() => Promise<void>) | null = null;
    let heartbeat: ReturnType<typeof setInterval> | null = null;
    let closed = false;
    let controllerRef: ReadableStreamDefaultController<Uint8Array> | null = null;

    const cleanup = () => {
        if (closed) return;
        closed = true;
        if (heartbeat) clearInterval(heartbeat);
        request.signal.removeEventListener("abort", cleanup);
        const unsub = unsubscribe;
        unsubscribe = null;
        if (unsub) void unsub();
        if (controllerRef) {
            try {
                controllerRef.close();
            } catch {
                // Поток мог быть закрыт клиентом раньше.
            }
            controllerRef = null;
        }
    };

    const stream = new ReadableStream<Uint8Array>({
        start(controller) {
            controllerRef = controller;
            const send = (event: string, data: unknown) => {
                if (closed) return;
                try {
                    controller.enqueue(
                        encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`),
                    );
                } catch {
                    cleanup();
                }
            };

            request.signal.addEventListener("abort", cleanup, { once: true });

            send("ready", {
                channelId: access.channel.id,
                organizationId: access.organizationId,
            });

            subscribeChatEvents(
                (event: ChatEvent) => {
                    if (event.organizationId !== access.organizationId) return;
                    void getChannelAccess(user.id, event.channelId)
                        .then((allowed) => {
                            if (allowed) send("chat", event);
                        })
                        .catch(() => {
                            // Временная ошибка БД не должна рвать SSE-соединение.
                        });
                },
                (error) => {
                    console.error("[chat-sse] LISTEN error:", error.message);
                    cleanup();
                },
            )
                .then((unsub) => {
                    if (closed) {
                        void unsub();
                    } else {
                        unsubscribe = unsub;
                    }
                })
                .catch((error) => {
                    console.error("[chat-sse] subscribe failed:", error);
                    send("error", { message: "SSE subscription failed" });
                    cleanup();
                });

            // Heartbeat не даёт прокси/браузеру закрыть «тихий» поток.
            heartbeat = setInterval(() => send("ping", { at: Date.now() }), 20_000);
        },
        cancel() {
            cleanup();
        },
    });

    return new Response(stream, {
        headers: {
            "Content-Type": "text/event-stream; charset=utf-8",
            "Cache-Control": "no-cache, no-transform",
            Connection: "keep-alive",
            "X-Accel-Buffering": "no",
        },
    });
}

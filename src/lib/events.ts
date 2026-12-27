import "dotenv/config";
import { Client, Pool } from "pg";

// Все изменения чата публикуются через Postgres NOTIFY и доставляются
// подписчикам SSE через LISTEN — события видны между разными процессами
// (несколько инстансов Next.js, seed, psql), а не только в памяти одного воркера.
export const CHAT_NOTIFY_CHANNEL = "teamflow_chat_events";

export type ChatEventKind = "message" | "reaction" | "read" | "member";

export type ChatEvent = {
    kind: ChatEventKind;
    organizationId: string;
    channelId: string;
    messageId?: string;
    actorId: string;
    at: string;
};

const globalForEvents = globalThis as typeof globalThis & {
    __teamflowEventPool?: Pool;
};

function getPool(): Pool {
    if (!globalForEvents.__teamflowEventPool) {
        globalForEvents.__teamflowEventPool = new Pool({
            connectionString: process.env.DATABASE_URL,
            max: 2,
        });
    }
    return globalForEvents.__teamflowEventPool;
}

export async function publishChatEvent(event: ChatEvent): Promise<void> {
    await getPool().query("SELECT pg_notify($1, $2)", [
        CHAT_NOTIFY_CHANNEL,
        JSON.stringify(event),
    ]);
}

// Отдельное соединение на каждый SSE-поток: LISTEN требует выделенного
// клиента, который не используется для обычных запросов пула.
export async function subscribeChatEvents(
    onEvent: (event: ChatEvent) => void,
    onError?: (error: Error) => void,
): Promise<() => Promise<void>> {
    const client = new Client({ connectionString: process.env.DATABASE_URL });
    await client.connect();

    const handleNotification = (msg: { channel?: string; payload?: string }) => {
        if (msg.channel !== CHAT_NOTIFY_CHANNEL || !msg.payload) return;
        try {
            onEvent(JSON.parse(msg.payload) as ChatEvent);
        } catch {
            // Игнорируем невалидный payload, не роняем поток.
        }
    };
    const handleError = (error: Error) => onError?.(error);

    client.on("notification", handleNotification);
    client.on("error", handleError);
    await client.query(`LISTEN "${CHAT_NOTIFY_CHANNEL}"`);

    let closed = false;
    return async () => {
        if (closed) return;
        closed = true;
        client.removeListener("notification", handleNotification);
        client.removeListener("error", handleError);
        try {
            await client.query(`UNLISTEN "${CHAT_NOTIFY_CHANNEL}"`);
        } catch {
            // Соединение могло уже закрыться.
        }
        await client.end().catch(() => {});
    };
}

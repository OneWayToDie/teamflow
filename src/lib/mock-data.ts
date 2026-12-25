import type {
  Board,
  BoardSummary,
  ChatChannel,
  ChatMessage,
  Grant,
  UserLite,
} from "./types";

export const mockUsers: UserLite[] = [
    { id: "u1", name: "Alice", email: "alice@example.com", avatarColor: "bg-rose-500" },
    { id: "u2", name: "Bob", email: "bob@example.com", avatarColor: "bg-sky-500" },
    { id: "u3", name: "Carol", email: "carol@example.com", avatarColor: "bg-emerald-500" },
];

export const mockBoards: Board[] = [
    {
        id: "product",
        name: "Product Roadmap",
        columns: [
            {
                id: "backlog",
                title: "Backlog",
                cards: [
                    { id: "c1", title: "Research chat providers", labels: ["research"], assigneeId: "u1", commentsCount: 2 },
                    { id: "c2", title: "Define ACL model", labels: ["architecture"], assigneeId: "u2", commentsCount: 0 },
                ],
            },
            {
                id: "todo",
                title: "To Do",
                cards: [
                    { id: "c3", title: "Build app shell", labels: ["ui"], assigneeId: "u3", dueDate: "2026-01-10", commentsCount: 1 },
                ],
            },
            {
                id: "in-progress",
                title: "In Progress",
                cards: [
                    { id: "c4", title: "Kanban drag & drop", labels: ["ui", "feature"], assigneeId: "u1", commentsCount: 3 },
                ],
            },
            {
                id: "done",
                title: "Done",
                cards: [
                    { id: "c5", title: "Vertical slice: DB → UI", labels: ["infra"], assigneeId: "u2", commentsCount: 0 },
                ],
            },
        ],
    },
    {
        id: "marketing",
        name: "Marketing Q4",
        columns: [
            { id: "ideas", title: "Ideas", cards: [] },
            {
                id: "draft",
                title: "Draft",
                cards: [{ id: "m1", title: "Launch blog post", labels: ["content"], assigneeId: "u2", commentsCount: 0 }],
            },
            { id: "published", title: "Published", cards: [] },
        ],
    },
];

export const mockBoardSummaries: BoardSummary[] = mockBoards.map((b) => ({
    id: b.id,
    name: b.name,
}));

export function getMockBoard(id: string): Board | undefined {
    return mockBoards.find((b) => b.id === id);
}

export const mockGrants: Grant[] = [
    { id: "g1", principalLabel: "alice@example.com", role: "OWNER" },
    { id: "g2", principalLabel: "bob@example.com", role: "ADMIN" },
    { id: "g3", principalLabel: "carol@example.com", role: "VIEWER" },
];

export const mockChannels: ChatChannel[] = [
    { id: "general", name: "general", topic: "Team-wide updates", unreadCount: 0 },
    { id: "product", name: "product", topic: "Roadmap and releases", unreadCount: 2 },
    { id: "engineering", name: "engineering", topic: "Architecture and shipping", unreadCount: 0 },
];

export const mockMessages: ChatMessage[] = [
    {
        id: "m1",
        channelId: "general",
        authorId: "u1",
        text: "PostgreSQL и Prisma 8 подключены — /users читает реальные строки из БД.",
        createdAt: "2026-12-24T10:15:00.000Z",
        reactions: [{ emoji: "🚀", count: 3 }],
        threadReplies: [
            {
                id: "m1-r1",
                channelId: "general",
                authorId: "u2",
                text: "SQL виден прямо в логах dev-сервера.",
                createdAt: "2026-12-24T10:18:00.000Z",
            },
        ],
    },
    {
        id: "m2",
        channelId: "general",
        authorId: "u3",
        text: "Следом делаем интерактив доски и drag & drop на локальном состоянии.",
        createdAt: "2026-12-24T10:22:00.000Z",
    },
    {
        id: "m3",
        channelId: "product",
        authorId: "u2",
        text: "Нужна модалка Share с visibility PRIVATE / ORG / RESTRICTED.",
        createdAt: "2026-12-24T11:05:00.000Z",
        threadReplies: [
            {
                id: "m3-r1",
                channelId: "product",
                authorId: "u1",
                text: "Пока визуал, серверные проверки в Ф4.",
                createdAt: "2026-12-24T11:07:00.000Z",
            },
        ],
    },
    {
        id: "m4",
        channelId: "engineering",
        authorId: "u1",
        text: "Auth, организации и права подключим после готового UI-каркаса.",
        createdAt: "2026-12-24T11:40:00.000Z",
    },
];

export function getMockChannel(id: string): ChatChannel | undefined {
    return mockChannels.find((c) => c.id === id);
}
import type {
  Board,
  BoardSummary,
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

// Ф5: каналы и сообщения переведены на PostgreSQL (src/lib/chat.ts).
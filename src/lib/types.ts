export type UserLite = {
  id: string;
  name: string;
  email: string;
  avatarColor: string; // Tailwind background class, e.g. "bg-rose-500"
};

export type Card = {
  id: string;
  title: string;
  description?: string;
  labels: string[];
  assigneeId?: string;
  dueDate?: string; // ISO date
  commentsCount: number;
};

export type Column = {
  id: string;
  title: string;
  cards: Card[];
};

export type Board = {
  id: string;
  name: string;
  columns: Column[];
};

export type BoardSummary = {
  id: string;
  name: string;
};

export type BoardVisibility = "PRIVATE" | "ORG" | "RESTRICTED";

export type Grant = {
  id: string;
  principalLabel: string;
  role: "OWNER" | "ADMIN" | "MEMBER" | "VIEWER";
};

export type ChatChannel = {
  id: string;
  name: string;
  topic: string;
  unreadCount: number;
};

export type ChatMessage = {
  id: string;
  channelId: string;
  authorId: string;
  text: string;
  createdAt: string; // ISO timestamp
  reactions?: { emoji: string; count: number }[];
  threadReplies?: ChatMessage[];
};

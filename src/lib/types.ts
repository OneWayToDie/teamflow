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
  boardName?: string;
};

export type ChatChannel = {
  id: string;
  name: string;
  topic: string;
  visibility: "ORG" | "PRIVATE";
  canWrite: boolean;
  unreadCount: number;
};

export type ChatReaction = {
  emoji: string;
  count: number;
  mine: boolean;
};

export type ChatMessage = {
  id: string;
  channelId: string;
  authorId: string;
  parentId?: string | null;
  text: string;
  createdAt: string; // ISO timestamp
  reactions: ChatReaction[];
  threadReplies: ChatMessage[];
};

export type ChatData = {
  channels: ChatChannel[];
  messages: ChatMessage[];
  users: UserLite[];
  channelId: string;
  currentUserId: string;
  canWrite: boolean;
};

// A visitor's conversation with the site assistant, and later with Mohamed himself.

export type ChatStatus = "bot" | "human" | "closed";
export type ChatSender = "visitor" | "bot" | "human";

export interface ChatConversation {
  id: string;
  status: ChatStatus;
  name: string;
  contact: string;
  email: string;
  page: string;
  leadId: string | null;
  /** the Telegram message (the handoff card) that Mohamed replies to */
  telegramMessageId: number | null;
  aiTurns: number;
  createdAt: string;
  lastAt: string;
}

export interface ChatMessage {
  id: string;
  /** grows across all conversations; the widget asks for what came after the last one it has */
  seq: number;
  sender: ChatSender;
  text: string;
  telegramMessageId: number | null;
  createdAt: string;
}

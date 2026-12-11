import crypto from "crypto";
import fs from "fs/promises";
import path from "path";
import { and, asc, desc, eq, gt, sql } from "drizzle-orm";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import { getDb } from "@/db";
import * as schema from "@/db/schema";
import { chatConversations, chatMessages } from "@/db/schema";
import type { ChatConversation, ChatMessage, ChatSender } from "./types";

/**
 * Where the site chat keeps its conversations: Postgres when DATABASE_URL is set, otherwise a JSON
 * file next to the CMS one (local development). The visitor holds a random token; only its sha256
 * is stored, so a leaked table can't be used to read anyone's conversation.
 */

const MAX = { name: 80, contact: 32, email: 160, page: 200, text: 4000 };
const PAGE_SIZE = 50;
const TOKEN_RE = /^[0-9a-f]{32}$/;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const clip = (s: string, n: number) => s.slice(0, n);
const hashToken = (token: string) => crypto.createHash("sha256").update(token).digest("hex");
const isUuid = (s: string) => UUID_RE.test(s);
const toIso = (d: Date | string) => (d instanceof Date ? d : new Date(d)).toISOString();
const toNum = (n: number | string | null) => (n === null ? null : Number(n));

type Patch = Partial<Pick<ChatConversation, "status" | "name" | "contact" | "email" | "leadId" | "telegramMessageId" | "aiTurns">>;

function clean(patch: Patch): Patch {
  const out: Patch = {};
  if (patch.status !== undefined) out.status = patch.status;
  if (patch.name !== undefined) out.name = clip(patch.name, MAX.name);
  if (patch.contact !== undefined) out.contact = clip(patch.contact, MAX.contact);
  if (patch.email !== undefined) out.email = clip(patch.email, MAX.email);
  if (patch.leadId !== undefined) out.leadId = patch.leadId && isUuid(patch.leadId) ? patch.leadId : null;
  if (patch.telegramMessageId !== undefined) out.telegramMessageId = patch.telegramMessageId;
  if (patch.aiTurns !== undefined) out.aiTurns = Math.max(0, Math.round(patch.aiTurns));
  return out;
}

/* ───────────── Postgres ───────────── */

type Db = NodePgDatabase<typeof schema>;
let tablesReady: Promise<void> | null = null;

/** The chat's own tables, created on first use. Kept apart from the CMS bootstrap on purpose:
 *  a problem here must never stop the posts, solutions or leads from loading. */
function ensureChatTables(db: Db): Promise<void> {
  if (!tablesReady) {
    tablesReady = (async () => {
      await db.execute(sql`
        CREATE TABLE IF NOT EXISTS chat_conversations (
          id uuid PRIMARY KEY,
          token_hash char(64) NOT NULL UNIQUE,
          name text NOT NULL DEFAULT '',
          contact text NOT NULL DEFAULT '',
          email text NOT NULL DEFAULT '',
          page text NOT NULL DEFAULT '/',
          status varchar(8) NOT NULL DEFAULT 'bot',
          lead_id uuid,
          telegram_message_id bigint,
          ai_turns integer NOT NULL DEFAULT 0,
          created_at timestamptz NOT NULL DEFAULT now(),
          last_at timestamptz NOT NULL DEFAULT now()
        )
      `);
      await db.execute(sql`CREATE INDEX IF NOT EXISTS chat_conversations_tg_idx ON chat_conversations (telegram_message_id)`);
      await db.execute(sql`
        CREATE TABLE IF NOT EXISTS chat_messages (
          id uuid PRIMARY KEY,
          seq bigserial NOT NULL UNIQUE,
          conversation_id uuid NOT NULL REFERENCES chat_conversations (id) ON DELETE CASCADE,
          sender varchar(8) NOT NULL,
          text text NOT NULL,
          telegram_message_id bigint,
          created_at timestamptz NOT NULL DEFAULT now()
        )
      `);
      await db.execute(sql`CREATE INDEX IF NOT EXISTS chat_messages_conv_seq_idx ON chat_messages (conversation_id, seq)`);
      await db.execute(sql`CREATE INDEX IF NOT EXISTS chat_messages_tg_idx ON chat_messages (telegram_message_id)`);
    })().catch((err) => {
      tablesReady = null;
      throw err;
    });
  }
  return tablesReady;
}

async function readyDb(): Promise<Db | null> {
  const db = getDb();
  if (!db) return null;
  await ensureChatTables(db);
  return db;
}

function fromConvRow(r: typeof chatConversations.$inferSelect): ChatConversation {
  return {
    id: r.id,
    status: r.status as ChatConversation["status"],
    name: r.name,
    contact: r.contact,
    email: r.email,
    page: r.page,
    leadId: r.leadId,
    telegramMessageId: toNum(r.telegramMessageId),
    aiTurns: r.aiTurns,
    createdAt: toIso(r.createdAt),
    lastAt: toIso(r.lastAt),
  };
}

function fromMsgRow(r: typeof chatMessages.$inferSelect): ChatMessage {
  return {
    id: r.id,
    seq: Number(r.seq),
    sender: r.sender as ChatSender,
    text: r.text,
    telegramMessageId: toNum(r.telegramMessageId),
    createdAt: toIso(r.createdAt),
  };
}

/* ───────────── JSON file ───────────── */

interface LocalConv extends ChatConversation {
  tokenHash: string;
}
interface LocalMsg extends ChatMessage {
  conversationId: string;
}
interface LocalData {
  seq: number;
  conversations: LocalConv[];
  messages: LocalMsg[];
}

const localPath = () => path.join(process.cwd(), "data", "chat-store.json");

async function readLocal(): Promise<LocalData> {
  try {
    const d = JSON.parse(await fs.readFile(localPath(), "utf8")) as Partial<LocalData>;
    return {
      seq: typeof d.seq === "number" ? d.seq : 0,
      conversations: Array.isArray(d.conversations) ? d.conversations : [],
      messages: Array.isArray(d.messages) ? d.messages : [],
    };
  } catch {
    return { seq: 0, conversations: [], messages: [] };
  }
}

// one change at a time, so two requests can't overwrite each other's write
let queue: Promise<unknown> = Promise.resolve();
function withLocal<T>(fn: (d: LocalData) => T, write = false): Promise<T> {
  const run = queue.then(async () => {
    const d = await readLocal();
    const out = fn(d);
    if (write) {
      await fs.mkdir(path.dirname(localPath()), { recursive: true });
      await fs.writeFile(localPath(), JSON.stringify(d, null, 2), "utf8");
    }
    return out;
  });
  queue = run.catch(() => {});
  return run;
}

function pubConv(c: LocalConv): ChatConversation {
  return {
    id: c.id,
    status: c.status,
    name: c.name,
    contact: c.contact,
    email: c.email,
    page: c.page,
    leadId: c.leadId,
    telegramMessageId: c.telegramMessageId,
    aiTurns: c.aiTurns,
    createdAt: c.createdAt,
    lastAt: c.lastAt,
  };
}

function pubMsg(m: LocalMsg): ChatMessage {
  return { id: m.id, seq: m.seq, sender: m.sender, text: m.text, telegramMessageId: m.telegramMessageId, createdAt: m.createdAt };
}

/* ───────────── the store ───────────── */

export async function createConversation(page: string): Promise<{ conversation: ChatConversation; token: string }> {
  const token = crypto.randomBytes(16).toString("hex");
  const tokenHash = hashToken(token);
  const id = crypto.randomUUID();
  const at = clip(page || "/", MAX.page);
  const db = await readyDb();
  if (db) {
    const [row] = await db.insert(chatConversations).values({ id, tokenHash, page: at }).returning();
    return { conversation: fromConvRow(row), token };
  }
  const now = new Date().toISOString();
  const conv: LocalConv = {
    id,
    tokenHash,
    status: "bot",
    name: "",
    contact: "",
    email: "",
    page: at,
    leadId: null,
    telegramMessageId: null,
    aiTurns: 0,
    createdAt: now,
    lastAt: now,
  };
  await withLocal((d) => d.conversations.push(conv), true);
  return { conversation: pubConv(conv), token };
}

export async function findConversationByToken(token: string): Promise<ChatConversation | null> {
  if (!TOKEN_RE.test(token)) return null;
  const tokenHash = hashToken(token);
  const db = await readyDb();
  if (db) {
    const [row] = await db.select().from(chatConversations).where(eq(chatConversations.tokenHash, tokenHash)).limit(1);
    return row ? fromConvRow(row) : null;
  }
  return withLocal((d) => {
    const c = d.conversations.find((x) => x.tokenHash === tokenHash);
    return c ? pubConv(c) : null;
  });
}

export async function findConversationById(id: string): Promise<ChatConversation | null> {
  if (!isUuid(id)) return null;
  const db = await readyDb();
  if (db) {
    const [row] = await db.select().from(chatConversations).where(eq(chatConversations.id, id)).limit(1);
    return row ? fromConvRow(row) : null;
  }
  return withLocal((d) => {
    const c = d.conversations.find((x) => x.id === id);
    return c ? pubConv(c) : null;
  });
}

export async function addMessage(conversationId: string, sender: ChatSender, text: string): Promise<ChatMessage> {
  const id = crypto.randomUUID();
  const body = clip(text, MAX.text);
  const db = await readyDb();
  if (db) {
    const [row] = await db.insert(chatMessages).values({ id, conversationId, sender, text: body }).returning();
    await db.update(chatConversations).set({ lastAt: new Date() }).where(eq(chatConversations.id, conversationId));
    return fromMsgRow(row);
  }
  return withLocal((d) => {
    const conv = d.conversations.find((c) => c.id === conversationId);
    if (!conv) throw new Error("no such conversation");
    const now = new Date().toISOString();
    d.seq += 1;
    const msg: LocalMsg = { id, seq: d.seq, conversationId, sender, text: body, telegramMessageId: null, createdAt: now };
    d.messages.push(msg);
    conv.lastAt = now;
    return pubMsg(msg);
  }, true);
}

/** After `afterSeq`: the next messages, oldest first. Without it: the latest ones, oldest first. */
export async function listMessages(conversationId: string, afterSeq?: number, limit = PAGE_SIZE): Promise<ChatMessage[]> {
  const n = Math.min(Math.max(1, Math.floor(limit)), PAGE_SIZE);
  const db = await readyDb();
  if (db) {
    if (afterSeq !== undefined) {
      const rows = await db
        .select()
        .from(chatMessages)
        .where(and(eq(chatMessages.conversationId, conversationId), gt(chatMessages.seq, afterSeq)))
        .orderBy(asc(chatMessages.seq))
        .limit(n);
      return rows.map(fromMsgRow);
    }
    const rows = await db
      .select()
      .from(chatMessages)
      .where(eq(chatMessages.conversationId, conversationId))
      .orderBy(desc(chatMessages.seq))
      .limit(n);
    return rows.reverse().map(fromMsgRow);
  }
  return withLocal((d) => {
    const mine = d.messages.filter((m) => m.conversationId === conversationId).sort((a, b) => a.seq - b.seq);
    const picked = afterSeq !== undefined ? mine.filter((m) => m.seq > afterSeq).slice(0, n) : mine.slice(-n);
    return picked.map(pubMsg);
  });
}

export async function updateConversation(id: string, patch: Patch): Promise<ChatConversation | null> {
  if (!isUuid(id)) return null;
  const set = clean(patch);
  const db = await readyDb();
  if (db) {
    if (!Object.keys(set).length) return findConversationById(id);
    const [row] = await db.update(chatConversations).set(set).where(eq(chatConversations.id, id)).returning();
    return row ? fromConvRow(row) : null;
  }
  return withLocal((d) => {
    const c = d.conversations.find((x) => x.id === id);
    if (!c) return null;
    Object.assign(c, set);
    return pubConv(c);
  }, true);
}

/** Ties a Telegram message to the conversation (its handoff card), or to one of its messages
 *  (a forwarded visitor message), so a reply to either finds its way back. */
export async function linkTelegram(conversationId: string, telegramMessageId: number, messageId?: string): Promise<boolean> {
  if (!isUuid(conversationId) || (messageId !== undefined && !isUuid(messageId))) return false;
  if (!Number.isSafeInteger(telegramMessageId)) return false;
  const db = await readyDb();
  if (db) {
    const rows = messageId
      ? await db
          .update(chatMessages)
          .set({ telegramMessageId })
          .where(and(eq(chatMessages.id, messageId), eq(chatMessages.conversationId, conversationId)))
          .returning({ id: chatMessages.id })
      : await db
          .update(chatConversations)
          .set({ telegramMessageId })
          .where(eq(chatConversations.id, conversationId))
          .returning({ id: chatConversations.id });
    return rows.length > 0;
  }
  return withLocal((d) => {
    const target = messageId
      ? d.messages.find((m) => m.id === messageId && m.conversationId === conversationId)
      : d.conversations.find((c) => c.id === conversationId);
    if (!target) return false;
    target.telegramMessageId = telegramMessageId;
    return true;
  }, true);
}

export async function findConversationByTelegramMessageId(tg: number): Promise<ChatConversation | null> {
  if (!Number.isSafeInteger(tg)) return null;
  const db = await readyDb();
  if (db) {
    // the most recent one, should an id ever be linked twice
    const [conv] = await db
      .select()
      .from(chatConversations)
      .where(eq(chatConversations.telegramMessageId, tg))
      .orderBy(desc(chatConversations.lastAt))
      .limit(1);
    if (conv) return fromConvRow(conv);
    const [msg] = await db
      .select({ conversationId: chatMessages.conversationId })
      .from(chatMessages)
      .where(eq(chatMessages.telegramMessageId, tg))
      .orderBy(desc(chatMessages.seq))
      .limit(1);
    return msg ? findConversationById(msg.conversationId) : null;
  }
  return withLocal((d) => {
    const conv =
      d.conversations.findLast((c) => c.telegramMessageId === tg) ??
      d.conversations.find((c) => c.id === d.messages.findLast((m) => m.telegramMessageId === tg)?.conversationId);
    return conv ? pubConv(conv) : null;
  });
}

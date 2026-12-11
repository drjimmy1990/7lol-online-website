import crypto from "crypto";
import { notifyN8n } from "@/lib/n8n-notify";
import type { ChatConversation, ChatMessage } from "./types";

/**
 * The chat's link to n8n. The assistant lives there (phase 3), so the site only asks it for a
 * reply, tells it what happened, and takes Mohamed's replies back through a signed hook.
 * Everything is signed with N8N_WEBHOOK_SECRET as HMAC-SHA256 of the raw body, `sha256=<hex>`.
 */

const ASK_TIMEOUT_MS = 12_000;

/** The assistant is on once its webhook is set. Read per request, so the server .env decides. */
export function chatLive(): boolean {
  return Boolean(process.env.N8N_CHAT_WEBHOOK_URL?.trim());
}

function sign(raw: string): string | null {
  const secret = process.env.N8N_WEBHOOK_SECRET?.trim();
  return secret ? `sha256=${crypto.createHmac("sha256", secret).update(raw).digest("hex")}` : null;
}

/** Asks the assistant for its next reply. Null when it's off, slow (12 s), down or makes no sense. */
export async function askBot(
  conv: ChatConversation,
  history: ChatMessage[],
): Promise<{ reply: string; handoff: boolean } | null> {
  const url = process.env.N8N_CHAT_WEBHOOK_URL?.trim();
  if (!url) return null;
  const body = JSON.stringify({
    event: "chat.ask",
    conversation: { id: conv.id, page: conv.page, aiTurns: conv.aiTurns },
    messages: history.map((m) => ({ from: m.sender, text: m.text })),
  });
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  const signature = sign(body);
  if (signature) headers["x-7lol-signature"] = signature;
  try {
    const res = await fetch(url, { method: "POST", headers, body, signal: AbortSignal.timeout(ASK_TIMEOUT_MS) });
    if (!res.ok) return null;
    const j = (await res.json()) as { reply?: unknown; handoff?: unknown };
    const reply = typeof j.reply === "string" ? j.reply.trim().slice(0, 4000) : "";
    const handoff = j.handoff === true;
    if (!reply && !handoff) return null;
    return { reply, handoff };
  } catch (err) {
    console.warn("[chat] the assistant did not answer:", err instanceof Error ? err.name : "error");
    return null;
  }
}

/** Tells n8n what happened (a handoff, a new message for Mohamed). Never throws. */
export function chatEvent(payload: { event: string } & Record<string, unknown>): Promise<void> {
  return notifyN8n(process.env.N8N_CHAT_EVENTS_WEBHOOK_URL, payload);
}

/** Checks a hook call's signature. Always false while the secret is unset. */
export function verifySignature(raw: string, header: string | null): boolean {
  const expected = sign(raw);
  if (!expected || !header) return false;
  const a = Buffer.from(header.trim());
  const b = Buffer.from(expected);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

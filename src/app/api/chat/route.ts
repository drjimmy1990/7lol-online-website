import { NextResponse } from "next/server";
import { z } from "zod";
import { askBot, chatEvent, chatLive } from "@/lib/chat/n8n";
import { addMessage, createConversation, findConversationByToken, listMessages, updateConversation } from "@/lib/chat/store";
import type { ChatConversation } from "@/lib/chat/types";
import { clientIp, rateLimiter } from "@/lib/rate-limit";
import { readJsonBody } from "@/lib/request-body";

/**
 * The site chat. GET without a token: is the assistant on? GET with `x-chat-token`: the
 * conversation's status and its messages after `?after=<seq>`. POST: a visitor message, answered
 * by the assistant through n8n until it hands the visitor to Mohamed. With N8N_CHAT_WEBHOOK_URL
 * unset it is off: POST stores nothing and the widget sends questions to /api/ask instead.
 * The token always travels in a header, never in the URL, so it stays out of the access logs.
 */
export const dynamic = "force-dynamic";

const WINDOW_MS = 10 * 60 * 1000;
const MAX_AI_TURNS = 6;
// Roomy on purpose: many phones share one address. Polling every 4 s with the panel open is 150
// reads per 10 minutes, so 1200 covers several visitors behind one address.
const readLimited = rateLimiter({ windowMs: WINDOW_MS, perIp: 1200 });
const sendLimited = rateLimiter({ windowMs: WINDOW_MS, perIp: 60, overall: 1000 });
const NO_STORE = { "Cache-Control": "no-store" };

const sendSchema = z.object({
  text: z.string().trim().min(1).max(1500),
  page: z.string().trim().max(300).optional(),
  website: z.string().max(200).optional(),
});

const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: NO_STORE });

export async function GET(request: Request) {
  const live = chatLive();
  const token = request.headers.get("x-chat-token")?.trim();
  if (!token) return json({ live });
  if (readLimited(clientIp(request))) return json({ error: "rate_limited" }, 429);
  try {
    const conv = await findConversationByToken(token);
    if (!conv) return json({ error: "not_found" }, 404);
    const raw = new URL(request.url).searchParams.get("after");
    const after = raw !== null && /^\d{1,15}$/.test(raw) ? Number(raw) : undefined;
    const messages = await listMessages(conv.id, after);
    return json({ live, status: conv.status, messages: messages.map(({ seq, sender, text }) => ({ seq, sender, text })) });
  } catch (err) {
    console.error("[chat] could not read the conversation:", err);
    return json({ error: "server" }, 500);
  }
}

export async function POST(request: Request) {
  if (!chatLive()) return json({ live: false });

  const read = await readJsonBody(request, 16 * 1024);
  if (!read.ok) return json({ error: "bad_request" }, read.status);
  const body = read.value;
  const parsed = sendSchema.safeParse(body);
  if (!parsed.success) return json({ error: "invalid" }, 400);
  const { text, page, website } = parsed.data;

  // Bots fill the hidden field. Answer as if it worked and keep nothing.
  if (website) return json({ ok: true });
  if (sendLimited(clientIp(request))) return json({ error: "rate_limited" }, 429);

  try {
    // an unknown token (an old conversation, a reset database) simply starts a new one
    let token = request.headers.get("x-chat-token")?.trim() || "";
    let conv: ChatConversation | null = token ? await findConversationByToken(token) : null;
    if (!conv) {
      const created = await createConversation(page || "/");
      conv = created.conversation;
      token = created.token;
    }
    if (conv.status === "closed") conv = (await updateConversation(conv.id, { status: "bot" })) ?? conv;

    const mine = await addMessage(conv.id, "visitor", text);

    if (conv.status === "human") {
      void chatEvent({ event: "chat.message", conversation: { id: conv.id }, message: { id: mine.id, text } });
      return json({ token, status: "human", seq: mine.seq });
    }
    if (conv.aiTurns >= MAX_AI_TURNS) return json({ token, status: "bot", seq: mine.seq, handoff: true });

    const answer = await askBot(conv, await listMessages(conv.id, undefined, 20));
    if (!answer) return json({ token, status: "bot", seq: mine.seq, handoff: true, fallback: true });

    const reply = answer.reply ? await addMessage(conv.id, "bot", answer.reply) : null;
    await updateConversation(conv.id, { aiTurns: conv.aiTurns + 1 });
    return json({
      token,
      status: "bot",
      seq: mine.seq,
      replySeq: reply?.seq,
      reply: reply?.text,
      handoff: answer.handoff,
    });
  } catch (err) {
    console.error("[chat] could not take the message:", err);
    return json({ error: "server" }, 500);
  }
}

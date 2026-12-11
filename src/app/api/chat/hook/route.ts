import { NextResponse } from "next/server";
import { z } from "zod";
import { updateLeadStatus } from "@/lib/cms/repository";
import { verifySignature } from "@/lib/chat/n8n";
import {
  addMessage,
  findConversationById,
  findConversationByTelegramMessageId,
  linkTelegram,
  updateConversation,
} from "@/lib/chat/store";
import { readBodyText } from "@/lib/request-body";

/**
 * n8n calls back here, signed with N8N_WEBHOOK_SECRET (`x-7lol-signature: sha256=<hex>` of the raw
 * body), with `ts` (epoch ms) inside the body. Unsigned, badly signed or stale calls get 401, and
 * with the secret unset every call does. Each signed call works once: the same call sent again
 * (a captured copy, say) gets 401 too.
 *   link:  ties the Telegram message n8n sent to a conversation (or to one of its messages)
 *   reply: Mohamed answered that Telegram message; his text goes back to the visitor
 *   close: the conversation is done; its lead becomes «contacted»
 */
export const dynamic = "force-dynamic";

const MAX_SKEW_MS = 5 * 60 * 1000;
const tgId = z.number().int().positive().max(Number.MAX_SAFE_INTEGER);

// Signatures of the calls already taken, until their `ts` is too old to pass anyway.
const used = new Map<string, number>();
function firstUse(signature: string, now: number): boolean {
  for (const [sig, until] of used) if (until <= now) used.delete(sig);
  if (used.has(signature)) return false;
  used.set(signature, now + 2 * MAX_SKEW_MS);
  return true;
}

const schema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("link"), conversationId: z.string(), telegramMessageId: tgId, messageId: z.string().optional() }),
  z.object({ action: z.literal("reply"), replyTo: tgId, text: z.string().trim().min(1).max(4000) }),
  z.object({ action: z.literal("close"), replyTo: tgId.optional(), conversationId: z.string().optional() }),
]);

const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });

export async function POST(request: Request) {
  const read = await readBodyText(request, 20_000);
  if (!read.ok) return json({ error: read.status === 413 ? "too_large" : "bad_request" }, read.status);
  const raw = read.value;
  const signature = request.headers.get("x-7lol-signature")?.trim().toLowerCase() ?? "";
  if (!verifySignature(raw, signature)) return json({ error: "unauthorized" }, 401);

  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return json({ error: "bad_request" }, 400);
  }
  const ts = (body as { ts?: unknown } | null)?.ts;
  if (typeof ts !== "number" || !Number.isFinite(ts) || Math.abs(Date.now() - ts) > MAX_SKEW_MS) {
    return json({ error: "stale" }, 401);
  }
  if (!firstUse(signature, Date.now())) return json({ error: "replayed" }, 401);
  const parsed = schema.safeParse(body);
  if (!parsed.success) return json({ error: "invalid" }, 400);
  const call = parsed.data;

  try {
    if (call.action === "link") {
      const ok = await linkTelegram(call.conversationId, call.telegramMessageId, call.messageId);
      return ok ? json({ ok: true }) : json({ error: "not_found" }, 404);
    }

    if (call.action === "reply") {
      const conv = await findConversationByTelegramMessageId(call.replyTo);
      if (!conv) return json({ error: "not_found" }, 404);
      const msg = await addMessage(conv.id, "human", call.text);
      if (conv.status !== "human") await updateConversation(conv.id, { status: "human" });
      return json({ ok: true, conversationId: conv.id, seq: msg.seq });
    }

    const conv =
      call.replyTo !== undefined
        ? await findConversationByTelegramMessageId(call.replyTo)
        : call.conversationId
          ? await findConversationById(call.conversationId)
          : null;
    if (!conv) return json({ error: "not_found" }, 404);
    await updateConversation(conv.id, { status: "closed" });
    if (conv.leadId) await updateLeadStatus(conv.leadId, "contacted");
    return json({ ok: true, conversationId: conv.id });
  } catch (err) {
    console.error("[chat] the hook failed:", err);
    used.delete(signature); // nothing was done, so n8n may send this same call again
    return json({ error: "server" }, 500);
  }
}

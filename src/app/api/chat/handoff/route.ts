import { NextResponse } from "next/server";
import { z } from "zod";
import { normalizeEmail, normalizePhone } from "@/lib/contact-format";
import { createLead } from "@/lib/cms/repository";
import { chatEvent, chatLive } from "@/lib/chat/n8n";
import { createConversation, findConversationByToken, listMessages, updateConversation } from "@/lib/chat/store";
import type { ChatConversation, ChatSender } from "@/lib/chat/types";
import { clientIp, rateLimiter } from "@/lib/rate-limit";
import { readJsonBody } from "@/lib/request-body";

/**
 * The visitor asks for Mohamed himself: leaves a name, a WhatsApp number and maybe an email.
 * The conversation lands in the leads inbox (track "chat", the transcript in the notes) and n8n
 * gets `chat.handoff`, which can put it in front of Mohamed on Telegram.
 */
export const dynamic = "force-dynamic";

// 20 per address and 300 from everyone per 10 minutes: roomy for phones sharing an address,
// while many addresses still can't flood the inbox
const limited = rateLimiter({ windowMs: 10 * 60 * 1000, perIp: 20, overall: 300 });
const NO_STORE = { "Cache-Control": "no-store" };
const LABEL: Record<ChatSender, string> = { visitor: "زائر", bot: "رد آلي", human: "محمد" };

const schema = z.object({
  name: z.string().trim().min(2).max(80),
  phone: z.string().max(40),
  email: z.string().max(160).optional(),
  page: z.string().trim().max(300).optional(),
  website: z.string().max(200).optional(),
});

const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: NO_STORE });

export async function POST(request: Request) {
  // off means phase 1: the widget sends questions to /api/ask, and nothing is stored here
  if (!chatLive()) return json({ live: false }, 409);

  const read = await readJsonBody(request, 16 * 1024);
  if (!read.ok) return json({ error: "bad_request" }, read.status);
  const body = read.value;
  const parsed = schema.safeParse(body);
  if (!parsed.success) return json({ error: "invalid" }, 400);
  const { name, page, website } = parsed.data;
  if (website) return json({ ok: true }, 201);

  const phone = normalizePhone(parsed.data.phone);
  if (!("phone" in phone)) return json({ error: "contact", reason: phone.error }, 400);
  const email = normalizeEmail(parsed.data.email ?? "");
  if (email === null) return json({ error: "email" }, 400);

  if (limited(clientIp(request))) return json({ error: "rate_limited" }, 429);

  try {
    // no conversation yet (the first message never went through): start one, so the visitor still
    // reaches Mohamed
    let token = request.headers.get("x-chat-token")?.trim() || "";
    let conv: ChatConversation | null = token ? await findConversationByToken(token) : null;
    if (!conv) {
      const created = await createConversation(page || "/");
      conv = created.conversation;
      token = created.token;
    }

    const messages = await listMessages(conv.id);
    const transcript = messages.map((m) => `${LABEL[m.sender]}: ${m.text}`).join("\n");
    const notes = [transcript || "(طلب يكلّم محمد من غير رسايل)", email ? `الإيميل: ${email}` : ""].filter(Boolean).join("\n\n");

    // one lead per conversation: a second handoff only updates the contact details
    const leadId =
      conv.leadId ??
      (
        await createLead({
          track: "chat",
          sector: conv.page.slice(0, 80) || "/",
          features: [],
          timeline: "-",
          name,
          contact: phone.phone,
          notes: notes.slice(0, 8000),
          locale: "ar",
        })
      ).id;

    await updateConversation(conv.id, { name, contact: phone.phone, email, leadId, status: "human" });
    void chatEvent({
      event: "chat.handoff",
      conversation: { id: conv.id, page: conv.page },
      leadId,
      visitor: { name, phone: phone.phone, email: email || null },
      messages: messages.slice(-20).map((m) => ({ id: m.id, from: m.sender, text: m.text })),
    });
    return json({ token, status: "human" }, 201);
  } catch (err) {
    console.error("[chat] could not hand the visitor over:", err);
    return json({ error: "server" }, 500);
  }
}

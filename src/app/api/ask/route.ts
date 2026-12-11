import { NextResponse } from "next/server";
import { askSchema, normalizeEmail, normalizePhone } from "@/lib/ask";
import { createLead } from "@/lib/cms/repository";
import { notifyN8n } from "@/lib/n8n-notify";
import { clientIp, rateLimiter } from "@/lib/rate-limit";
import { readJsonBody } from "@/lib/request-body";

// Questions from the chat widget. Kept in the leads inbox (track "question") and sent to n8n as
// `question.created`, which can forward them to Telegram.

// 20 questions per address and 300 from everyone per 10 minutes: roomy, since many phones in
// Egypt share one address, but a flood still can't bury the inbox
const limited = rateLimiter({ windowMs: 10 * 60 * 1000, perIp: 20, overall: 300 });

export async function POST(request: Request) {
  const read = await readJsonBody(request, 16 * 1024);
  if (!read.ok) return NextResponse.json({ error: "bad_request" }, { status: read.status });
  const body = read.value;

  const parsed = askSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "invalid" }, { status: 400 });
  const { question, name, page, website } = parsed.data;

  // Bots fill the hidden field. Answer as if it worked and keep nothing.
  if (website) return NextResponse.json({ ok: true }, { status: 201 });

  const phone = normalizePhone(parsed.data.contact);
  if (!("phone" in phone)) return NextResponse.json({ error: "contact", reason: phone.error }, { status: 400 });
  const contact = phone.phone;
  const email = normalizeEmail(parsed.data.email ?? "");
  if (email === null) return NextResponse.json({ error: "email" }, { status: 400 });

  if (limited(clientIp(request), Date.now())) {
    return NextResponse.json({ error: "rate_limited" }, { status: 429 });
  }

  try {
    const lead = await createLead({
      track: "question",
      sector: page.slice(0, 80) || "/",
      features: [],
      timeline: "-",
      name,
      contact,
      notes: email ? `${question}\n\nالإيميل: ${email}` : question,
      locale: "ar",
    });
    void notifyN8n(process.env.N8N_ASK_WEBHOOK_URL || process.env.N8N_LEAD_WEBHOOK_URL, {
      event: "question.created",
      question: { id: lead.id, name, contact, email: email || null, question, page, createdAt: lead.createdAt },
    });
    return NextResponse.json({ ok: true }, { status: 201 });
  } catch (err) {
    console.error("[ask] could not save the question:", err);
    return NextResponse.json({ error: "server" }, { status: 500 });
  }
}

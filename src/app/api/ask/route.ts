import { NextResponse } from "next/server";
import { askSchema, normalizeEmail, normalizePhone } from "@/lib/ask";
import { createLead } from "@/lib/cms/repository";
import { notifyN8n } from "@/lib/n8n-notify";

// Questions from the chat widget. Kept in the leads inbox (track "question") and sent to n8n as
// `question.created`, which can forward them to Telegram.

const WINDOW_MS = 10 * 60 * 1000;
const PER_IP = 5; // questions per visitor per window
const OVERALL = 60; // questions from everyone per window, so a flood can't bury the inbox
const hits = new Map<string, number[]>();
let overall: number[] = [];

/** The client address. Nginx overwrites X-Real-IP with the connecting address; X-Forwarded-For's
 *  rightmost entry is the one our proxy added. The leftmost entries are whatever the client sent. */
function clientIp(request: Request): string {
  const real = request.headers.get("x-real-ip")?.trim();
  if (real) return real;
  const chain = request.headers.get("x-forwarded-for")?.split(",").map((s) => s.trim()).filter(Boolean);
  return chain?.length ? chain[chain.length - 1] : "local";
}

function limited(ip: string, now: number): boolean {
  overall = overall.filter((t) => now - t < WINDOW_MS);
  const mine = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  if (mine.length >= PER_IP || overall.length >= OVERALL) {
    hits.set(ip, mine);
    return true;
  }
  mine.push(now);
  overall.push(now);
  hits.set(ip, mine);
  if (hits.size > 5000) {
    for (const [k, v] of hits) if (!v.some((t) => now - t < WINDOW_MS)) hits.delete(k);
  }
  return false;
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "bad_request" }, { status: 400 });
  }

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

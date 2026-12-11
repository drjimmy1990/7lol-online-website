import crypto from "crypto";
import { NextResponse } from "next/server";
import { createLead } from "@/lib/cms/repository";
import { leadCreateSchema } from "@/lib/cms/validators";
import { clientIp, rateLimiter } from "@/lib/rate-limit";
import { readJsonBody } from "@/lib/request-body";

// The /start brief. 20 per address and 300 from everyone per 10 minutes: roomy, since many
// phones in Egypt share one address, but a flood still can't bury the inbox.
const limited = rateLimiter({ windowMs: 10 * 60 * 1000, perIp: 20, overall: 300 });

async function notifyN8nWebhook(payload: unknown): Promise<void> {
  const url = process.env.N8N_LEAD_WEBHOOK_URL?.trim();
  if (!url) return;

  const body = JSON.stringify(payload);
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  const secret = process.env.N8N_WEBHOOK_SECRET?.trim();
  if (secret) {
    const sig = crypto.createHmac("sha256", secret).update(body).digest("hex");
    headers["x-7lol-signature"] = `sha256=${sig}`;
  }

  try {
    await fetch(url, {
      method: "POST",
      headers,
      body,
      signal: AbortSignal.timeout(5000),
    });
  } catch (err) {
    console.warn("[Leads] n8n webhook notification failed:", err);
  }
}

export async function POST(request: Request) {
  if (limited(clientIp(request))) {
    return NextResponse.json({ error: "Too many requests, try again in a few minutes" }, { status: 429 });
  }
  const read = await readJsonBody(request, 32 * 1024);
  if (!read.ok) return NextResponse.json({ error: "Invalid request" }, { status: read.status });

  try {
    const parsed = leadCreateSchema.safeParse(read.value);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please complete all required fields", details: parsed.error.flatten() },
        { status: 400 },
      );
    }

    const lead = await createLead(parsed.data);
    void notifyN8nWebhook({ event: "lead.created", lead });

    return NextResponse.json({ id: lead.id }, { status: 201 });
  } catch (err) {
    // the details stay in the server log; the visitor gets a plain message
    console.error("[Leads] could not save the brief:", err instanceof Error ? err.name : "error");
    return NextResponse.json({ error: "Failed to save project brief" }, { status: 500 });
  }
}

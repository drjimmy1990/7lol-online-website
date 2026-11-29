import crypto from "crypto";
import { NextResponse } from "next/server";
import { createLead } from "@/lib/cms/repository";
import { leadCreateSchema } from "@/lib/cms/validators";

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
  try {
    const body = await request.json();
    const parsed = leadCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please complete all required fields", details: parsed.error.flatten() },
        { status: 400 },
      );
    }

    const lead = await createLead(parsed.data);
    void notifyN8nWebhook({ event: "lead.created", lead });

    return NextResponse.json({ id: lead.id, lead }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to save project brief";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

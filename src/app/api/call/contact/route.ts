import { NextResponse } from "next/server";
import { z } from "zod";
import { aiToolLimit } from "@/lib/call/limits";
import { recordOutcome } from "@/lib/call/outcome";
import { findCallByToken, setCallContact } from "@/lib/call/store";
import { normalizeEmail, normalizePhone } from "@/lib/contact-format";
import { errorLabel } from "@/lib/error-label";
import { clientIp } from "@/lib/rate-limit";
import { readJsonBody } from "@/lib/request-body";

/**
 * The assistant's contact card (its show_contact_form tool). The name and number come only from
 * here, never from what the agent says. The lead is made straight away, so the number reaches
 * Mohamed even if the summary never comes. Once per call.
 */
export const dynamic = "force-dynamic";

const schema = z.object({
  name: z.string().trim().min(2).max(80),
  phone: z.string().max(40),
  email: z.string().max(160).optional(),
  website: z.string().max(200).optional(),
});

const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });

export async function POST(request: Request) {
  const call = await findCallByToken(request.headers.get("x-call-token")?.trim() ?? "");
  if (!call || call.kind !== "ai" || call.status !== "started") return json({ error: "not_found" }, 404);
  if (call.contact) return json({ error: "already" }, 409);
  if (aiToolLimit(clientIp(request))) return json({ error: "rate_limited" }, 429);

  const read = await readJsonBody(request, 16 * 1024);
  if (!read.ok) return json({ error: "bad_request" }, read.status);
  const parsed = schema.safeParse(read.value);
  if (!parsed.success) return json({ error: "invalid" }, 400);
  if (parsed.data.website) return json({ ok: true }, 201);

  const phone = normalizePhone(parsed.data.phone);
  if (!("phone" in phone)) return json({ error: "contact", reason: phone.error }, 400);
  const email = normalizeEmail(parsed.data.email ?? "");
  if (email === null) return json({ error: "email" }, 400);

  try {
    const saved = await setCallContact(call.id, { name: parsed.data.name, contact: phone.phone, email });
    // another card got there first, or the call ended meanwhile
    if (!saved) return json({ error: "already" }, 409);
    await recordOutcome(saved, "ai");
    return json({ ok: true }, 201);
  } catch (err) {
    console.error("[calls] could not save the assistant's card:", errorLabel(err));
    return json({ error: "server" }, 500);
  }
}

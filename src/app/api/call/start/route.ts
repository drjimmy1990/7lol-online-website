import { NextResponse } from "next/server";
import { z } from "zod";
import { createCall } from "@/lib/call/store";
import { sweepNowAndThen } from "@/lib/call/sweep";
import { normalizeEmail, normalizePhone } from "@/lib/contact-format";
import { errorLabel } from "@/lib/error-label";
import { clientIp, rateLimiter } from "@/lib/rate-limit";
import { readJsonBody } from "@/lib/request-body";

/**
 * A caller who chose «سيب رسالة صوتية» fills the card (name, WhatsApp number, maybe an email), and
 * the call starts here. The token that comes back lets that browser, and only it, send the
 * recording or end the call.
 */
export const dynamic = "force-dynamic";

// 10 per address, and 60 from everyone per 10 minutes, so switching addresses can't flood Mohamed
const limited = rateLimiter({ windowMs: 10 * 60 * 1000, perIp: 10, overall: 60 });
const NO_STORE = { "Cache-Control": "no-store" };

const schema = z.object({
  // phase 1 has only voice messages; the assistant and live calls start elsewhere
  kind: z.literal("voicemail"),
  name: z.string().trim().min(2).max(80),
  phone: z.string().max(40),
  email: z.string().max(160).optional(),
  page: z.string().trim().max(300).optional(),
  website: z.string().max(200).optional(),
});

const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: NO_STORE });

export async function POST(request: Request) {
  const read = await readJsonBody(request, 16 * 1024);
  if (!read.ok) return json({ error: "bad_request" }, read.status);
  const parsed = schema.safeParse(read.value);
  if (!parsed.success) return json({ error: "invalid" }, 400);
  const { name, page, website } = parsed.data;
  if (website) return json({ ok: true }, 201);

  const phone = normalizePhone(parsed.data.phone);
  if (!("phone" in phone)) return json({ error: "contact", reason: phone.error }, 400);
  const email = normalizeEmail(parsed.data.email ?? "");
  if (email === null) return json({ error: "email" }, 400);

  if (limited(clientIp(request))) return json({ error: "rate_limited" }, 429);
  // calls nobody finished become missed calls; the visitor doesn't wait for it
  void sweepNowAndThen();

  try {
    const { token } = await createCall({ kind: "voicemail", page: page || "/", name, contact: phone.phone, email });
    return json({ token }, 201);
  } catch (err) {
    console.error("[calls] could not start a call:", errorLabel(err));
    return json({ error: "server" }, 500);
  }
}

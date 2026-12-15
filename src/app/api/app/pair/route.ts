import { NextResponse } from "next/server";
import { z } from "zod";
import { createDevice } from "@/lib/call/devices";
import { takePairing } from "@/lib/call/pairing";
import { errorLabel } from "@/lib/error-label";
import { clientIp, rateLimiter } from "@/lib/rate-limit";
import { readJsonBody } from "@/lib/request-body";

/**
 * The calls app pairs a phone with the one-time code from the admin's «Phones» section and gets
 * its device token back, once. Five tries per address and twenty from everyone per 10 minutes.
 */
export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store" };
const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: NO_STORE });

const limited = rateLimiter({ windowMs: 10 * 60 * 1000, perIp: 5, overall: 20 });
const schema = z
  .object({ code: z.string().max(12), name: z.string().trim().min(1).max(60), fcmToken: z.string().min(20).max(512) })
  .strict();

export async function POST(request: Request) {
  // before the code is looked at, so a refused try never counts against the open code
  if (limited(clientIp(request))) return json({ error: "rate_limited" }, 429);
  const read = await readJsonBody(request, 1024);
  if (!read.ok) return json({ error: "invalid" }, read.status === 413 ? 413 : 400);
  const parsed = schema.safeParse(read.value);
  if (!parsed.success) return json({ error: "invalid" }, 400);
  if (!takePairing(parsed.data.code)) return json({ error: "code" }, 401);
  try {
    const made = await createDevice({ name: parsed.data.name, fcmToken: parsed.data.fcmToken });
    if (made === "too_many") return json({ error: "too_many" }, 409);
    return json({ deviceId: made.device.id, token: made.token }, 201);
  } catch (err) {
    console.error("[app] could not pair a phone:", errorLabel(err));
    return json({ error: "server" }, 500);
  }
}

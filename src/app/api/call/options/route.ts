import { NextResponse } from "next/server";
import { aiConfigured } from "@/lib/call/elevenlabs";
import { ownerAvailable } from "@/lib/call/live";
import { getCallSettings } from "@/lib/call/store";
import { errorLabel } from "@/lib/error-label";
import { clientIp, rateLimiter } from "@/lib/rate-limit";

/**
 * What the «كلّمنا» menu can offer right now: the assistant (option 1) and Mohamed himself
 * (option 2: his switch is on, a device of his can ring, and he isn't in a call). Nothing about
 * the visitor goes in or comes out.
 */
export const dynamic = "force-dynamic";

const limited = rateLimiter({ windowMs: 10 * 60 * 1000, perIp: 60 });
const NONE = { ai: false, owner: false };
const json = (body: unknown) => NextResponse.json(body, { headers: { "Cache-Control": "no-store" } });

export async function GET(request: Request) {
  if (limited(clientIp(request))) return json(NONE);
  try {
    const s = await getCallSettings();
    return json({ ai: s.aiEnabled && aiConfigured(), owner: await ownerAvailable() });
  } catch (err) {
    console.error("[calls] could not read the call settings:", errorLabel(err));
    return json(NONE);
  }
}

import { NextResponse } from "next/server";
import { ownerAvailable } from "@/lib/call/live";
import { aiToolLimit } from "@/lib/call/limits";
import { findCallByToken } from "@/lib/call/store";
import { clientIp } from "@/lib/rate-limit";

/**
 * The assistant's transfer_to_mohamed tool. Its answer goes back to the agent as is: ok true when
 * Mohamed can take the call (the browser then ends the assistant and rings him, option 2), or ok
 * false with a reason.
 */
export const dynamic = "force-dynamic";

const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });

export async function POST(request: Request) {
  const call = await findCallByToken(request.headers.get("x-call-token")?.trim() ?? "");
  if (!call || call.kind !== "ai" || call.status !== "started") return json({ error: "not_found" }, 404);
  if (aiToolLimit(clientIp(request))) return json({ error: "rate_limited" }, 429);
  try {
    if (await ownerAvailable()) return json({ ok: true });
  } catch {
    /* can't tell: he's busy */
  }
  return json({ ok: false, reason: "busy" });
}

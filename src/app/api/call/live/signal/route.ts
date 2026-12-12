import { NextResponse } from "next/server";
import { z } from "zod";
import { hub } from "@/lib/call/live";
import { liveSignalLimit, signalSchema } from "@/lib/call/limits";
import { findCallByToken, finishCall } from "@/lib/call/store";
import { errorLabel } from "@/lib/error-label";
import { clientIp } from "@/lib/rate-limit";
import { readJsonBody } from "@/lib/request-body";

/**
 * The caller's messages to Mohamed's browser during a live call: its answer to his offer, its ICE
 * candidates, or a hang-up (`failed`: answered, but no audio ever got through, so a voice message
 * comes next on the same call). Only for the call its token belongs to, while that call is going.
 */
export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store" };
const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: NO_STORE });

const schema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("answer"), sdp: signalSchema.sdp }),
  z.object({ type: z.literal("ice"), candidate: signalSchema.candidate }),
  z.object({ type: z.literal("hangup"), failed: z.boolean().optional() }),
]);

export async function POST(request: Request) {
  if (liveSignalLimit(clientIp(request))) return json({ error: "rate_limited" }, 429);
  const call = await findCallByToken(request.headers.get("x-call-token")?.trim() ?? "");
  if (!call || call.kind !== "live") return json({ error: "not_found" }, 404);
  const read = await readJsonBody(request, 24 * 1024);
  if (!read.ok) return json({ error: "bad_request" }, read.status);
  const parsed = schema.safeParse(read.value);
  if (!parsed.success) return json({ error: "invalid" }, 400);
  const msg = parsed.data;
  if (!hub().fromCaller(call.id, msg)) return json({ error: "not_in_call" }, 409);
  // the row waits for the voice message before the caller is told to record it
  if (msg.type === "hangup" && msg.failed) {
    try {
      await finishCall(call.id, ["answered", "ringing"], "unavailable");
    } catch (err) {
      console.error("[calls] could not mark a live call unavailable:", errorLabel(err));
    }
  }
  return json({ ok: true });
}

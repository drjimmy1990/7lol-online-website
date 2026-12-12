import { NextResponse } from "next/server";
import { z } from "zod";
import { hub } from "@/lib/call/live";
import { liveSignalLimit, signalSchema } from "@/lib/call/limits";
import { findCallByToken } from "@/lib/call/store";
import { clientIp } from "@/lib/rate-limit";
import { readJsonBody } from "@/lib/request-body";

/**
 * The caller's messages to Mohamed's browser during a live call: its answer to his offer, its ICE
 * candidates, or a hang-up. Only for the call its token belongs to, while that call is going.
 */
export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store" };
const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: NO_STORE });

const schema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("answer"), sdp: signalSchema.sdp }),
  z.object({ type: z.literal("ice"), candidate: signalSchema.candidate }),
  z.object({ type: z.literal("hangup") }),
]);

export async function POST(request: Request) {
  if (liveSignalLimit(clientIp(request))) return json({ error: "rate_limited" }, 429);
  const call = await findCallByToken(request.headers.get("x-call-token")?.trim() ?? "");
  if (!call || call.kind !== "live") return json({ error: "not_found" }, 404);
  const read = await readJsonBody(request, 24 * 1024);
  if (!read.ok) return json({ error: "bad_request" }, read.status);
  const parsed = schema.safeParse(read.value);
  if (!parsed.success) return json({ error: "invalid" }, 400);
  return hub().fromCaller(call.id, parsed.data) ? json({ ok: true }) : json({ error: "not_in_call" }, 409);
}

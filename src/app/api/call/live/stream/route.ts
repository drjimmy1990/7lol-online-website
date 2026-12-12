import { NextResponse } from "next/server";
import { hub } from "@/lib/call/live";
import { liveSignalLimit } from "@/lib/call/limits";
import { findCallByToken } from "@/lib/call/store";
import { sseResponse } from "@/lib/call/sse";
import { clientIp } from "@/lib/rate-limit";

/**
 * The caller's side of a live call, as Server-Sent Events: answered, Mohamed's offer and ICE
 * candidates, busy, hangup. The browser reads it with fetch and sends its call token in
 * `x-call-token` (a header, so it never lands in an access log). A call that already ended while
 * the stream was away gets its last word and the stream closes.
 */
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  if (liveSignalLimit(clientIp(request))) return NextResponse.json({ error: "rate_limited" }, { status: 429 });
  const call = await findCallByToken(request.headers.get("x-call-token")?.trim() ?? "");
  if (!call || call.kind !== "live") return NextResponse.json({ error: "not_found" }, { status: 404 });

  const h = hub();
  return sseResponse(request, (send) => {
    const detach = h.attachCaller(call.id, send);
    if (detach) return detach;
    // ended while this stream was away: its last word, or else what the row says
    const words = h.takeLastWords(call.id);
    if (words) for (const [event, data] of words) send(event, data);
    else if (call.status === "unavailable") send("busy", { reason: "unavailable" });
    else send("hangup", { reason: call.status === "ringing" || call.status === "answered" ? "lost" : "ended" });
    return null;
  });
}

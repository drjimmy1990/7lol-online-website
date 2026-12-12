import { recordOutcome } from "@/lib/call/outcome";
import { findCallByToken, finishCall } from "@/lib/call/store";
import { clientIp, rateLimiter } from "@/lib/rate-limit";
import { readBodyText } from "@/lib/request-body";

/**
 * The caller closed the sheet or left the page. Sent with navigator.sendBeacon, so the body is
 * text/plain `{"token":"…"}` and nobody reads the answer. A call that was still open, with a
 * name and number but no recording, becomes a missed call that reaches Mohamed, once.
 */
export const dynamic = "force-dynamic";

const limited = rateLimiter({ windowMs: 10 * 60 * 1000, perIp: 20 });
const done = () => new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });

export async function POST(request: Request) {
  if (limited(clientIp(request))) return done();
  const read = await readBodyText(request, 2 * 1024);
  if (!read.ok) return done();

  let token = "";
  try {
    const body = JSON.parse(read.value) as { token?: unknown };
    token = typeof body.token === "string" ? body.token.trim() : "";
  } catch {
    return done();
  }

  const call = token ? await findCallByToken(token) : null;
  // phase 1 only has voice messages; an open one with no recording is a missed call
  if (call && call.kind === "voicemail" && call.status === "started") {
    const missed = await finishCall(call.id, ["started"], "missed");
    if (missed) await recordOutcome(missed, "missed");
  }
  return done();
}

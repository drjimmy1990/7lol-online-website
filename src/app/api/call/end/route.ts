import { hub } from "@/lib/call/live";
import { recordOutcome } from "@/lib/call/outcome";
import { findCallByToken, finishCall } from "@/lib/call/store";
import { collectSummaryLater } from "@/lib/call/summary";
import { clientIp, rateLimiter } from "@/lib/rate-limit";
import { readBodyText } from "@/lib/request-body";

/**
 * The caller closed the sheet or left the page. Sent with navigator.sendBeacon, so the body is
 * text/plain `{"token":"…"}` and nobody reads the answer. A voice-message call that was still
 * open, with a name and number but no recording, becomes a missed call that reaches Mohamed, once.
 * An assistant call ends as completed (its card already made the lead), and its summary is
 * fetched once ElevenLabs has it.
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
  // an open voice message with no recording is a missed call
  if (call && call.kind === "voicemail" && call.status === "started") {
    const missed = await finishCall(call.id, ["started"], "missed");
    if (missed) await recordOutcome(missed, "missed");
  }
  if (call && call.kind === "ai" && call.status === "started") {
    const ended = await finishCall(call.id, ["started"], "completed");
    if (ended) collectSummaryLater(ended.id);
  }
  if (call && call.kind === "live") {
    // ringing or in the call: the hub tells Mohamed's page and records the end
    if ((call.status === "ringing" || call.status === "answered") && !hub().callerLeft(call.id)) {
      // the hub lost it (a restart): end the row here
      const ended =
        call.status === "ringing"
          ? await finishCall(call.id, ["ringing"], "missed")
          : await finishCall(call.id, ["answered"], "completed");
      if (ended) await recordOutcome(ended, ended.status === "missed" ? "missed" : "live");
    }
    // he couldn't take it, and the caller left without a voice message
    if (call.status === "unavailable") {
      const missed = await finishCall(call.id, ["unavailable"], "missed");
      if (missed) await recordOutcome(missed, "missed");
    }
  }
  return done();
}

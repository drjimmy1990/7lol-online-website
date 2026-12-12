import { errorLabel } from "@/lib/error-label";
import { hub } from "./live";
import { recordOutcome } from "./outcome";
import { finishCall, staleLiveCalls, staleStartedCalls } from "./store";
import { collectPendingSummaries } from "./summary";

/**
 * A visitor who left a name and number always reaches Mohamed. The beacon usually ends an open
 * call, but a killed tab or a dropped upload never sends one; half an hour on, such a call ends
 * here as a missed call, with its lead and notification. Long enough for someone still sitting
 * on the review screen.
 */
export const STALE_MS = 30 * 60 * 1000;
// ElevenLabs ends an assistant call at 4 minutes; one still open after 10 lost its beacon
export const AI_STALE_MS = 10 * 60 * 1000;
// a live call ringing or answered that the hub doesn't hold any more: the process restarted
export const LIVE_LOST_MS = 2 * 60 * 1000;
const EVERY_MS = 5 * 60 * 1000;

export async function sweepStaleCalls(now = new Date()): Promise<number> {
  let ended = 0;
  // an assistant call's card already made its lead: it just ends, and its summary is fetched
  for (const call of await staleStartedCalls(new Date(now.getTime() - AI_STALE_MS), "ai")) {
    if (await finishCall(call.id, ["started"], "completed")) ended++;
  }
  await collectPendingSummaries(now.getTime());

  // live calls: the ones the hub lost end now; one waiting for a voice message waits like one
  const h = hub();
  for (const call of await staleLiveCalls(new Date(now.getTime() - LIVE_LOST_MS))) {
    if (h.current(call.id)) continue;
    if (call.status === "answered") {
      const done = await finishCall(call.id, ["answered"], "completed");
      if (done) await recordOutcome(done, "live");
      ended++;
    } else if (call.status === "ringing" || Date.parse(call.createdAt) < now.getTime() - STALE_MS) {
      const missed = await finishCall(call.id, [call.status], "missed");
      if (!missed) continue;
      await recordOutcome(missed, "missed");
      ended++;
    }
  }

  const open = await staleStartedCalls(new Date(now.getTime() - STALE_MS), "voicemail");
  for (const call of open) {
    // the conditional update decides: a call ended meanwhile by its beacon or upload is skipped
    const missed = await finishCall(call.id, ["started"], "missed");
    if (!missed) continue;
    await recordOutcome(missed, "missed");
    ended++;
  }
  return ended;
}

let lastSweep = 0;

/** At most once every 5 minutes, from the routes that run anyway. Never throws. */
export async function sweepNowAndThen(now = Date.now()): Promise<void> {
  if (now - lastSweep < EVERY_MS) return;
  lastSweep = now;
  try {
    await sweepStaleCalls(new Date(now));
  } catch (err) {
    console.error("[calls] the sweep failed:", errorLabel(err));
  }
}

import { errorLabel } from "@/lib/error-label";
import { recordOutcome } from "./outcome";
import { finishCall, staleStartedCalls } from "./store";

/**
 * A visitor who left a name and number always reaches Mohamed. The beacon usually ends an open
 * call, but a killed tab or a dropped upload never sends one; half an hour on, such a call ends
 * here as a missed call, with its lead and notification. Long enough for someone still sitting
 * on the review screen.
 */
export const STALE_MS = 30 * 60 * 1000;
const EVERY_MS = 5 * 60 * 1000;

export async function sweepStaleCalls(now = new Date()): Promise<number> {
  const open = await staleStartedCalls(new Date(now.getTime() - STALE_MS), "voicemail");
  let ended = 0;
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

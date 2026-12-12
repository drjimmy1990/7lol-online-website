import { errorLabel } from "@/lib/error-label";
import { recordOutcome } from "./outcome";
import { pushPublicKey } from "./push";
import { liveHub, type LiveEnd, type LiveHub } from "./live-hub";
import { finishCall, getCallSettings, listPushSubs } from "./store";

/**
 * The live hub with its database hook: how each live call ended goes on its row. Answered and
 * ended: completed, with its length and a lead. Declined, no answer, or answered with no audio
 * getting through: unavailable, waiting for a voice message on the same call. Left while ringing:
 * a missed call with its lead.
 */

async function recordEnd(callId: string, how: LiveEnd, t: { answeredAt: number | null; endedAt: number }) {
  try {
    if (how === "answered-ended") {
      const seconds = t.answeredAt ? Math.max(0, Math.round((t.endedAt - t.answeredAt) / 1000)) : null;
      const done = await finishCall(callId, ["answered", "ringing"], "completed", { durationSeconds: seconds });
      if (done) await recordOutcome(done, "live");
    } else if (how === "caller-left") {
      const missed = await finishCall(callId, ["ringing"], "missed");
      if (missed) await recordOutcome(missed, "missed");
    } else if (how === "failed") {
      await finishCall(callId, ["answered", "ringing"], "unavailable");
    } else {
      await finishCall(callId, ["ringing"], "unavailable");
    }
  } catch (err) {
    console.error("[calls] could not record how a live call ended:", errorLabel(err));
  }
}

export function hub(): LiveHub {
  const h = liveHub();
  h.setOnEnd((id, how, t) => void recordEnd(id, how, t));
  return h;
}

/**
 * Option 2 can ring right now: Mohamed's switch is on, no live call is in progress, and a device
 * can ring (an admin page is open, or a device gets notifications).
 */
export async function ownerAvailable(): Promise<boolean> {
  const s = await getCallSettings();
  if (!s.ownerAvailable) return false;
  const h = hub();
  if (h.busy()) return false;
  if (h.adminOnline()) return true;
  if (!pushPublicKey()) return false;
  return (await listPushSubs()).length > 0;
}

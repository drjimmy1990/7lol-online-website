/**
 * How many call notifications reach Mohamed's phone: missed calls at most 10 an hour, and every
 * call notification together (incoming calls too) at most 20 an hour. Past that the lead and the n8n event still
 * happen; only the phone stays quiet.
 */
type Outcome = "voicemail" | "missed" | "ai" | "summary" | "ring";

const HOUR = 60 * 60 * 1000;

export function pushBudget({ perHour = 20, missedPerHour = 10 } = {}) {
  let sent: { at: number; outcome: Outcome }[] = [];
  return function allow(outcome: Outcome, now = Date.now()): boolean {
    sent = sent.filter((s) => now - s.at < HOUR);
    if (sent.length >= perHour) return false;
    if (outcome === "missed" && sent.filter((s) => s.outcome === "missed").length >= missedPerHour) return false;
    sent.push({ at: now, outcome });
    return true;
  };
}

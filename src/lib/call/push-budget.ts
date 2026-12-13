/**
 * How many call notifications reach Mohamed's phone: missed calls at most 10 an hour, and every
 * call notification together (incoming calls too) at most 20 an hour. Past that the lead and the n8n event still
 * happen; only the phone stays quiet. `peek` asks whether one more would fit, without counting it.
 */
type Outcome = "voicemail" | "missed" | "ai" | "summary" | "ring";

const HOUR = 60 * 60 * 1000;

export function pushBudget({ perHour = 20, missedPerHour = 10 } = {}) {
  let sent: { at: number; outcome: Outcome }[] = [];
  const fits = (outcome: Outcome, now: number) => {
    sent = sent.filter((s) => now - s.at < HOUR);
    if (sent.length >= perHour) return false;
    return !(outcome === "missed" && sent.filter((s) => s.outcome === "missed").length >= missedPerHour);
  };
  function allow(outcome: Outcome, now = Date.now()): boolean {
    if (!fits(outcome, now)) return false;
    sent.push({ at: now, outcome });
    return true;
  }
  allow.peek = (outcome: Outcome, now = Date.now()): boolean => fits(outcome, now);
  return allow;
}

export type PushBudget = ReturnType<typeof pushBudget>;

/** The one budget of this process: kept on globalThis, because route bundles don't share module state. */
export function sharedPushBudget(): PushBudget {
  const g = globalThis as typeof globalThis & { __lolPushBudget?: PushBudget };
  g.__lolPushBudget ??= pushBudget();
  return g.__lolPushBudget;
}

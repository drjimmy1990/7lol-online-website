/**
 * What the call sheet does when an assistant call ends (the SDK's onDisconnect):
 * - closed: the sheet is gone, nothing to show
 * - keep-card: the card was open (the agent asks for it near the end), so it stays to be finished
 * - away: it never got through, or dropped before anything was left: «المساعد واقف»
 * - done: an ordinary end, the 4-minute cap included: thanks
 */
export type AiEnd = "closed" | "keep-card" | "away" | "done";

export function aiEnd(
  s: { closed: boolean; connected: boolean; cardOpen: boolean; filled: boolean },
  details: { reason: string; context?: { type?: string } },
): AiEnd {
  if (s.closed) return "closed";
  if (!s.connected) return "away";
  if (s.cardOpen) return "keep-card";
  const capped = details.reason === "error" && details.context?.type === "max_duration_exceeded";
  if (details.reason === "error" && !capped && !s.filled) return "away";
  return "done";
}

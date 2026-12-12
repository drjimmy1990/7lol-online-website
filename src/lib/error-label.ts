/**
 * What a log line may say about an error: its kind and the code underneath, never its message. A
 * failed query's message carries its parameters, which for a call are the visitor's name, number
 * and email.
 */
export function errorLabel(err: unknown): string {
  if (!(err instanceof Error)) return typeof err;
  const kind = err.name !== "Error" ? err.name : err.constructor?.name || "Error";
  const codeOf = (e: unknown) =>
    e && typeof e === "object" && "code" in e && (typeof e.code === "string" || typeof e.code === "number") ? String(e.code) : "";
  const code = codeOf(err) || codeOf(err.cause);
  return code ? `${kind} (${code})` : kind;
}

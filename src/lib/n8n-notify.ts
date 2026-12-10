import crypto from "crypto";

/**
 * POST a JSON event to an n8n webhook. When N8N_WEBHOOK_SECRET is set, the raw body is signed
 * with HMAC-SHA256 in `x-7lol-signature` (`sha256=<hex>`); the workflow checks it against the
 * raw request body. Failures are logged and never thrown: the visitor's request already succeeded.
 */
export async function notifyN8n(url: string | undefined, payload: unknown): Promise<void> {
  const target = url?.trim();
  if (!target) return;

  const body = JSON.stringify(payload);
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  const secret = process.env.N8N_WEBHOOK_SECRET?.trim();
  if (secret) {
    headers["x-7lol-signature"] = `sha256=${crypto.createHmac("sha256", secret).update(body).digest("hex")}`;
  }

  try {
    await fetch(target, { method: "POST", headers, body, signal: AbortSignal.timeout(5000) });
  } catch (err) {
    console.warn("[n8n] webhook notification failed:", err);
  }
}

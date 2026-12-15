import crypto from "crypto";
import { deleteDeviceByFcmToken, listDevices } from "./devices";

/**
 * Rings Mohamed's paired phones over Firebase Cloud Messaging (HTTP v1), free on the Spark plan.
 * The service account signs its own RS256 JWT with node:crypto, so there is no extra package.
 * The data never carries a name or a number: only `t`, `call` and, for a ring, `until`. The phone
 * gets the caller's details over the calls stream. Never throws; logs a status, never a key.
 */

export interface FcmDeps {
  fetch?: typeof fetch;
  now?: () => number;
}

type Result = { sent: number; removed: number };

const SCOPE = "https://www.googleapis.com/auth/firebase.messaging";
const TIMEOUT_MS = 5000;
const NONE: Result = { sent: 0, removed: 0 };

function config() {
  const projectId = process.env.FCM_PROJECT_ID?.trim();
  const clientEmail = process.env.FCM_CLIENT_EMAIL?.trim();
  const privateKey = process.env.FCM_PRIVATE_KEY?.replace(/\\n/g, "\n").trim();
  if (!projectId || !clientEmail || !privateKey) return null;
  return {
    projectId,
    clientEmail,
    privateKey,
    apiBase: (process.env.FCM_API_BASE?.trim() || "https://fcm.googleapis.com").replace(/\/+$/, ""),
    oauthUrl: process.env.FCM_OAUTH_URL?.trim() || "https://oauth2.googleapis.com/token",
  };
}
type Config = NonNullable<ReturnType<typeof config>>;

export function fcmConfigured(): boolean {
  return config() !== null;
}

/** FCM is set up and at least one phone is paired. False on any error. */
export async function phonesReady(): Promise<boolean> {
  if (!fcmConfigured()) return false;
  try {
    return (await listDevices()).length > 0;
  } catch {
    return false;
  }
}

/* ───────────── the access token ───────────── */

const g = globalThis as typeof globalThis & { __lolFcmToken?: { key: string; token: string; until: number } | null };

const b64 = (v: unknown) => Buffer.from(JSON.stringify(v)).toString("base64url");

async function accessToken(c: Config, f: typeof fetch, now: number): Promise<string | null> {
  const key = `${c.clientEmail}|${c.oauthUrl}`;
  const cached = g.__lolFcmToken;
  if (cached && cached.key === key && now < cached.until) return cached.token;

  const iat = Math.floor(now / 1000);
  const unsigned = `${b64({ alg: "RS256", typ: "JWT" })}.${b64({ iss: c.clientEmail, scope: SCOPE, aud: c.oauthUrl, iat, exp: iat + 3600 })}`;
  let signature: string;
  try {
    signature = crypto.createSign("RSA-SHA256").update(unsigned).sign(c.privateKey).toString("base64url");
  } catch {
    console.error("[fcm] the private key can't sign (check FCM_PRIVATE_KEY)");
    return null;
  }
  const res = await f(c.oauthUrl, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: `${unsigned}.${signature}` }).toString(),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!res.ok) {
    console.error(`[fcm] token request failed (${res.status})`);
    return null;
  }
  const body = (await res.json()) as { access_token?: string; expires_in?: number };
  if (!body.access_token) return null;
  g.__lolFcmToken = { key, token: body.access_token, until: now + (Number(body.expires_in) || 3600) * 1000 - 60_000 };
  return body.access_token;
}

/* ───────────── sending ───────────── */

function isUnregistered(status: number, body: unknown): boolean {
  if (status === 404) return true;
  const details = (body as { error?: { details?: { errorCode?: string }[] } })?.error?.details;
  return Array.isArray(details) && details.some((d) => d?.errorCode === "UNREGISTERED");
}

/**
 * `HIGH` only for a ring, which always shows a call: FCM deprioritizes an app whose HIGH messages
 * show nothing, and then the rings stop waking the phone.
 */
async function sendAll(data: Record<string, string>, ttlSeconds: number, priority: "HIGH" | "NORMAL", deps: FcmDeps = {}): Promise<Result> {
  const c = config();
  if (!c) return NONE;
  const f = deps.fetch ?? fetch;
  const now = (deps.now ?? Date.now)();
  try {
    const phones = await listDevices();
    if (phones.length === 0) return NONE;
    const token = await accessToken(c, f, now);
    if (!token) return NONE;
    const url = `${c.apiBase}/v1/projects/${encodeURIComponent(c.projectId)}/messages:send`;
    const outcomes = await Promise.all(
      phones.map(async (phone): Promise<"sent" | "removed" | "failed"> => {
        try {
          const res = await f(url, {
            method: "POST",
            headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
            body: JSON.stringify({ message: { token: phone.fcmToken, data, android: { priority, ttl: `${ttlSeconds}s` } } }),
            signal: AbortSignal.timeout(TIMEOUT_MS),
          });
          if (res.ok) return "sent";
          if (res.status === 401) g.__lolFcmToken = null;
          const body = await res.json().catch(() => null);
          if (isUnregistered(res.status, body)) {
            await deleteDeviceByFcmToken(phone.fcmToken);
            return "removed";
          }
          console.error(`[fcm] send failed (${res.status})`);
          return "failed";
        } catch {
          console.error("[fcm] send failed (network)");
          return "failed";
        }
      }),
    );
    return { sent: outcomes.filter((o) => o === "sent").length, removed: outcomes.filter((o) => o === "removed").length };
  } catch {
    console.error("[fcm] ring failed (network)");
    return NONE;
  }
}

/** Wakes every paired phone to ring until `untilMs`; FCM drops it once the ring would be over. */
export function ringPhones(callId: string, untilMs: number, deps?: FcmDeps): Promise<Result> {
  const now = (deps?.now ?? Date.now)();
  const ttl = Math.max(1, Math.ceil((untilMs - now) / 1000));
  return sendAll({ t: "ring", call: callId, until: String(untilMs) }, ttl, "HIGH", deps);
}

/**
 * Tells every paired phone the ring is over (answered, declined, timed out or the caller left).
 * NORMAL: a ringing phone has its stream open, which carries the cancel at once.
 */
export function cancelPhones(callId: string, deps?: FcmDeps): Promise<Result> {
  return sendAll({ t: "cancel", call: callId }, 60, "NORMAL", deps);
}

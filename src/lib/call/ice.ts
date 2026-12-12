import crypto from "node:crypto";

/**
 * The ICE servers the two browsers of a live call use to find each other. First Cloudflare's
 * TURN (CF_TURN_KEY_ID + CF_TURN_API_TOKEN): STUN and TURN on UDP, TCP and TLS, made for this call
 * and valid 40 minutes (the 30-minute call and a margin). If that isn't set or fails, our own TURN
 * (TURN_URLS + TURN_SECRET, the shared-secret scheme). Otherwise a public STUN server only: two
 * browsers behind ordinary routers still find each other, but a phone on mobile data often won't
 * (the admin's switch says so). The keys never leave the server; only these short-lived
 * credentials do, and only to a caller he has answered. Never throws.
 */

const TTL_SECONDS = 40 * 60;
const STUN_ONLY: IceServer[] = [{ urls: "stun:stun.cloudflare.com:3478" }];
const TIMEOUT_MS = 5000;
const KEY_ID_RE = /^[A-Za-z0-9_-]{1,100}$/;

export interface IceServer {
  urls: string | string[];
  username?: string;
  credential?: string;
}

const base = () => (process.env.CF_TURN_API_BASE?.trim() || "https://rtc.live.cloudflare.com").replace(/\/$/, "");
// browsers time out on port 53; Cloudflare lists it for other clients
const usable = (url: string) => !/:53(\?|$)/.test(url);

async function cloudflare(): Promise<IceServer[] | null> {
  const keyId = process.env.CF_TURN_KEY_ID?.trim();
  const token = process.env.CF_TURN_API_TOKEN?.trim();
  if (!keyId || !token || !KEY_ID_RE.test(keyId)) return null;
  try {
    const res = await fetch(`${base()}/v1/turn/keys/${keyId}/credentials/generate-ice-servers`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ ttl: TTL_SECONDS }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
      cache: "no-store",
    });
    if (!res.ok) {
      console.warn(`[calls] Cloudflare TURN refused (${res.status})`);
      return null;
    }
    const json = (await res.json()) as { iceServers?: unknown };
    const list = Array.isArray(json.iceServers) ? json.iceServers : json.iceServers ? [json.iceServers] : [];
    const out: IceServer[] = [];
    for (const s of list as Record<string, unknown>[]) {
      const urls = (Array.isArray(s?.urls) ? s.urls : [s?.urls]).filter((u): u is string => typeof u === "string" && usable(u));
      if (!urls.length) continue;
      out.push({
        urls,
        ...(typeof s.username === "string" ? { username: s.username } : {}),
        ...(typeof s.credential === "string" ? { credential: s.credential } : {}),
      });
    }
    return out.length ? out : null;
  } catch {
    console.warn("[calls] Cloudflare TURN didn't answer");
    return null;
  }
}

function ownTurn(callId: string): IceServer[] | null {
  const urls = (process.env.TURN_URLS || "")
    .split(",")
    .map((u) => u.trim())
    .filter((u) => /^turns?:/.test(u));
  const secret = process.env.TURN_SECRET?.trim();
  if (!urls.length || !secret) return null;
  const username = `${Math.floor(Date.now() / 1000) + TTL_SECONDS}:${callId}`;
  const credential = crypto.createHmac("sha1", secret).update(username).digest("base64");
  return [{ urls, username, credential }];
}

export async function iceServers(callId: string): Promise<IceServer[]> {
  return (await cloudflare()) ?? ownTurn(callId) ?? STUN_ONLY;
}

/** A relay (TURN) is set up, Cloudflare's or our own: whether it answers isn't checked here. */
export function relayConfigured(): boolean {
  const cf = !!process.env.CF_TURN_KEY_ID?.trim() && !!process.env.CF_TURN_API_TOKEN?.trim();
  const own = !!process.env.TURN_SECRET?.trim() && /(^|,)\s*turns?:/.test(process.env.TURN_URLS || "");
  return cf || own;
}

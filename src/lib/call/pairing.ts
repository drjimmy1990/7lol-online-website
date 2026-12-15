import crypto from "crypto";

/**
 * The one-time code that pairs a phone: 8 characters with no look-alikes (no 0/O, 1/I/L), shown as
 * XXXX-XXXX, valid 10 minutes, single use. One code at a time; the 5th wrong try burns it. Kept in
 * memory on globalThis, because route bundles don't share module state.
 */

const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const TTL_MS = 10 * 60 * 1000;
const MAX_WRONG = 5;

interface Pending {
  hash: Buffer;
  expiresAt: number;
  wrong: number;
}

const g = globalThis as typeof globalThis & { __lolPairing?: { pending: Pending | null } };
const state = (g.__lolPairing ??= { pending: null });

const hash = (s: string) => crypto.createHash("sha256").update(s).digest();
const normalize = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]/g, "");

export function createPairing(now = Date.now()): { code: string; expiresAt: number } {
  let raw = "";
  for (let i = 0; i < 8; i++) raw += ALPHABET[crypto.randomInt(ALPHABET.length)];
  const expiresAt = now + TTL_MS;
  state.pending = { hash: hash(raw), expiresAt, wrong: 0 };
  return { code: `${raw.slice(0, 4)}-${raw.slice(4)}`, expiresAt };
}

/** True once, for the open code typed in any case, with or without the hyphen. */
export function takePairing(input: string, now = Date.now()): boolean {
  const p = state.pending;
  if (!p) return false;
  if (now > p.expiresAt) {
    state.pending = null;
    return false;
  }
  const ok = crypto.timingSafeEqual(hash(normalize(String(input))), p.hash);
  if (ok) {
    state.pending = null;
    return true;
  }
  p.wrong += 1;
  if (p.wrong >= MAX_WRONG) state.pending = null;
  return false;
}

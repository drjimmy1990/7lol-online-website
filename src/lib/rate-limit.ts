// In-memory rate limits for the public forms. One process serves the site, so memory is enough;
// a restart forgets the counts, which is fine for limits measured in minutes.

/** The client address. Nginx overwrites X-Real-IP with the connecting address; X-Forwarded-For's
 *  rightmost entry is the one our proxy added. The leftmost entries are whatever the client sent. */
export function clientIp(request: Request): string {
  const real = request.headers.get("x-real-ip")?.trim();
  if (real) return real;
  const chain = request.headers.get("x-forwarded-for")?.split(",").map((s) => s.trim()).filter(Boolean);
  return chain?.length ? chain[chain.length - 1] : "local";
}

/**
 * A limiter with its own counts: at most `perIp` calls from one address, and `overall` from
 * everyone, per `windowMs`. Returns true when the call is over the limit (and doesn't count it).
 */
export function rateLimiter({ windowMs, perIp, overall }: { windowMs: number; perIp: number; overall?: number }) {
  const hits = new Map<string, number[]>();
  let all: number[] = [];
  return function limited(ip: string, now = Date.now()): boolean {
    // without an overall cap there's nothing to count across visitors
    if (overall !== undefined) all = all.filter((t) => now - t < windowMs);
    const mine = (hits.get(ip) ?? []).filter((t) => now - t < windowMs);
    if (mine.length >= perIp || (overall !== undefined && all.length >= overall)) {
      hits.set(ip, mine);
      return true;
    }
    mine.push(now);
    if (overall !== undefined) all.push(now);
    hits.set(ip, mine);
    if (hits.size > 5000) {
      for (const [k, v] of hits) if (!v.some((t) => now - t < windowMs)) hits.delete(k);
    }
    return false;
  };
}

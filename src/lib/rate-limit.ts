// In-memory rate limits for the public forms. One process serves the site, so memory is enough;
// a restart forgets the counts, which is fine for limits measured in minutes.
import { BlockList, isIP } from "node:net";

// Cloudflare's published ranges (cloudflare.com/ips, December 2026). Behind Cloudflare every
// request reaches nginx from one of these, and the visitor's own address is in CF-Connecting-IP.
const CLOUDFLARE = new BlockList();
for (const range of [
  "173.245.48.0/20", "103.21.244.0/22", "103.22.200.0/22", "103.31.4.0/22", "141.101.64.0/18",
  "108.162.192.0/18", "190.93.240.0/20", "188.114.96.0/20", "197.234.240.0/22", "198.41.128.0/17",
  "162.158.0.0/15", "104.16.0.0/13", "104.24.0.0/14", "172.64.0.0/13", "131.0.72.0/22",
  "2400:cb00::/32", "2606:4700::/32", "2803:f800::/32", "2405:b500::/32", "2405:8100::/32",
  "2a06:98c0::/29", "2c0f:f248::/32",
]) {
  const [net, bits] = range.split("/");
  CLOUDFLARE.addSubnet(net, Number(bits), net.includes(":") ? "ipv6" : "ipv4");
}

function fromCloudflare(address: string): boolean {
  const kind = isIP(address);
  return kind !== 0 && CLOUDFLARE.check(address, kind === 6 ? "ipv6" : "ipv4");
}

/**
 * The visitor's address. Nginx overwrites X-Real-IP with the connecting address; X-Forwarded-For's
 * rightmost entry is the one our proxy added (the leftmost ones are whatever the client sent).
 * When that address is Cloudflare's, the visitor is in CF-Connecting-IP. The header counts only
 * then: anyone reaching the server directly could write it themselves.
 */
export function clientIp(request: Request): string {
  const chain = request.headers.get("x-forwarded-for")?.split(",").map((s) => s.trim()).filter(Boolean);
  const peer = request.headers.get("x-real-ip")?.trim() || chain?.[chain.length - 1];
  if (!peer) return "local";
  const visitor = request.headers.get("cf-connecting-ip")?.trim();
  if (visitor && isIP(visitor) && fromCloudflare(peer)) return visitor;
  return peer;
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

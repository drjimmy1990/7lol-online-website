// npx tsx scripts/test-rate-limit.ts
import assert from "node:assert/strict";
import { clientIp, rateLimiter } from "../src/lib/rate-limit";

const MIN = 60_000;
const a = rateLimiter({ windowMs: 10 * MIN, perIp: 5, overall: 60 });
const b = rateLimiter({ windowMs: 10 * MIN, perIp: 5, overall: 60 });
const t0 = 1_000_000;

for (let i = 0; i < 5; i++) assert.equal(a("1.1.1.1", t0 + i), false, `call ${i + 1} passes`);
assert.equal(a("1.1.1.1", t0 + 5), true, "the 6th call from one address is limited");
assert.equal(a("2.2.2.2", t0 + 6), false, "another address still passes");
assert.equal(b("1.1.1.1", t0 + 7), false, "a second limiter keeps its own count");
assert.equal(a("1.1.1.1", t0 + 10 * MIN + 5), false, "the window moves on");

const flood = rateLimiter({ windowMs: MIN, perIp: 100, overall: 3 });
for (let i = 0; i < 3; i++) assert.equal(flood(`10.0.0.${i}`, t0), false);
assert.equal(flood("10.0.0.9", t0), true, "the overall cap stops a flood from many addresses");

// «كلّمنا» start: 10 per address and 60 from everyone, so switching addresses can't flood Mohamed
const callStart = rateLimiter({ windowMs: 10 * MIN, perIp: 10, overall: 60 });
for (let i = 0; i < 60; i++) assert.equal(callStart(`20.0.${i >> 8}.${i & 255}`, t0 + i), false);
assert.equal(callStart("20.1.0.0", t0 + 61), true, "the 61st start from a 61st address is limited");

const req = (h: Record<string, string>) => new Request("http://x/", { headers: h });
assert.equal(clientIp(req({ "x-real-ip": "9.9.9.9", "x-forwarded-for": "1.1.1.1, 8.8.8.8" })), "9.9.9.9");
assert.equal(clientIp(req({ "x-forwarded-for": "1.1.1.1, 8.8.8.8" })), "8.8.8.8", "the proxy's entry, not the client's");
assert.equal(clientIp(req({})), "local");

// behind Cloudflare
const visitor = "41.33.10.20";
assert.equal(clientIp(req({ "x-real-ip": "172.70.1.2", "cf-connecting-ip": visitor })), visitor, "Cloudflare IPv4 edge → the visitor");
assert.equal(clientIp(req({ "x-real-ip": "2a06:98c1::5", "cf-connecting-ip": visitor })), visitor, "Cloudflare IPv6 edge → the visitor");
assert.equal(clientIp(req({ "x-forwarded-for": "6.6.6.6, 104.16.5.5", "cf-connecting-ip": visitor })), visitor, "edge found through X-Forwarded-For too");
assert.equal(clientIp(req({ "x-real-ip": "9.9.9.9", "cf-connecting-ip": "1.2.3.4" })), "9.9.9.9", "a forged header from outside Cloudflare is ignored");
assert.equal(clientIp(req({ "x-real-ip": "172.70.1.2", "cf-connecting-ip": "not-an-ip" })), "172.70.1.2", "a broken header is ignored");
assert.equal(clientIp(req({ "x-real-ip": "172.70.1.2" })), "172.70.1.2", "an edge without the header stays itself");
assert.equal(clientIp(req({ "x-real-ip": "172.80.0.1", "cf-connecting-ip": visitor })), "172.80.0.1", "just outside 172.64.0.0/13");

console.log("rate-limit: all passed");

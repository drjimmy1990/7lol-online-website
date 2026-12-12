// npx tsx scripts/test-call-ice.ts
// ICE servers for a live call: Cloudflare's TURN from a fake on this machine, our own TURN's
// HMAC credentials as the fallback, and a public STUN server when neither is set (no relay: the
// admin's switch warns). Credentials last the 30-minute call and a margin. Nothing leaves this machine.
import assert from "node:assert/strict";
import crypto from "node:crypto";
import http from "node:http";
import type { AddressInfo } from "node:net";

for (const k of ["CF_TURN_KEY_ID", "CF_TURN_API_TOKEN", "TURN_URLS", "TURN_SECRET"]) delete process.env[k];

let seen: { url: string; auth: string; body: string }[] = [];
let mode: "ok" | "fail" = "ok";
const fake = http.createServer((req, res) => {
  let body = "";
  req.on("data", (c) => (body += c));
  req.on("end", () => {
    seen.push({ url: req.url || "", auth: String(req.headers.authorization || ""), body });
    if (mode === "fail") {
      res.writeHead(500);
      return res.end();
    }
    res.writeHead(201, { "Content-Type": "application/json" });
    res.end(
      JSON.stringify({
        iceServers: [
          { urls: ["stun:stun.example.test:3478", "stun:stun.example.test:53"] },
          {
            urls: ["turn:turn.example.test:3478?transport=udp", "turn:turn.example.test:53?transport=udp", "turns:turn.example.test:443?transport=tcp"],
            username: "u",
            credential: "c",
          },
        ],
      }),
    );
  });
});

async function main() {
  await new Promise<void>((r) => fake.listen(0, "127.0.0.1", r));
  const { iceServers, relayConfigured } = await import("../src/lib/call/ice");

  // 1. nothing set: STUN only, so two browsers behind ordinary routers can still find each other
  assert.deepEqual(await iceServers("call-1"), [{ urls: "stun:stun.cloudflare.com:3478" }]);
  assert.equal(relayConfigured(), false, "and the admin is told there's no relay");

  // 2. Cloudflare: one request per call, the token only in the header, port 53 dropped
  process.env.CF_TURN_API_BASE = `http://127.0.0.1:${(fake.address() as AddressInfo).port}`;
  process.env.CF_TURN_KEY_ID = "key_abc";
  process.env.CF_TURN_API_TOKEN = "secret-token";
  const cf = await iceServers("call-2");
  assert.equal(seen.length, 1);
  assert.equal(seen[0].url, "/v1/turn/keys/key_abc/credentials/generate-ice-servers");
  assert.equal(seen[0].auth, "Bearer secret-token");
  assert.deepEqual(JSON.parse(seen[0].body), { ttl: 2400 }, "40 minutes: the 30-minute call and a margin");
  assert.equal(relayConfigured(), true);
  const urls = cf.flatMap((s) => (Array.isArray(s.urls) ? s.urls : [s.urls]));
  assert.ok(urls.length === 3 && urls.every((u) => !/:53(\?|$)/.test(u)), `port 53 dropped: ${urls}`);
  assert.ok(!JSON.stringify(cf).includes("secret-token"), "the token stays on the server");

  // 3. a bad key id never reaches the URL
  process.env.CF_TURN_KEY_ID = "../x";
  seen = [];
  assert.deepEqual(await iceServers("call-3"), [{ urls: "stun:stun.cloudflare.com:3478" }]);
  assert.equal(seen.length, 0);

  // 4. Cloudflare fails, our own TURN is set: its HMAC credentials
  process.env.CF_TURN_KEY_ID = "key_abc";
  mode = "fail";
  process.env.TURN_URLS = "turn:relay.example.test:3478?transport=udp, turn:relay.example.test:3478?transport=tcp";
  process.env.TURN_SECRET = "shared";
  const before = Math.floor(Date.now() / 1000);
  const own = await iceServers("call-4");
  assert.equal(own.length, 1);
  assert.deepEqual(own[0].urls, ["turn:relay.example.test:3478?transport=udp", "turn:relay.example.test:3478?transport=tcp"]);
  const [expiry, callId] = String(own[0].username).split(":");
  assert.equal(callId, "call-4");
  assert.ok(Number(expiry) >= before + 2400 - 5 && Number(expiry) <= before + 2400 + 5, "valid 40 minutes");
  const want = crypto.createHmac("sha1", "shared").update(String(own[0].username)).digest("base64");
  assert.equal(own[0].credential, want, "base64(HMAC-SHA1(secret, username))");

  // 5. only our own TURN
  delete process.env.CF_TURN_KEY_ID;
  delete process.env.CF_TURN_API_TOKEN;
  assert.equal((await iceServers("call-5")).length, 1);
  assert.equal(relayConfigured(), true, "our own relay counts");

  console.log("call ice: all checks passed");
  fake.close();
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

// npx tsx scripts/test-call-fcm.ts   (the JSON store, in a temporary folder; a fake fetch, no network)
import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

process.chdir(fs.mkdtempSync(path.join(os.tmpdir(), "call-fcm-")));

const env = process.env as Record<string, string | undefined>;
const OAUTH = "http://fcm.test/token";
const API = "http://fcm.test";
const NOW = 1_700_000_000_000;

interface Seen {
  url: string;
  body: string;
  headers: Record<string, string>;
}

/** A fetch that answers like Google: a token for the OAuth URL, and `send` for each message. */
function fakeFetch(seen: Seen[], send: (body: { message: { token: string } }) => Response = () => Response.json({})): typeof fetch {
  return (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    const headers = Object.fromEntries(new Headers(init?.headers).entries());
    const body = String(init?.body ?? "");
    seen.push({ url, body, headers });
    if (url === OAUTH) return Response.json({ access_token: "at-1", expires_in: 3600, token_type: "Bearer" });
    return send(JSON.parse(body));
  }) as typeof fetch;
}

const b64json = (part: string) => JSON.parse(Buffer.from(part, "base64url").toString("utf8"));

async function main() {
  const devices = await import("../src/lib/call/devices");
  const fcm = await import("../src/lib/call/fcm");
  const deps = (f: typeof fetch) => ({ fetch: f, now: () => NOW });

  // no FCM_* env: nothing configured, nothing sent, fetch never called
  for (const k of ["FCM_PROJECT_ID", "FCM_CLIENT_EMAIL", "FCM_PRIVATE_KEY"]) delete env[k];
  env.FCM_API_BASE = API;
  env.FCM_OAUTH_URL = OAUTH;
  const none: Seen[] = [];
  assert.equal(fcm.fcmConfigured(), false);
  assert.deepEqual(await fcm.ringPhones(crypto.randomUUID(), NOW + 30_000, deps(fakeFetch(none))), { sent: 0, removed: 0 });
  assert.equal(none.length, 0, "fetch is never called without the env");
  assert.equal(await fcm.phonesReady(), false, "not ready without the env");

  // the env, as a .env file has it: the PEM's newlines written as a literal \n
  const { privateKey, publicKey } = crypto.generateKeyPairSync("rsa", { modulusLength: 2048 });
  const pem = privateKey.export({ type: "pkcs8", format: "pem" }).toString();
  env.FCM_PROJECT_ID = "hlol-test";
  env.FCM_CLIENT_EMAIL = "fcm@hlol-test.iam.gserviceaccount.com";
  env.FCM_PRIVATE_KEY = pem.replace(/\n/g, "\\n");
  assert.equal(fcm.fcmConfigured(), true);
  assert.equal(await fcm.phonesReady(), false, "configured but no phone paired");

  await devices.createDevice({ name: "Phone A", fcmToken: "a".repeat(40) });
  await devices.createDevice({ name: "Phone B", fcmToken: "b".repeat(40) });
  assert.equal(await fcm.phonesReady(), true);

  // a ring: one OAuth request, then one send per phone
  const callId = crypto.randomUUID();
  const seen: Seen[] = [];
  assert.deepEqual(await fcm.ringPhones(callId, NOW + 30_000, deps(fakeFetch(seen))), { sent: 2, removed: 0 });
  const oauth = seen.filter((s) => s.url === OAUTH);
  assert.equal(oauth.length, 1, "one OAuth request");
  const form = new URLSearchParams(oauth[0].body);
  assert.equal(form.get("grant_type"), "urn:ietf:params:oauth:grant-type:jwt-bearer");
  const [h, c, sig] = form.get("assertion")!.split(".");
  assert.deepEqual(b64json(h), { alg: "RS256", typ: "JWT" });
  assert.ok(crypto.verify("RSA-SHA256", Buffer.from(`${h}.${c}`), publicKey, Buffer.from(sig, "base64url")), "the JWT is signed with the service key");
  const claims = b64json(c);
  assert.equal(claims.iss, env.FCM_CLIENT_EMAIL);
  assert.equal(claims.scope, "https://www.googleapis.com/auth/firebase.messaging");
  assert.equal(claims.aud, OAUTH);
  assert.equal(claims.exp - claims.iat, 3600);

  const sends = seen.filter((s) => s.url !== OAUTH);
  assert.equal(sends.length, 2);
  for (const s of sends) {
    assert.equal(s.url, `${API}/v1/projects/hlol-test/messages:send`);
    assert.equal(s.headers.authorization, "Bearer at-1");
    const body = JSON.parse(s.body);
    assert.deepEqual(Object.keys(body), ["message"], "nothing outside message");
    assert.deepEqual(Object.keys(body.message).sort(), ["android", "data", "token"], "only token, data and android");
    assert.deepEqual(Object.keys(body.message.data).sort(), ["call", "t", "until"], "ring data: t, call, until only");
    assert.deepEqual(body.message.data, { t: "ring", call: callId, until: String(NOW + 30_000) });
    assert.deepEqual(body.message.android, { priority: "HIGH", ttl: "30s" });
  }
  assert.deepEqual(sends.map((s) => JSON.parse(s.body).message.token).sort(), ["a".repeat(40), "b".repeat(40)]);

  // a ring with under a second left still gets a TTL of 1s
  const short: Seen[] = [];
  await fcm.ringPhones(callId, NOW + 200, deps(fakeFetch(short)));
  assert.ok(short.filter((s) => s.url !== OAUTH).every((s) => JSON.parse(s.body).message.android.ttl === "1s"));

  // a cancel: t and call only, 60s, NORMAL (it never shows anything, and HIGH messages that show
  // nothing get a phone's rings deprioritized); the OAuth token is reused
  const cancel: Seen[] = [];
  assert.deepEqual(await fcm.cancelPhones(callId, deps(fakeFetch(cancel))), { sent: 2, removed: 0 });
  assert.equal(cancel.filter((s) => s.url === OAUTH).length, 0, "the cached access token is reused");
  for (const s of cancel) {
    const body = JSON.parse(s.body);
    assert.deepEqual(body.message.data, { t: "cancel", call: callId });
    assert.deepEqual(body.message.android, { priority: "NORMAL", ttl: "60s" });
  }

  // Google says a phone is gone: it is removed
  const gone: Seen[] = [];
  const unregistered = (body: { message: { token: string } }) =>
    body.message.token === "b".repeat(40)
      ? Response.json({ error: { code: 404, status: "NOT_FOUND", details: [{ "@type": "type.googleapis.com/google.firebase.fcm.v1.FcmError", errorCode: "UNREGISTERED" }] } }, { status: 404 })
      : Response.json({});
  assert.deepEqual(await fcm.ringPhones(callId, NOW + 30_000, deps(fakeFetch(gone, unregistered))), { sent: 1, removed: 1 });
  assert.deepEqual((await devices.listDevices()).map((d) => d.name), ["Phone A"], "the gone phone is removed");

  // another failure keeps the phone
  const busy = await fcm.ringPhones(callId, NOW + 30_000, deps(fakeFetch([], () => Response.json({ error: { code: 500 } }, { status: 500 }))));
  assert.deepEqual(busy, { sent: 0, removed: 0 });
  assert.equal((await devices.listDevices()).length, 1);

  // a fetch that throws never rejects
  const throwing = (async () => {
    throw new Error("offline");
  }) as unknown as typeof fetch;
  assert.deepEqual(await fcm.ringPhones(callId, NOW + 30_000, deps(throwing)), { sent: 0, removed: 0 });
  assert.deepEqual(await fcm.cancelPhones(callId, deps(throwing)), { sent: 0, removed: 0 });

  // a 401 from a send drops the cached token: the next send asks for a new one
  const denied: Seen[] = [];
  await fcm.ringPhones(callId, NOW + 30_000, deps(fakeFetch(denied, () => new Response("", { status: 401 }))));
  const after: Seen[] = [];
  await fcm.ringPhones(callId, NOW + 30_000, deps(fakeFetch(after)));
  assert.equal(after.filter((s) => s.url === OAUTH).length, 1, "a new access token after a 401");

  // a key that doesn't sign (a bad paste into .env): no ring, no fetch, and the log says it's the key
  env.FCM_CLIENT_EMAIL = "other@hlol-test.iam.gserviceaccount.com"; // a new cache key: no cached token
  env.FCM_PRIVATE_KEY = "-----BEGIN PRIVATE KEY-----\\nbm90IGEga2V5\\n-----END PRIVATE KEY-----";
  const logged: string[] = [];
  const error = console.error;
  console.error = (...args: unknown[]) => void logged.push(args.map(String).join(" "));
  const badKey: Seen[] = [];
  try {
    assert.deepEqual(await fcm.ringPhones(callId, NOW + 30_000, deps(fakeFetch(badKey))), { sent: 0, removed: 0 });
  } finally {
    console.error = error;
  }
  assert.equal(badKey.length, 0, "nothing is sent with a key that can't sign");
  assert.deepEqual(logged, ["[fcm] the private key can't sign (check FCM_PRIVATE_KEY)"]);

  console.log("fcm: all checks passed");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

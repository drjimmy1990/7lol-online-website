// npx tsx scripts/test-call-push.ts   (the JSON store, in a temporary folder; no network)
import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import webpush from "web-push";

process.chdir(fs.mkdtempSync(path.join(os.tmpdir(), "call-push-")));

const env = process.env as Record<string, string | undefined>;

/** A browser's subscription keys: a P-256 public key and 16 random bytes, as a browser makes them. */
function browserKeys() {
  const ecdh = crypto.createECDH("prime256v1");
  ecdh.generateKeys();
  return { p256dh: ecdh.getPublicKey().toString("base64url"), auth: crypto.randomBytes(16).toString("base64url") };
}

async function main() {
  const store = await import("../src/lib/call/store");
  const { sendPush, pushPublicKey } = await import("../src/lib/call/push");

  for (const name of ["a", "b", "c"]) {
    await store.savePushSub({ endpoint: `https://push.example.com/${name}`, ...browserKeys(), userAgent: "test" });
  }
  const payload = { title: "رسالة صوتية جديدة", body: "أحمد · 12 ثانية", url: "/admin?tab=calls&call=x", tag: "call-x" };

  // without keys nothing is sent, and nothing throws
  env.VAPID_PUBLIC_KEY = "";
  env.VAPID_PRIVATE_KEY = "";
  let calls = 0;
  assert.equal(pushPublicKey(), null, "no key without the env");
  assert.deepEqual(await sendPush(payload, async () => (calls++, { statusCode: 201 })), { sent: 0, removed: 0 });
  assert.equal(calls, 0, "the sender was never called");

  // with keys: a gone subscription (410) is removed, the others are sent to
  const vapid = webpush.generateVAPIDKeys();
  env.VAPID_PUBLIC_KEY = vapid.publicKey;
  env.VAPID_PRIVATE_KEY = vapid.privateKey;
  env.VAPID_SUBJECT = "mailto:test@example.com";
  assert.equal(pushPublicKey(), vapid.publicKey);

  const seen: { endpoint: string; body: string; ttl: unknown }[] = [];
  const result = await sendPush(payload, async (sub, body, options) => {
    seen.push({ endpoint: sub.endpoint, body: String(body), ttl: options?.TTL });
    if (sub.endpoint.endsWith("/b")) throw new webpush.WebPushError("Gone", 410, {}, "", sub.endpoint);
    return { statusCode: 201, body: "", headers: {} };
  });
  assert.deepEqual(result, { sent: 2, removed: 1 }, "two sent, the gone one removed");
  assert.equal(seen.length, 3);
  assert.deepEqual(JSON.parse(seen[0].body), payload, "the payload goes as JSON");
  assert.equal(seen[0].ttl, 3600);
  const left = (await store.listPushSubs()).map((s) => s.endpoint).sort();
  assert.deepEqual(left, ["https://push.example.com/a", "https://push.example.com/c"]);

  // any other failure keeps the subscription
  const kept = await sendPush(payload, async () => {
    throw new webpush.WebPushError("Server error", 500, {}, "", "");
  });
  assert.deepEqual(kept, { sent: 0, removed: 0 });
  assert.equal((await store.listPushSubs()).length, 2, "a 500 removes nothing");

  // the real request is encrypted the standard way
  const sub = (await store.listPushSubs())[0];
  const details = webpush.generateRequestDetails(
    { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
    JSON.stringify(payload),
    { vapidDetails: { subject: "mailto:test@example.com", publicKey: vapid.publicKey, privateKey: vapid.privateKey } },
  );
  assert.equal(details.headers["Content-Encoding"], "aes128gcm");

  // the phone's budget: missed calls at most 10 an hour, every call notification at most 20 an hour
  const { pushBudget } = await import("../src/lib/call/push-budget");
  const allow = pushBudget();
  const t0 = Date.now();
  const missed = Array.from({ length: 11 }, () => allow("missed", t0));
  assert.deepEqual(missed, [...Array(10).fill(true), false], "the 11th missed call in an hour stays quiet");
  const messages = Array.from({ length: 11 }, () => allow("voicemail", t0));
  assert.deepEqual(messages, [...Array(10).fill(true), false], "voice messages share the 20 an hour");
  assert.equal(allow("voicemail", t0 + 60 * 60 * 1000 + 1), true, "an hour later the phone rings again");

  console.log("call push: all checks passed");
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

// «كلّمنا» end to end, against a running production build, with a fake n8n on 127.0.0.1:59792.
//
//   Build, then start the site (a fresh process each run: the rate limits live in memory) with
//     DATABASE_URL=<a throwaway Postgres>     (or unset: the JSON files under data/)
//     N8N_CALL_WEBHOOK_URL=http://127.0.0.1:59792/events
//     N8N_WEBHOOK_SECRET=test-secret
//     ADMIN_API_KEY, ADMIN_PASSWORD, SESSION_SECRET   (test values, made with openssl, never echoed)
//   then: node scripts/call-check.mjs   with the same ADMIN_API_KEY in its environment
//   CALL_BASE (default http://localhost:3014), CALL_DATA_DIR (default ./data: the site's data folder)
import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";

const BASE = process.env.CALL_BASE || "http://localhost:3014";
const DATA = path.resolve(process.env.CALL_DATA_DIR || "data");
const VOICEMAIL_DIR = path.join(DATA, "calls", "voicemail");
const KEY = process.env.ADMIN_API_KEY || "";
const SECRET = "test-secret";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

let passed = 0;
const pass = (name) => {
  passed++;
  console.log(`ok  ${name}`);
};

/* ───────── the fake n8n ───────── */

const events = [];
const fake = http.createServer((req, res) => {
  let raw = "";
  req.on("data", (c) => (raw += c));
  req.on("end", () => {
    const sig = req.headers["x-7lol-signature"];
    const good = sig === `sha256=${crypto.createHmac("sha256", SECRET).update(raw).digest("hex")}`;
    try {
      events.push({ path: req.url, signed: good, body: JSON.parse(raw) });
    } catch {
      events.push({ path: req.url, signed: good, body: null });
    }
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end("{}");
  });
});

/* ───────── helpers ───────── */

const phone = () => `010${String(crypto.randomInt(0, 1e8)).padStart(8, "0")}`;
const e164 = (p) => `+2${p}`;

// next start has no proxy in front, so X-Real-IP stands for the visitor's address
const from = (ip) => (ip ? { "x-real-ip": ip } : {});

async function start(p, extra = {}, ip) {
  const res = await fetch(`${BASE}/api/call/start`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...from(ip) },
    body: JSON.stringify({ kind: "voicemail", name: "تجربة فحص", phone: p, email: "", page: "/call-check", ...extra }),
  });
  return { status: res.status, body: await res.json().catch(() => null) };
}

const webm = (n = 4096) => Buffer.concat([Buffer.from([0x1a, 0x45, 0xdf, 0xa3]), crypto.randomBytes(n - 4)]);
const mp4 = (n = 4096) => Buffer.concat([Buffer.from([0, 0, 0, 0x20]), Buffer.from("ftypM4A "), crypto.randomBytes(n - 12)]);

async function upload(token, bytes, mime, seconds = 7, ip) {
  const form = new FormData();
  form.append("audio", new Blob([bytes], { type: mime }), "message");
  form.append("seconds", String(seconds));
  const headers = { ...(token ? { "x-call-token": token } : {}), ...from(ip) };
  const res = await fetch(`${BASE}/api/call/voicemail`, { method: "POST", headers, body: form });
  return res.status;
}

async function end(token) {
  const res = await fetch(`${BASE}/api/call/end`, {
    method: "POST",
    headers: { "Content-Type": "text/plain;charset=UTF-8" },
    body: JSON.stringify({ token }),
  });
  return res.status;
}

async function leads() {
  const res = await fetch(`${BASE}/api/admin/leads`, { headers: { "x-api-key": KEY } });
  assert.equal(res.status, 200, "the admin key opens the leads");
  return (await res.json()).leads ?? [];
}

async function admin(method, p, body, withKey = true) {
  const headers = withKey ? { "x-api-key": KEY } : {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  const res = await fetch(`${BASE}${p}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  const text = await res.text();
  let parsed = null;
  try {
    parsed = text ? JSON.parse(text) : null;
  } catch {
    parsed = null;
  }
  return { status: res.status, body: parsed };
}

async function eventsFor(e164Phone, want = 1, waitMs = 4000) {
  const until = Date.now() + waitMs;
  for (;;) {
    const mine = events.filter((e) => e.body?.event === "call.created" && e.body?.visitor?.phone === e164Phone);
    if (mine.length >= want || Date.now() > until) return mine;
    await sleep(100);
  }
}

function filesUnder(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((d) => d.isFile())
    .map((d) => path.join(d.parentPath ?? d.path, d.name));
}

/* ───────── the checks ───────── */

async function main() {
  assert.ok(KEY, "set ADMIN_API_KEY to the site's test key");
  await new Promise((r) => fake.listen(59792, "127.0.0.1", r));
  const before = new Set(filesUnder(VOICEMAIL_DIR));

  // 1. a voice message in webm reaches the leads, n8n and the disk
  const p1 = phone();
  const s1 = await start(p1);
  assert.equal(s1.status, 201, "start answers 201");
  assert.match(s1.body?.token ?? "", /^[0-9a-f]{32}$/, "with a token");
  const first = webm();
  assert.equal(await upload(s1.body.token, first, "audio/webm;codecs=opus", 12), 201, "the webm upload is taken");
  const ev1 = await eventsFor(e164(p1));
  assert.equal(ev1.length, 1, "n8n gets call.created");
  assert.equal(ev1[0].signed, true, "signed");
  assert.equal(ev1[0].body.call.kind, "voicemail");
  assert.equal(ev1[0].body.call.seconds, 12);
  const l1 = (await leads()).filter((l) => l.contact === e164(p1));
  assert.equal(l1.length, 1, "one lead");
  assert.equal(l1[0].track, "call");
  assert.ok(l1[0].notes.includes("رسالة صوتية"), "the notes say it's a voice message");
  pass("1. a webm message makes a call lead and a signed call.created");

  // 2. Safari's mp4
  const p2 = phone();
  const s2 = await start(p2);
  assert.equal(await upload(s2.body.token, mp4(), "audio/mp4"), 201, "the mp4 upload is taken");
  assert.equal((await eventsFor(e164(p2))).length, 1);
  pass("2. an mp4 message is taken too");

  // 3. the same call again (its 201 was lost on the way back): told it arrived, and nothing is replaced
  assert.equal(await upload(s1.body.token, webm(), "audio/webm"), 200, "a retry after a lost answer is 200");
  assert.equal((await eventsFor(e164(p1), 2, 1500)).length, 1, "and makes no second event");
  const s5x = await start(phone());
  assert.equal(await end(s5x.body.token), 204);
  assert.equal(await upload(s5x.body.token, webm(), "audio/webm"), 404, "a call that ended as missed takes no upload");
  pass("3. a retry after a lost answer is told it arrived; the first recording stays");

  // 4. bad bytes, a huge body, no token
  const s3 = await start(phone());
  assert.equal(await upload(s3.body.token, Buffer.from("<html>not audio</html>".padEnd(256, " ")), "audio/webm"), 400, "bad magic is 400");
  const huge = await fetch(`${BASE}/api/call/voicemail`, {
    method: "POST",
    headers: { "x-call-token": s3.body.token, "Content-Type": "multipart/form-data; boundary=x" },
    body: Buffer.alloc(6 * 1024 * 1024),
  });
  assert.equal(huge.status, 413, "a 6 MB body is 413");
  assert.equal(await upload(null, webm(), "audio/webm"), 404, "no token is 404");
  pass("4. bad bytes 400, too big 413, no token 404");

  // 5. a card filled, then the tab closed: one missed-call lead however often the beacon comes
  const p5 = phone();
  const s5 = await start(p5);
  assert.equal(await end(s5.body.token), 204);
  assert.equal(await end(s5.body.token), 204);
  const ev5 = await eventsFor(e164(p5), 2, 2500);
  assert.equal(ev5.length, 1, "one call.created");
  assert.equal(ev5[0].body.call.status, "missed");
  const l5 = (await leads()).filter((l) => l.contact === e164(p5));
  assert.equal(l5.length, 1, "one lead");
  assert.ok(l5[0].notes.includes("مكالمة فايتة"), "the notes say it's a missed call");
  pass("5. ending twice makes one missed-call lead");

  // 6. uploads that reach the limit: cases 1, 2 and the bad one in 4 count, so 2 more, then 429
  const statuses = [];
  for (let i = 0; i < 3; i++) statuses.push(await upload(s3.body.token, Buffer.from("nope".padEnd(64)), "audio/webm"));
  assert.deepEqual(statuses, [400, 400, 429], "the sixth counted upload is limited");
  pass("6. the sixth upload in 10 minutes is 429");

  // 7. only the two good recordings are on disk
  const added = filesUnder(VOICEMAIL_DIR).filter((f) => !before.has(f));
  assert.deepEqual(added.map((f) => path.extname(f)).sort(), [".mp4", ".webm"], "exactly the webm and the mp4");
  pass("7. the disk holds exactly the two accepted recordings");

  // 8. no key, no admin route
  const calls = await admin("GET", "/api/admin/calls");
  const c1 = calls.body.calls.find((c) => c.contact === e164(p1));
  assert.ok(c1, "case 1's call is listed");
  assert.equal(c1.voicemailSeconds, 12);
  assert.equal("tokenHash" in c1 || "token" in c1, false, "no token leaves the server");
  const audioPath = `/api/admin/calls/${c1.id}/audio`;
  const routes = [
    ["GET", "/api/admin/calls"], ["GET", audioPath], ["DELETE", audioPath], ["GET", "/api/admin/push"],
    ["POST", "/api/admin/push"], ["DELETE", "/api/admin/push"], ["POST", "/api/admin/push/test"],
  ];
  for (const [method, p] of routes) assert.equal((await admin(method, p, undefined, false)).status, 401, `${method} ${p} without a key`);
  pass("8. every admin call route is 401 without a key");

  // 9. the recording comes back byte for byte, private, and in ranges for Safari
  const full = await fetch(`${BASE}${audioPath}`, { headers: { "x-api-key": KEY } });
  assert.equal(full.status, 200);
  assert.equal(full.headers.get("cache-control"), "private, no-store");
  assert.equal(full.headers.get("x-content-type-options"), "nosniff");
  assert.equal(full.headers.get("content-type"), "audio/webm");
  assert.equal(full.headers.get("accept-ranges"), "bytes");
  const got = Buffer.from(await full.arrayBuffer());
  const onDisk = fs.readFileSync(added.find((f) => f.endsWith(".webm")));
  assert.ok(got.equals(onDisk), "the same bytes");
  assert.ok(got.equals(first), "still the first upload's bytes");
  const ranged = await fetch(`${BASE}${audioPath}`, { headers: { "x-api-key": KEY, Range: "bytes=0-1" } });
  assert.equal(ranged.status, 206);
  assert.equal(ranged.headers.get("content-range"), `bytes 0-1/${onDisk.length}`);
  assert.deepEqual([...Buffer.from(await ranged.arrayBuffer())], [0x1a, 0x45]);
  const past = await fetch(`${BASE}${audioPath}`, { headers: { "x-api-key": KEY, Range: `bytes=${onDisk.length}-` } });
  assert.equal(past.status, 416);
  assert.equal((await admin("GET", "/api/admin/calls/..%2F..%2F.env/audio")).status, 404, "not an id");
  pass("9. the audio is the same bytes, private, nosniff, and 206 for a range");

  // 10. one device stays one device
  const before10 = (await admin("GET", "/api/admin/push")).body;
  assert.ok("publicKey" in before10);
  const sub = {
    endpoint: `https://push.example.com/call-check/${crypto.randomUUID()}`,
    keys: { p256dh: crypto.randomBytes(65).toString("base64url"), auth: crypto.randomBytes(16).toString("base64url") },
  };
  assert.equal((await admin("POST", "/api/admin/push", sub)).status, 201);
  assert.equal((await admin("POST", "/api/admin/push", sub)).status, 201);
  assert.equal((await admin("GET", "/api/admin/push")).body.devices, before10.devices + 1, "saved twice, counted once");
  assert.equal((await admin("POST", "/api/admin/push", { ...sub, endpoint: "http://push.example.com/x" })).status, 400, "https only");
  assert.equal((await admin("POST", "/api/admin/push", { ...sub, keys: { ...sub.keys, auth: "no spaces" } })).status, 400, "base64url keys");
  const test = await admin("POST", "/api/admin/push/test");
  assert.equal(test.status, 200);
  assert.equal(typeof test.body.sent, "number");
  assert.equal((await admin("DELETE", "/api/admin/push", { endpoint: sub.endpoint })).status, 204);
  assert.equal((await admin("GET", "/api/admin/push")).body.devices, before10.devices, "and it's gone");
  pass("10. a subscription saved twice counts once, and deletes");

  // 11. deleting the recording
  assert.equal((await admin("DELETE", audioPath)).status, 204);
  assert.equal((await admin("GET", audioPath)).status, 404);
  const after = (await admin("GET", "/api/admin/calls")).body.calls.find((c) => c.id === c1.id);
  assert.equal(after.voicemailPath, null);
  assert.equal(fs.existsSync(added.find((f) => f.endsWith(".webm"))), false, "the file is gone");
  pass("11. DELETE removes the recording: 204, then 404");

  // 12. the service worker
  const sw = await fetch(`${BASE}/admin/sw.js`);
  assert.equal(sw.status, 200);
  assert.match(sw.headers.get("content-type") ?? "", /javascript/);
  const swText = await sw.text();
  assert.ok(swText.includes("notificationclick") && !swText.includes('"fetch"'), "push and click only");
  pass("12. /admin/sw.js is served as JavaScript");

  // 13. the headers that let «كلّمنا» record and play back, and nothing more
  const home = await fetch(`${BASE}/`);
  const permissions = home.headers.get("permissions-policy") ?? "";
  assert.ok(permissions.includes("microphone=(self)"), "the mic for this site only");
  assert.ok(permissions.includes("camera=()"), "still no camera");
  const csp = home.headers.get("content-security-policy") ?? "";
  assert.match(csp, /media-src [^;]*blob:/, "the visitor can play back their recording");
  assert.match(csp, /worker-src 'self'/, "the notification worker");
  assert.ok(!/elevenlabs/i.test(csp), "no ElevenLabs host before phase 2");
  pass("13. Permissions-Policy allows the mic for this site only, and the CSP allows blob: media and the worker");

  // 14. many addresses can't flood the disk or Mohamed's phone: 20 voice messages per 10 minutes
  //     from everyone (cases 1, 2, 4 and 6 have counted 5)
  const fromMany = [];
  for (let i = 0; i < 17; i++) {
    const ip = `203.0.113.${10 + i}`;
    const s = await start(phone(), {}, ip);
    assert.equal(s.status, 201, "each address can start");
    fromMany.push(await upload(s.body.token, webm(), "audio/webm", 3, ip));
  }
  assert.deepEqual(fromMany, [...Array(15).fill(201), 429, 429], "the 21st voice message in 10 minutes is 429, from any address");
  pass("14. voice messages from many addresses stop at 20 per 10 minutes");

  for (const f of filesUnder(VOICEMAIL_DIR).filter((f) => !before.has(f))) fs.rmSync(f, { force: true });
  console.log(`\nall ${passed} checks passed`);
  fake.close();
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  fake.close();
  process.exit(1);
});

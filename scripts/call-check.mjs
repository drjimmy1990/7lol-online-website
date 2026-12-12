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

async function start(p, extra = {}) {
  const res = await fetch(`${BASE}/api/call/start`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ kind: "voicemail", name: "تجربة فحص", phone: p, email: "", page: "/call-check", ...extra }),
  });
  return { status: res.status, body: await res.json().catch(() => null) };
}

const webm = (n = 4096) => Buffer.concat([Buffer.from([0x1a, 0x45, 0xdf, 0xa3]), crypto.randomBytes(n - 4)]);
const mp4 = (n = 4096) => Buffer.concat([Buffer.from([0, 0, 0, 0x20]), Buffer.from("ftypM4A "), crypto.randomBytes(n - 12)]);

async function upload(token, bytes, mime, seconds = 7) {
  const form = new FormData();
  form.append("audio", new Blob([bytes], { type: mime }), "message");
  form.append("seconds", String(seconds));
  const headers = token ? { "x-call-token": token } : {};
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
  assert.equal(await upload(s1.body.token, webm(), "audio/webm;codecs=opus", 12), 201, "the webm upload is taken");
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

  // 3. a finished call takes nothing more
  assert.equal(await upload(s1.body.token, webm(), "audio/webm"), 404, "a second upload to a finished call is 404");
  pass("3. a finished call refuses a second upload");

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

  for (const f of added) fs.rmSync(f, { force: true });
  console.log(`\nall ${passed} checks passed`);
  fake.close();
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  fake.close();
  process.exit(1);
});

// «كلّمنا» end to end, against a running production build, with a fake n8n on 127.0.0.1:59792.
//
//   Build, then start the site (a fresh process each run: the rate limits live in memory) with
//     DATABASE_URL=<a throwaway Postgres>     (or unset: the JSON files under data/)
//     N8N_CALL_WEBHOOK_URL=http://127.0.0.1:59792/events
//     N8N_WEBHOOK_SECRET=test-secret
//     ADMIN_API_KEY, ADMIN_PASSWORD, SESSION_SECRET   (test values, made with openssl, never echoed)
//     ELEVENLABS_API_BASE=http://127.0.0.1:59793  ELEVENLABS_API_KEY=test-el-key  ELEVENLABS_AGENT_ID=agent_check
//     (the fake ElevenLabs below: no call leaves this machine)
//     CALL_RING_SECONDS=5   (the live-call cases wait for a ring to time out)
//     FCM_PROJECT_ID=hlol-check  FCM_CLIENT_EMAIL=check@hlol-check.iam.gserviceaccount.com
//     FCM_PRIVATE_KEY=<a throwaway RSA key made with openssl, newlines as \n, never echoed>
//     FCM_API_BASE=http://127.0.0.1:59794  FCM_OAUTH_URL=http://127.0.0.1:59794/token
//     (the fake FCM below: the paired-phone cases ring it instead of Google)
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

/* ───────── the fake ElevenLabs ───────── */

const AGENT = "agent_check";
const elSeen = [];
// token requests only: summaries of earlier runs' calls may be fetched at any time
const elTokens = () => elSeen.filter((r) => r.path === "/v1/convai/conversation/token");
let elRefuse = false;
let nextConv = 1;
// a fresh prefix each run: a reused database still holds the last run's conversation ids
const RUN = crypto.randomBytes(3).toString("hex");
const convs = new Map(); // conversation id → what GET answers
const elFake = http.createServer((req, res) => {
  const url = new URL(req.url || "/", "http://x");
  elSeen.push({ path: url.pathname, agent: url.searchParams.get("agent_id"), key: req.headers["xi-api-key"] });
  const send = (status, body) => {
    res.writeHead(status, { "Content-Type": "application/json" });
    res.end(JSON.stringify(body));
  };
  if (url.pathname === "/v1/convai/conversation/token") {
    if (elRefuse) return send(402, { detail: { status: "insufficient_credits" } });
    const id = `conv_check_${RUN}_${nextConv++}`;
    convs.set(id, {
      agent_id: AGENT,
      status: "done",
      transcript: [
        { role: "agent", message: "أهلاً، أنا المساعد الآلي بتاع حلول أونلاين.", time_in_call_secs: 0 },
        { role: "user", message: "عايز سيستم حجوزات", time_in_call_secs: 3 },
      ],
      metadata: { call_duration_secs: 61 },
      analysis: {
        transcript_summary: `ملخص تجربة ${id}`,
        data_collection_results: { topic: { value: "project" }, project_summary: { value: "حجوزات لصالون" } },
      },
    });
    return send(200, { token: `lk_${id}`, conversation_id: id });
  }
  const m = /^\/v1\/convai\/conversations\/([^/]+)$/.exec(url.pathname);
  if (m && convs.has(m[1])) return send(200, convs.get(m[1]));
  send(404, { detail: { status: "not_found" } });
});

/* ───────── the fake FCM ───────── */

const fcmSeen = []; // every message the site sent to a phone: { raw, body }
const fcmGone = new Set(); // FCM tokens Google says are gone
const fcmFake = http.createServer((req, res) => {
  let raw = "";
  req.on("data", (c) => (raw += c));
  req.on("end", () => {
    const send = (status, body) => {
      res.writeHead(status, { "Content-Type": "application/json" });
      res.end(JSON.stringify(body));
    };
    if (req.url === "/token") return send(200, { access_token: "fake-at", expires_in: 3600, token_type: "Bearer" });
    let body = null;
    try {
      body = JSON.parse(raw);
    } catch {
      return send(400, {});
    }
    fcmSeen.push({ raw, body, auth: req.headers.authorization });
    if (fcmGone.has(body?.message?.token)) {
      return send(404, { error: { code: 404, status: "NOT_FOUND", details: [{ "@type": "type.googleapis.com/google.firebase.fcm.v1.FcmError", errorCode: "UNREGISTERED" }] } });
    }
    send(200, { name: "projects/hlol-check/messages/1" });
  });
});
const fcmData = (t) => fcmSeen.map((m) => m.body.message.data).filter((d) => d.t === t);
async function until(test, ms = 4000, what = "a condition") {
  const end = Date.now() + ms;
  while (!test()) {
    if (Date.now() > end) throw new Error(`timed out waiting for ${what}`);
    await sleep(50);
  }
}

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

async function post(p, body, headers = {}) {
  const res = await fetch(`${BASE}${p}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body: JSON.stringify(body),
  });
  return { status: res.status, body: await res.json().catch(() => null) };
}
const ai = (ip, extra = {}) => post("/api/call/ai", { page: "/call-check", ...extra }, from(ip));
const contact = (token, p, extra = {}, ip) =>
  post("/api/call/contact", { name: "زائر المساعد", phone: p, email: "", ...extra }, { "x-call-token": token, ...from(ip) });
const live = (p, extra = {}, ip) => post("/api/call/live", { name: "متصل لايف", phone: p, email: "", page: "/call-check", ...extra }, from(ip));
const signal = (token, body) => post("/api/call/live/signal", body, { "x-call-token": token });
const options = async () => (await fetch(`${BASE}/api/call/options`)).json();

/** A request as the calls app on a paired phone makes it: its device token, no admin key. */
async function device(method, p, token, body) {
  const headers = { "x-device-token": token };
  if (body !== undefined) headers["Content-Type"] = "application/json";
  const res = await fetch(`${BASE}${p}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  return { status: res.status, body: await res.json().catch(() => null) };
}
const pair = (code, ip, extra = {}) => post("/api/app/pair", { code, name: "Xiaomi check", fcmToken: "c".repeat(40), ...extra }, from(ip));

/** Removes every paired phone: a phone left by an earlier run would ring for case 32. */
async function unpairAll() {
  const list = await admin("GET", "/api/admin/calls/devices");
  assert.equal(list.status, 200, "the admin lists the phones");
  for (const d of list.body.devices) await admin("DELETE", `/api/admin/calls/devices?id=${d.id}`);
}

/** A Server-Sent Events stream read as it arrives: events, with when each one came. */
function sse(p, headers = {}) {
  const ctrl = new AbortController();
  const got = [];
  let res = null;
  const ready = fetch(`${BASE}${p}`, { headers, signal: ctrl.signal })
    .then((r) => {
      res = r;
      if (!r.ok || !r.body) return r;
      const reader = r.body.getReader();
      const dec = new TextDecoder();
      let buf = "";
      void (async () => {
        try {
          for (;;) {
            const { value, done } = await reader.read();
            if (done) break;
            buf += dec.decode(value, { stream: true });
            let i;
            while ((i = buf.indexOf("\n\n")) >= 0) {
              const block = buf.slice(0, i);
              buf = buf.slice(i + 2);
              let event = "message";
              let data = "";
              for (const line of block.split("\n")) {
                if (line.startsWith("event: ")) event = line.slice(7);
                else if (line.startsWith("data: ")) data += line.slice(6);
              }
              if (data) got.push({ event, data: JSON.parse(data), at: Date.now() });
            }
          }
        } catch {
          /* closed */
        }
      })();
      return r;
    })
    .catch(() => null);
  async function waitFor(event, ms = 4000, nth = 1) {
    const until = Date.now() + ms;
    for (;;) {
      const mine = got.filter((g) => g.event === event);
      if (mine.length >= nth) return mine[nth - 1];
      if (Date.now() > until) throw new Error(`no ${event} #${nth} on ${p} (got: ${got.map((g) => g.event).join(", ")})`);
      await sleep(50);
    }
  }
  return { got, ready, waitFor, res: () => res, close: () => ctrl.abort() };
}
const callRow = async (id) => (await admin("GET", "/api/admin/calls")).body.calls.find((c) => c.id === id);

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
  await new Promise((r) => elFake.listen(59793, "127.0.0.1", r));
  await new Promise((r) => fcmFake.listen(59794, "127.0.0.1", r));
  const before = new Set(filesUnder(VOICEMAIL_DIR));
  await unpairAll();

  // 35. (first: the hour's notification budget is still fresh) with no admin page open, a paired
  //     phone makes option 2 available, and a ring wakes it over FCM with no name or number
  const fcm35 = await admin("GET", "/api/admin/calls/devices");
  assert.equal(fcm35.body.fcm, true, "start the site with the FCM_* test env (see the header)");
  const code35 = await admin("POST", "/api/admin/calls/devices");
  const phone35 = await pair(code35.body.code, "198.51.100.50", { fcmToken: "p".repeat(40) });
  assert.equal(phone35.status, 201);
  assert.equal((await options()).owner, false, "the switch is still off");
  await admin("POST", "/api/admin/calls/settings", { ownerAvailable: true });
  assert.equal((await options()).owner, true, "a paired phone is enough for option 2");
  const p35 = phone();
  const live35 = await live(p35, { name: "منى الفحص" }, "198.51.100.51");
  assert.equal(live35.status, 201, `it rings: ${JSON.stringify(live35.body)}`);
  await until(() => fcmData("ring").length === 1, 4000, "the FCM ring");
  const ring35 = fcmData("ring")[0];
  assert.deepEqual(Object.keys(ring35).sort(), ["call", "t", "until"], "the ring carries t, call and until only");
  const left35 = Number(ring35.until) - Date.now();
  assert.ok(left35 > 0 && left35 <= 5000, `until is the ring's end (${left35} ms away)`);
  const msg35 = fcmSeen[0].body.message;
  assert.deepEqual(Object.keys(msg35).sort(), ["android", "data", "token"]);
  assert.equal(msg35.android.priority, "HIGH");
  assert.match(msg35.android.ttl, /^[1-5]s$/, "it expires with the ring");
  assert.equal(fcmSeen[0].auth, "Bearer fake-at");
  assert.equal(msg35.token, "p".repeat(40));
  // the phone's stream says which call rings
  const stream35 = sse(`/api/admin/calls/live?tab=${phone35.body.deviceId}`, { "x-device-token": phone35.body.token });
  assert.equal((await stream35.waitFor("hello")).data.ringing, ring35.call, "hello names the ringing call");
  assert.equal((await stream35.waitFor("ring")).data.name, "منى الفحص", "the name comes over the stream");
  stream35.close();
  await sleep(500);
  await until(() => fcmData("cancel").some((d) => d.call === ring35.call), 7000, "the cancel after the ring timed out");
  await sleep(500);
  assert.equal(fcmData("cancel").filter((d) => d.call === ring35.call).length, 1, "one cancel when the ring times out");
  assert.deepEqual(Object.keys(fcmData("cancel")[0]).sort(), ["call", "t"]);
  pass("35. a paired phone alone makes option 2 available, and rings over FCM until the ring times out");

  // 36. he declines from the admin: the phone is told once
  const live36 = await live(phone(), {}, "198.51.100.52");
  assert.equal(live36.status, 201);
  await until(() => fcmData("ring").length === 2, 4000, "the second FCM ring");
  const call36 = fcmData("ring")[1].call;
  assert.equal((await admin("POST", "/api/admin/calls/live", { action: "decline", callId: call36 })).status, 200);
  await sleep(600);
  assert.equal(fcmData("cancel").filter((d) => d.call === call36).length, 1, "one cancel when he declines");
  pass("36. declining sends the phones one cancel");

  // 37. Google says the phone is gone: it is removed, and option 2 goes with it
  fcmGone.add("p".repeat(40));
  const live37 = await live(phone(), {}, "198.51.100.53");
  assert.equal(live37.status, 201);
  await until(() => fcmData("ring").length === 3, 4000, "the third FCM ring");
  await sleep(300);
  assert.equal((await admin("GET", "/api/admin/calls/devices")).body.devices.length, 0, "the gone phone is removed");
  await admin("POST", "/api/admin/calls/live", { action: "decline", callId: fcmData("ring")[2].call });
  assert.equal((await options()).owner, false, "no phone, no page: option 2 is gone");
  const raw35 = fcmSeen.map((m) => m.raw).join("\n");
  for (const secret of ["منى الفحص", "متصل لايف", p35, e164(p35), p35.slice(1)]) {
    assert.ok(!raw35.includes(secret), `no FCM message carries the caller's details (${secret === p35 || secret.startsWith("+") ? "number" : "name"})`);
  }
  await admin("POST", "/api/admin/calls/settings", { ownerAvailable: false });
  pass("37. a phone Google says is gone is removed; no FCM message ever carries a name or number");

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
  assert.match(csp, /connect-src [^;]*wss:\/\/livekit\.rtc\.elevenlabs\.io/, "the assistant's WebRTC");
  assert.match(csp, /connect-src [^;]*https:\/\/api\.elevenlabs\.io/, "and its API");
  assert.match(csp, /script-src 'self'/, "its worklets come from this site");
  assert.ok(!/script-src [^;]*blob:/.test(csp), "no blob: scripts");
  pass("13. Permissions-Policy allows the mic for this site only, and the CSP allows blob: media, the worker and the assistant's hosts");

  // 15. the assistant is off until Mohamed turns it on: option 1 says so, and nothing is asked of ElevenLabs
  const opts = await (await fetch(`${BASE}/api/call/options`)).json();
  assert.deepEqual(opts, { ai: false, owner: false }, "both off");
  for (let i = 0; i < 3; i++) assert.deepEqual((await ai("198.51.100.7")).body, { available: false }, "not available while off");
  assert.equal(elTokens().length, 0, "no token asked for");
  pass("15. the assistant is off by default: option 1 isn't available and ElevenLabs isn't called");

  // 16. Mohamed turns it on from the Calls tab
  assert.equal((await admin("POST", "/api/admin/calls/settings", { aiEnabled: true }, false)).status, 401, "not without the admin");
  const on = await admin("POST", "/api/admin/calls/settings", { aiEnabled: true });
  assert.equal(on.status, 200, "turned on");
  const settings = await admin("GET", "/api/admin/calls/settings");
  assert.deepEqual(settings.body, { aiEnabled: true, ownerAvailable: false, aiConfigured: true, relay: false });
  assert.equal((await (await fetch(`${BASE}/api/call/options`)).json()).ai, true, "option 1 is on");
  pass("16. the admin's switch turns the assistant on");

  // 17. a call: a token for this call only, for our agent (the calls while it was off didn't count)
  const a1 = await ai("198.51.100.7");
  assert.equal(a1.status, 201);
  assert.equal(a1.body.available, true);
  assert.match(a1.body.token, /^[0-9a-f]{32}$/, "our call token");
  assert.match(a1.body.conversationToken, /^lk_conv_check_/, "ElevenLabs' token for the browser");
  assert.equal(elTokens().at(-1).agent, AGENT, "for our agent");
  assert.equal(elTokens().at(-1).key, "test-el-key", "with the key, from the server");
  pass("17. option 1 gets a WebRTC token from the server, for our agent");

  // 18. the agent's card: one lead straight away, n8n told; the card can't be sent twice
  const p18 = phone();
  assert.equal((await contact(a1.body.token, "123")).status, 400, "a bad number");
  const card18 = await contact(a1.body.token, p18, { email: "visitor@example.com" });
  assert.equal(card18.status, 201, JSON.stringify(card18.body));
  const ev18 = await eventsFor(e164(p18));
  assert.equal(ev18.length, 1, "one call.created");
  assert.equal(ev18[0].body.call.kind, "ai");
  const lead18 = (await leads()).filter((l) => l.contact === e164(p18));
  assert.equal(lead18.length, 1, "one lead");
  assert.equal(lead18[0].track, "call");
  assert.ok(lead18[0].notes.includes("المساعد"), "it says the assistant took it");
  assert.ok(lead18[0].notes.includes("visitor@example.com"), "with the email");
  assert.equal((await contact(a1.body.token, phone())).status, 409, "the card is sent once");
  assert.equal((await eventsFor(e164(p18), 2, 800)).length, 1, "still one event");
  pass("18. the assistant's contact card makes one lead and one n8n event at once, and can't be sent twice");

  // 18b. the call ended (the beacon) while the visitor was still sending the card: still one lead
  const a18 = await ai("203.0.113.180");
  assert.equal(a18.status, 201, JSON.stringify(a18.body));
  assert.equal(await end(a18.body.token), 204, "the call ends");
  const p18b = phone();
  const late18 = await contact(a18.body.token, p18b, {}, "203.0.113.180");
  assert.equal(late18.status, 201, `a card right after the call: ${JSON.stringify(late18.body)}`);
  assert.equal((await leads()).filter((l) => l.contact === e164(p18b)).length, 1, "one lead");
  assert.equal((await contact(a18.body.token, phone(), {}, "203.0.113.180")).status, 409, "still once");
  pass("18b. a card sent just after the assistant call ended still makes its lead");

  // 19. asking for Mohamed: not available yet
  const t19 = await post("/api/call/transfer", { reason: "عايز محمد" }, { "x-call-token": a1.body.token });
  assert.equal(t19.status, 200);
  assert.deepEqual(t19.body, { ok: false, reason: "busy" });
  pass("19. transfer_to_mohamed answers busy");

  // 20. the call ends; the summary is pulled from ElevenLabs and reaches the call and the lead, once
  assert.equal(await end(a1.body.token), 204);
  const list20 = await admin("GET", "/api/admin/calls");
  const call20 = list20.body.calls.find((c) => c.contact === e164(p18));
  assert.equal(call20.kind, "ai");
  assert.equal(call20.status, "completed");
  assert.ok(call20.aiSummary?.startsWith("ملخص تجربة conv_check_"), `the summary: ${call20.aiSummary}`);
  assert.ok(call20.aiSummary.includes("حجوزات لصالون"), "with the project");
  assert.equal(call20.aiTopic, "project");
  assert.ok(call20.aiTranscript.includes("الزائر: عايز سيستم حجوزات"), "the transcript");
  assert.equal(call20.durationSeconds, 61);
  await admin("GET", "/api/admin/calls");
  const notes20 = (await leads()).find((l) => l.contact === e164(p18)).notes;
  assert.equal(notes20.split("ملخص المساعد").length - 1, 1, "added to the lead once");
  assert.equal((await contact(a1.body.token, phone())).status, 409, "a call that has its card takes no other");
  pass("20. after the call the summary reaches the call and its lead, once");

  // 21. two assistant calls per address a day
  const a2 = await ai("198.51.100.7");
  assert.equal(a2.body.available, true, "the second");
  assert.deepEqual((await ai("198.51.100.7")).body, { available: false }, "not a third");
  pass("21. two assistant calls per address in 24 hours");

  // 22. a call with no number still gets its summary, and makes no lead
  const before22 = (await leads()).length;
  assert.equal(await end(a2.body.token), 204);
  const call22 = (await admin("GET", "/api/admin/calls")).body.calls.find((c) => c.kind === "ai" && c.contact === "" && c.aiSummary);
  assert.ok(call22, "its summary is there");
  assert.equal((await leads()).length, before22, "no lead without a number");
  pass("22. an assistant call without a number keeps its summary and makes no lead");

  // 23. no minutes left, a bot, and a voice message's token on the assistant's card
  elRefuse = true;
  assert.deepEqual((await ai("198.51.100.8")).body, { available: false }, "ElevenLabs refused");
  elRefuse = false;
  assert.deepEqual((await ai("198.51.100.9", { website: "x" })).body, { available: false }, "the honeypot");
  const vm = await start(phone());
  assert.equal((await contact(vm.body.token, phone())).status, 404, "a voice message's token");
  assert.equal((await post("/api/call/transfer", {}, { "x-call-token": vm.body.token })).status, 404);
  assert.equal((await contact("f".repeat(32), phone())).status, 404, "an unknown token");
  pass("23. refused tokens, bots and other calls' tokens get nothing");

  // 24. option 2 is off until Mohamed turns it on, and shows only while a device can ring
  assert.equal((await options()).owner, false, "off by default");
  assert.deepEqual((await live(phone(), {}, "198.51.100.20")).body, { available: false }, "no ring while off");
  assert.equal((await admin("POST", "/api/admin/calls/settings", { ownerAvailable: true }, false)).status, 401, "not without the admin");
  const onLive = await admin("POST", "/api/admin/calls/settings", { ownerAvailable: true });
  assert.equal(onLive.status, 200);
  assert.equal(onLive.body.ownerAvailable, true);
  assert.equal(onLive.body.relay, false, "and says no TURN relay is set (this run has none)");
  const devices = (await admin("GET", "/api/admin/push")).body?.devices ?? 0;
  if (devices === 0) assert.equal((await options()).owner, false, "no device can ring yet");
  assert.equal((await fetch(`${BASE}/api/admin/calls/live`)).status, 401, "the admin stream needs the admin");
  const desk = sse("/api/admin/calls/live", { "x-api-key": KEY });
  await desk.ready;
  assert.equal(desk.res().headers.get("content-type")?.split(";")[0], "text/event-stream");
  assert.match(desk.res().headers.get("cache-control") || "", /no-transform/);
  assert.equal(desk.res().headers.get("x-accel-buffering"), "no");
  const hello = await desk.waitFor("hello");
  const streamId = hello.data.streamId;
  assert.equal((await options()).owner, true, "an open admin page rings");
  pass("24. option 2 is off by default; with the switch on, an open admin stream makes it available");

  // 25. it rings every open admin page; a second caller meanwhile isn't put through
  assert.deepEqual((await live(phone(), { website: "x" }, "198.51.100.21")).body, { available: false }, "the honeypot");
  assert.equal((await live("123", {}, "198.51.100.21")).status, 400, "a bad number");
  const p25 = phone();
  const live25 = await live(p25, {}, "198.51.100.21");
  assert.equal(live25.status, 201);
  assert.equal(live25.body.available, true);
  assert.match(live25.body.token, /^[0-9a-f]{32}$/);
  assert.ok(!("iceServers" in live25.body), "no relay credentials before he answers");
  assert.equal(live25.body.ringSeconds, 5);
  const ring25 = await desk.waitFor("ring");
  assert.equal(ring25.data.contact, e164(p25));
  assert.equal(ring25.data.name, "متصل لايف");
  const id25 = ring25.data.id;
  assert.equal((await callRow(id25)).status, "ringing");
  assert.deepEqual((await live(phone(), {}, "198.51.100.22")).body, { available: false }, "one call at a time");
  assert.equal((await options()).owner, false, "busy");
  pass("25. a live call rings the admin, one at a time, with a honeypot and number check");

  // 26. the two sides connect through the server, as it happens, and only the right ones
  const t25 = live25.body.token;
  assert.equal((await fetch(`${BASE}/api/call/live/stream`, { headers: { "x-call-token": "f".repeat(32) } })).status, 404, "a stranger's stream");
  assert.equal((await signal("f".repeat(32), { type: "hangup" })).status, 404, "a stranger's signal");
  assert.equal((await post("/api/admin/calls/live", { action: "answer", callId: id25, streamId })).status, 401, "answering needs the admin");
  const caller25 = sse("/api/call/live/stream", { "x-call-token": t25 });
  await caller25.ready;
  assert.equal(caller25.res().status, 200);
  const ans = await admin("POST", "/api/admin/calls/live", { action: "answer", callId: id25, streamId });
  assert.equal(ans.status, 200);
  assert.ok(Array.isArray(ans.body.iceServers) && ans.body.iceServers.length, "the admin gets ICE servers");
  const answered = await caller25.waitFor("answered");
  assert.deepEqual(answered.data.iceServers, ans.body.iceServers, "and the caller the same, once he has answered");
  assert.equal((await callRow(id25)).status, "answered");
  await sleep(400);
  assert.equal((await admin("POST", "/api/admin/calls/live", { action: "offer", callId: id25, streamId, sdp: "v=0 offer" })).status, 200);
  const offer = await caller25.waitFor("offer");
  assert.equal(offer.data.sdp, "v=0 offer");
  assert.ok(offer.at - answered.at >= 300, "events arrive as they happen, not when the stream closes");
  assert.equal((await signal(t25, { type: "answer", sdp: "v=0 answer" })).status, 200);
  assert.equal((await desk.waitFor("answer")).data.sdp, "v=0 answer");
  const cand = { candidate: "candidate:1 1 udp 2122260223 192.0.2.1 54400 typ host", sdpMid: "0", sdpMLineIndex: 0 };
  assert.equal((await signal(t25, { type: "ice", candidate: cand })).status, 200);
  assert.deepEqual((await desk.waitFor("ice")).data.candidate, cand);
  assert.equal((await admin("POST", "/api/admin/calls/live", { action: "ice", callId: id25, streamId, candidate: cand })).status, 200);
  assert.deepEqual((await caller25.waitFor("ice")).data.candidate, cand);
  assert.equal((await signal(t25, { type: "answer", sdp: "x".repeat(21_000) })).status, 400, "an SDP over 20,000 characters");
  assert.equal((await signal(t25, { type: "answer", sdp: "x".repeat(30_000) })).status, 413, "a body over 24 KB isn't read");
  assert.equal((await admin("POST", "/api/admin/calls/live", { action: "offer", callId: id25, streamId: crypto.randomUUID(), sdp: "v=0" })).status, 409, "another device can't signal");
  // the caller hangs up: the admin hears it, the call is completed with a lead
  assert.equal((await signal(t25, { type: "hangup" })).status, 200);
  await desk.waitFor("hangup");
  await sleep(400);
  const row25 = await callRow(id25);
  assert.equal(row25.status, "completed");
  assert.ok(row25.answeredAt && row25.durationSeconds !== null, "answered, with its length");
  const lead25 = (await leads()).filter((l) => l.contact === e164(p25));
  assert.equal(lead25.length, 1, "one lead");
  assert.match(lead25[0].notes, /محمد/);
  const ev25 = await eventsFor(e164(p25));
  assert.equal(ev25.length, 1);
  assert.equal(ev25[0].body.call.kind, "live");
  caller25.close();
  pass("26. offer, answer and ICE reach the other side as they happen; strangers get 404; hang-up completes it with a lead");

  // 27. "Not now": the caller is told, and leaves a voice message on the same call
  const p27 = phone();
  const said27 = `${"الزائر: كلام كتير قبل التحويل. ".repeat(210)}المساعد: هحوّلك لمحمد.`; // over the old 6,000 limit, under the 16 KB body
  const live27 = await live(p27, { context: said27 }, "198.51.100.23");
  assert.equal(live27.status, 201, `a long hand-over (${said27.length} characters) still rings: ${JSON.stringify(live27.body)}`);
  const caller27 = sse("/api/call/live/stream", { "x-call-token": live27.body.token });
  const ring27 = await desk.waitFor("ring", 4000, 2);
  assert.ok(ring27.data.context.length <= 1500 && ring27.data.context.endsWith("هحوّلك لمحمد."), "with its last part");
  assert.equal((await admin("POST", "/api/admin/calls/live", { action: "decline", callId: ring27.data.id })).status, 200);
  assert.equal((await caller27.waitFor("busy")).data.reason, "declined");
  await sleep(300);
  assert.equal((await callRow(ring27.data.id)).status, "unavailable");
  assert.equal((await options()).owner, true, "free again");
  assert.equal(await upload(live27.body.token, webm(), "audio/webm", 6, "198.51.100.23"), 201, "the voice message on the live call");
  const row27 = await callRow(ring27.data.id);
  assert.equal(row27.status, "completed");
  assert.ok(row27.voicemailPath, "with its recording");
  assert.equal((await leads()).filter((l) => l.contact === e164(p27)).length, 1, "one lead");
  assert.equal((await eventsFor(e164(p27))).length, 1, "one n8n event");
  caller27.close();
  pass("27. a declined call says busy and takes a voice message on the same call");

  // 28. no answer: the ring times out, and a caller who leaves without a message is a missed call
  const p28 = phone();
  const live28 = await live(p28, {}, "198.51.100.24");
  const caller28 = sse("/api/call/live/stream", { "x-call-token": live28.body.token });
  assert.equal((await caller28.waitFor("busy", 9000)).data.reason, "timeout");
  assert.equal((await desk.waitFor("cancel", 2000, 2)).data.reason, "timeout");
  assert.equal(await end(live28.body.token), 204);
  await sleep(300);
  const row28 = (await admin("GET", "/api/admin/calls")).body.calls.find((c) => c.contact === e164(p28));
  assert.equal(row28.status, "missed");
  assert.equal((await leads()).filter((l) => l.contact === e164(p28)).length, 1, "a missed-call lead");
  caller28.close();
  pass("28. an unanswered ring times out to busy; leaving then makes a missed-call lead");

  // 29. the caller leaves while it rings: the card goes away, and it's a missed call
  const p29 = phone();
  const live29 = await live(p29, {}, "198.51.100.25");
  await desk.waitFor("ring", 4000, 4);
  assert.equal(await end(live29.body.token), 204);
  assert.equal((await desk.waitFor("cancel", 3000, 3)).data.reason, "caller-left");
  await sleep(300);
  assert.equal((await admin("GET", "/api/admin/calls")).body.calls.find((c) => c.contact === e164(p29)).status, "missed");
  assert.equal((await leads()).filter((l) => l.contact === e164(p29)).length, 1);
  pass("29. a caller who leaves while it rings cancels the card and is a missed call");

  // 29b. answered, but the audio never got through: either side says so, and the caller leaves a
  //      voice message on the same call
  const p29b = phone();
  const live29b = await live(p29b, {}, "198.51.100.29");
  const caller29b = sse("/api/call/live/stream", { "x-call-token": live29b.body.token });
  const ring29b = await desk.waitFor("ring", 4000, 5);
  assert.equal((await admin("POST", "/api/admin/calls/live", { action: "answer", callId: ring29b.data.id, streamId })).status, 200);
  await caller29b.waitFor("answered");
  assert.equal((await signal(live29b.body.token, { type: "hangup", failed: true })).status, 200);
  assert.deepEqual((await desk.waitFor("hangup", 3000, 2)).data, { callId: ring29b.data.id, reason: "failed" }, "his page is told");
  assert.equal((await callRow(ring29b.data.id)).status, "unavailable", "waiting for a voice message");
  assert.equal(await upload(live29b.body.token, webm(), "audio/webm", 5, "198.51.100.29"), 201, "the voice message on the same call");
  assert.equal((await callRow(ring29b.data.id)).status, "completed");
  assert.equal((await leads()).filter((l) => l.contact === e164(p29b)).length, 1, "one lead");
  caller29b.close();
  const live29f = await live(phone(), {}, "198.51.100.30");
  const caller29f = sse("/api/call/live/stream", { "x-call-token": live29f.body.token });
  const ring29f = await desk.waitFor("ring", 4000, 6);
  await admin("POST", "/api/admin/calls/live", { action: "answer", callId: ring29f.data.id, streamId });
  await caller29f.waitFor("answered");
  assert.equal((await admin("POST", "/api/admin/calls/live", { action: "hangup", callId: ring29f.data.id, streamId, failed: true })).status, 200);
  assert.equal((await caller29f.waitFor("busy")).data.reason, "failed", "the caller is sent to a voice message");
  assert.equal(await end(live29f.body.token), 204);
  await sleep(300);
  assert.equal((await callRow(ring29f.data.id)).status, "missed", "and leaving without one is a missed call");
  caller29f.close();
  pass("29b. no audio after answering: a failed hang-up from either side sends the caller to a voice message");

  // 29c. his page's stream drops during a call and comes back with the same tab id: the call goes on
  const tab = crypto.randomUUID();
  const desk2 = sse(`/api/admin/calls/live?tab=${tab}`, { "x-api-key": KEY });
  const sid2 = (await desk2.waitFor("hello")).data.streamId;
  const live29c = await live(phone(), {}, "198.51.100.31");
  const caller29c = sse("/api/call/live/stream", { "x-call-token": live29c.body.token });
  const ring29c = await desk2.waitFor("ring");
  assert.equal((await admin("POST", "/api/admin/calls/live", { action: "answer", callId: ring29c.data.id, streamId: sid2 })).status, 200);
  await caller29c.waitFor("answered");
  desk2.close();
  await sleep(300);
  const desk3 = sse(`/api/admin/calls/live?tab=${tab}`, { "x-api-key": KEY });
  const hello3 = await desk3.waitFor("hello");
  assert.equal(hello3.data.live, ring29c.data.id, "the page is told it's still in the call");
  assert.equal(caller29c.got.filter((g) => g.event === "hangup").length, 0, "the caller heard nothing");
  assert.equal((await admin("POST", "/api/admin/calls/live", { action: "hangup", callId: ring29c.data.id, streamId: hello3.data.streamId })).status, 200, "the new stream has the call");
  assert.equal((await caller29c.waitFor("hangup")).data.reason, "owner");
  const other = sse(`/api/admin/calls/live?tab=not-a-uuid`, { "x-api-key": KEY });
  assert.equal((await other.waitFor("hello")).data.live, null);
  other.close();
  desk3.close();
  caller29c.close();
  pass("29c. his page's stream can drop and come back with the same tab id without ending the call");

  // 30. the assistant can put a caller through only while Mohamed can take it
  const ai30 = await ai("198.51.100.26");
  assert.equal(ai30.body.available, true, "the assistant is still on");
  assert.deepEqual((await post("/api/call/transfer", {}, { "x-call-token": ai30.body.token })).body, { ok: true }, "available");
  // the hand-over rings with the assistant call's token: the name and number typed for it land on
  // the assistant's row too (no second lead: the live call makes one)
  const p30 = phone();
  const live30 = await live(p30, { assistantToken: ai30.body.token }, "198.51.100.27");
  assert.equal(live30.body.available, true, "the hand-over rings");
  const aiRow30 = (await admin("GET", "/api/admin/calls")).body.calls.find((c) => c.kind === "ai" && c.contact === e164(p30));
  assert.ok(aiRow30, "the assistant's row has the number typed for the hand-over");
  assert.equal(aiRow30.name, "متصل لايف");
  assert.equal(aiRow30.leadId, null, "no lead of its own");
  assert.deepEqual((await post("/api/call/transfer", {}, { "x-call-token": ai30.body.token })).body, { ok: false, reason: "busy" }, "in another call");
  // 31. three rings per address an hour (answered busy or not); a token that isn't an open assistant
  //     call's changes nothing and doesn't stop the ring
  const p31 = phone();
  assert.deepEqual((await live(p31, { assistantToken: ai30.body.token }, "198.51.100.28")).body, { available: false }, "busy 1");
  assert.equal(
    (await admin("GET", "/api/admin/calls")).body.calls.filter((c) => c.kind === "ai" && c.contact === e164(p31)).length,
    0,
    "an assistant row that has a number keeps it",
  );
  for (let i = 1; i < 3; i++) {
    const odd = i === 1 ? { assistantToken: "0".repeat(32) } : { assistantToken: 42 };
    const r = await live(phone(), odd, "198.51.100.28");
    assert.deepEqual(r.body, i === 1 ? { available: false } : { error: "invalid" }, `busy ${i + 1}`);
  }
  assert.deepEqual((await live(phone(), {}, "198.51.100.28")).body, { available: false }, "busy 3");
  assert.equal((await live(phone(), {}, "198.51.100.28")).status, 429, "the fourth in an hour");
  const ring30 = await desk.waitFor("ring", 4000, 8);
  assert.equal((await admin("POST", "/api/admin/calls/live", { action: "decline", callId: ring30.data.id })).status, 200);
  await end(live30.body.token);
  await end(ai30.body.token);
  assert.equal((await admin("POST", "/api/admin/calls/live", { action: "dance", callId: id25 })).status, 400, "an unknown action");
  pass("30. transfer_to_mohamed says ok only while he can take the call");
  pass("31. three rings per address an hour");

  // 32. Mohamed closes his admin page: option 2 goes away with it, the switch still on (no device
  //     can ring: this run has no notification keys)
  assert.equal((await options()).owner, true, "still available while his page is open");
  desk.close();
  const gone32 = Date.now();
  while ((await options()).owner !== false) {
    assert.ok(Date.now() - gone32 < 2000, "option 2 is still offered 2 s after his page closed");
    await sleep(100);
  }
  pass(`32. closing the admin's stream takes option 2 away (${Date.now() - gone32} ms)`);
  await admin("POST", "/api/admin/calls/settings", { ownerAvailable: false });
  assert.equal((await options()).owner, false, "off again");

  // 33. a paired phone: a one-time code from the admin, and a token that opens the calls routes only
  const PAIR_IP = "198.51.100.40";
  assert.equal((await pair("ABCD-EFGH", PAIR_IP)).status, 401, "a made-up code");
  const code33 = await admin("POST", "/api/admin/calls/devices");
  assert.equal(code33.status, 200);
  assert.match(code33.body.code, /^[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}$/);
  assert.ok(code33.body.expiresAt > Date.now(), "the code has an expiry");
  const paired = await pair(code33.body.code.toLowerCase().replace("-", ""), PAIR_IP);
  assert.equal(paired.status, 201, `pairing with the code: ${JSON.stringify(paired.body)}`);
  assert.match(paired.body.deviceId, /^[0-9a-f-]{36}$/);
  assert.match(paired.body.token, /^[0-9a-f]{64}$/);
  assert.equal((await pair(code33.body.code, PAIR_IP)).status, 401, "the code works once");
  const tok = paired.body.token;
  assert.equal((await post("/api/app/pair", { code: "x" }, from("198.51.100.41"))).status, 400, "a malformed request");

  // what the token opens
  assert.equal((await device("GET", "/api/admin/calls/settings", tok)).status, 200, "the switches");
  const on33 = await device("POST", "/api/admin/calls/settings", tok, { ownerAvailable: true });
  assert.equal(on33.status, 200);
  assert.equal(on33.body.ownerAvailable, true, "the phone turns live calls on");
  const phoneStream = sse(`/api/admin/calls/live?tab=${paired.body.deviceId}`, { "x-device-token": tok });
  await phoneStream.ready;
  assert.equal(phoneStream.res()?.status, 200, "the calls stream");
  assert.equal((await phoneStream.waitFor("hello")).data.live, null);
  phoneStream.close();

  // and what it doesn't
  for (const p of ["/api/admin/calls", `/api/admin/calls/${id25}/audio`, "/api/admin/leads", "/api/admin/posts", "/api/admin/media", "/api/admin/push", "/api/admin/calls/devices"]) {
    assert.equal((await device("GET", p, tok)).status, 401, `the phone's token can't open ${p}`);
  }
  assert.equal((await device("GET", "/api/admin/calls/settings", "f".repeat(64))).status, 401, "a made-up token");
  assert.equal((await device("GET", "/api/admin/calls/settings", "nope")).status, 401, "a malformed token");

  // the admin's list never shows a token
  const list33 = await admin("GET", "/api/admin/calls/devices");
  assert.equal(list33.status, 200);
  assert.equal(typeof list33.body.fcm, "boolean");
  const row33 = list33.body.devices.find((d) => d.id === paired.body.deviceId);
  assert.ok(row33, "the phone is listed");
  assert.equal(row33.name, "Xiaomi check");
  assert.ok(row33.createdAt && row33.lastSeenAt);
  const raw33 = JSON.stringify(list33.body);
  assert.ok(!raw33.includes("fcmToken") && !raw33.includes(tok) && !raw33.includes("c".repeat(40)), "no token in the list");

  // a new FCM token, then unpairing from the phone
  const moved33 = await device("POST", "/api/app/device", tok, { fcmToken: "h".repeat(40) });
  assert.equal(moved33.status, 200);
  assert.deepEqual(moved33.body, { ok: true, deviceId: paired.body.deviceId });
  assert.deepEqual((await device("DELETE", "/api/app/device", tok)).body, { ok: true });
  assert.equal((await device("GET", "/api/admin/calls/settings", tok)).status, 401, "unpaired: the token stops working");

  // the admin removes a phone
  const code33b = await admin("POST", "/api/admin/calls/devices");
  const second = await pair(code33b.body.code, "198.51.100.42", { fcmToken: "d".repeat(40) });
  assert.equal(second.status, 201);
  assert.deepEqual((await admin("DELETE", `/api/admin/calls/devices?id=${second.body.deviceId}`)).body, { ok: true });
  assert.equal((await device("GET", "/api/admin/calls/settings", second.body.token)).status, 401, "removed: the token stops working");
  assert.equal((await admin("DELETE", `/api/admin/calls/devices?id=${second.body.deviceId}`)).status, 404, "already gone");
  assert.equal((await admin("POST", "/api/admin/calls/devices", undefined, false)).status, 401, "a code needs the admin");
  pass("33. a paired phone's token opens the calls stream and switches, nothing else");

  // 34. pairing tries: five per address in 10 minutes (case 33 used three from this one)
  assert.equal((await pair("ABCD-EFGH", PAIR_IP)).status, 401);
  assert.equal((await pair("ABCD-EFGH", PAIR_IP)).status, 401);
  assert.equal((await pair("ABCD-EFGH", PAIR_IP)).status, 429, "the sixth try is refused");
  pass("34. pairing is limited per address");
  await admin("POST", "/api/admin/calls/settings", { ownerAvailable: false });

  // 14. (run last: it uses up the shared upload limit) many addresses can't flood the disk or Mohamed's phone: 20 voice messages per 10 minutes
  //     from everyone (cases 1, 2, 4, 6, 27 and 29b have counted 7)
  const fromMany = [];
  for (let i = 0; i < 17; i++) {
    const ip = `203.0.113.${10 + i}`;
    const s = await start(phone(), {}, ip);
    assert.equal(s.status, 201, "each address can start");
    fromMany.push(await upload(s.body.token, webm(), "audio/webm", 3, ip));
  }
  assert.deepEqual(fromMany, [...Array(13).fill(201), 429, 429, 429, 429], "the 21st voice message in 10 minutes is 429, from any address");
  pass("14. voice messages from many addresses stop at 20 per 10 minutes");

  // 38. (after 14: its voice messages used up the hour's budget) the budget is one count for every
  //     route: the upload route spent it, and /api/call/options sees it and hides option 2
  const code38 = await admin("POST", "/api/admin/calls/devices");
  const phone38 = await pair(code38.body.code, "198.51.100.60", { fcmToken: "q".repeat(40) });
  assert.equal(phone38.status, 201);
  await admin("POST", "/api/admin/calls/settings", { ownerAvailable: true });
  assert.equal((await options()).owner, false, "a used-up budget hides option 2: the phone would stay quiet");
  await admin("DELETE", `/api/admin/calls/devices?id=${phone38.body.deviceId}`);
  await admin("POST", "/api/admin/calls/settings", { ownerAvailable: false });
  pass("38. the notification budget is shared by every route");

  for (const f of filesUnder(VOICEMAIL_DIR).filter((f) => !before.has(f))) fs.rmSync(f, { force: true });
  console.log(`\nall ${passed} checks passed`);
  fake.close();
  elFake.close();
  fcmFake.close();
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  fake.close();
  process.exit(1);
});

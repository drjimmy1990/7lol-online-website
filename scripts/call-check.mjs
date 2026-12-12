// «كلّمنا» end to end, against a running production build, with a fake n8n on 127.0.0.1:59792.
//
//   Build, then start the site (a fresh process each run: the rate limits live in memory) with
//     DATABASE_URL=<a throwaway Postgres>     (or unset: the JSON files under data/)
//     N8N_CALL_WEBHOOK_URL=http://127.0.0.1:59792/events
//     N8N_WEBHOOK_SECRET=test-secret
//     ADMIN_API_KEY, ADMIN_PASSWORD, SESSION_SECRET   (test values, made with openssl, never echoed)
//     ELEVENLABS_API_BASE=http://127.0.0.1:59793  ELEVENLABS_API_KEY=test-el-key  ELEVENLABS_AGENT_ID=agent_check
//     (the fake ElevenLabs below: no call leaves this machine)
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
  assert.match(csp, /connect-src [^;]*wss:\/\/livekit\.rtc\.elevenlabs\.io/, "the assistant's WebRTC");
  assert.match(csp, /connect-src [^;]*https:\/\/api\.elevenlabs\.io/, "and its API");
  assert.match(csp, /script-src 'self'/, "its worklets come from this site");
  assert.ok(!/script-src [^;]*blob:/.test(csp), "no blob: scripts");
  pass("13. Permissions-Policy allows the mic for this site only, and the CSP allows blob: media, the worker and the assistant's hosts");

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
  assert.deepEqual(settings.body, { aiEnabled: true, ownerAvailable: false, aiConfigured: true });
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
  assert.equal((await contact(a1.body.token, phone())).status, 404, "an ended call takes no card");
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

  for (const f of filesUnder(VOICEMAIL_DIR).filter((f) => !before.has(f))) fs.rmSync(f, { force: true });
  console.log(`\nall ${passed} checks passed`);
  fake.close();
  elFake.close();
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  fake.close();
  process.exit(1);
});

// The site chat end to end, against a running site, with a fake n8n on 127.0.0.1:59790.
//
//   live: start the site with
//     N8N_CHAT_WEBHOOK_URL=http://127.0.0.1:59790/ask
//     N8N_CHAT_EVENTS_WEBHOOK_URL=http://127.0.0.1:59790/events
//     N8N_WEBHOOK_SECRET=test-secret
//   then: node scripts/chat-check.mjs live   (CHAT_BASE, default http://localhost:3013)
//   With CHECK_DATABASE_URL set to the site's DATABASE_URL, it also checks the leads.
//
//   off: start the site without N8N_CHAT_WEBHOOK_URL and N8N_WEBHOOK_SECRET, from this folder, then
//     node scripts/chat-check.mjs off      (CHAT_BASE, default http://localhost:3012)
import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";

const mode = process.argv[2] === "off" ? "off" : "live";
const BASE = process.env.CHAT_BASE || (mode === "off" ? "http://localhost:3012" : "http://localhost:3013");
const SECRET = "test-secret";
const sign = (raw) => `sha256=${crypto.createHmac("sha256", SECRET).update(raw).digest("hex")}`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

let passed = 0;
const pass = (name) => {
  passed++;
  console.log(`ok  ${name}`);
};

async function call(method, p, { token, body, headers = {} } = {}) {
  const res = await fetch(BASE + p, {
    method,
    headers: { "Content-Type": "application/json", ...(token ? { "x-chat-token": token } : {}), ...headers },
    body: body === undefined ? undefined : typeof body === "string" ? body : JSON.stringify(body),
  });
  let j = null;
  try {
    j = await res.json();
  } catch {
    /* no body */
  }
  return { status: res.status, j };
}

function hook(payload, { signature, ts = Date.now() } = {}) {
  const raw = JSON.stringify({ ...payload, ts });
  const headers = signature === null ? {} : { "x-7lol-signature": signature ?? sign(raw) };
  return call("POST", "/api/chat/hook", { body: raw, headers });
}

async function waitFor(fn, ms = 3000) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    const v = fn();
    if (v) return v;
    await sleep(100);
  }
  return fn();
}

/* ───── a fake n8n: the assistant answers once, then hands over; "slow" takes 14 s ───── */

const events = [];
const turns = new Map();
let badSignatures = 0;

function startFake() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      let raw = "";
      req.on("data", (c) => (raw += c));
      req.on("end", async () => {
        if (req.headers["x-7lol-signature"] !== sign(raw)) badSignatures++;
        const body = JSON.parse(raw || "{}");
        res.setHeader("Content-Type", "application/json");
        if (req.url === "/events") {
          events.push(body);
          res.end("{}");
          return;
        }
        if ((body.messages?.at(-1)?.text || "").includes("slow")) await sleep(14_000);
        const n = (turns.get(body.conversation?.id) || 0) + 1;
        turns.set(body.conversation?.id, n);
        if (res.writableEnded || res.destroyed) return;
        res.end(JSON.stringify(n === 1 ? { reply: "رد تجريبي", handoff: false } : { reply: "هوصّلك بمحمد", handoff: true }));
      });
    });
    server.listen(59790, "127.0.0.1", () => resolve(server));
  });
}

async function leadRow(id) {
  if (!process.env.CHECK_DATABASE_URL) return null;
  const { default: pg } = await import("pg");
  const client = new pg.Client({ connectionString: process.env.CHECK_DATABASE_URL });
  await client.connect();
  try {
    const { rows } = await client.query("select track, contact, notes, status from leads where id = $1", [id]);
    return rows[0] ?? null;
  } finally {
    await client.end();
  }
}

async function live() {
  const fake = await startFake();
  try {
    const probe = await call("GET", "/api/chat");
    assert.equal(probe.j?.live, true, "the site is not live: start it with N8N_CHAT_WEBHOOK_URL");

    // 1
    const r1 = await call("POST", "/api/chat", { body: { text: "عايز سيستم حجوزات لعيادة", page: "/lab" } });
    assert.equal(r1.status, 200);
    assert.match(r1.j.token, /^[0-9a-f]{32}$/);
    assert.equal(r1.j.reply, "رد تجريبي");
    assert.equal(r1.j.handoff, false);
    assert.ok(r1.j.replySeq > r1.j.seq, "the reply's seq comes after the visitor's");
    const token = r1.j.token;
    pass("1  the first message gets the assistant's reply");

    // 2
    const r2 = await call("POST", "/api/chat", { token, body: { text: "عيادة أسنان، ٣ دكاترة", page: "/lab" } });
    assert.equal(r2.j.token, token, "same conversation");
    assert.equal(r2.j.handoff, true);
    assert.equal(r2.j.reply, "هوصّلك بمحمد");
    let lastSeq = Math.max(r2.j.seq, r2.j.replySeq);
    pass("2  the second message hands over");

    // 3
    const r3 = await call("POST", "/api/chat/handoff", {
      token,
      body: { name: "تجربة", phone: "01012345678", email: "Test@Example.com", page: "/lab" },
    });
    assert.equal(r3.status, 201);
    assert.equal(r3.j.token, token);
    const handoff = await waitFor(() => events.find((e) => e.event === "chat.handoff"));
    assert.ok(handoff, "n8n got chat.handoff");
    assert.equal(handoff.visitor.phone, "+201012345678");
    assert.equal(handoff.visitor.email, "test@example.com");
    assert.equal(handoff.messages.length, 4);
    const convId = handoff.conversation.id;
    const lead = await leadRow(handoff.leadId);
    if (lead) {
      assert.equal(lead.track, "chat");
      assert.equal(lead.contact, "+201012345678");
      assert.ok(lead.notes.includes("زائر: عايز سيستم حجوزات لعيادة"), "the transcript is in the notes");
      assert.ok(lead.notes.includes("رد آلي: رد تجريبي"));
      assert.ok(lead.notes.endsWith("الإيميل: test@example.com"));
    }
    const bad05 = await call("POST", "/api/chat/handoff", { token, body: { name: "تجربة", phone: "0501234567" } });
    assert.equal(bad05.status, 400);
    assert.equal(bad05.j.reason, "country", "a local Saudi/UAE number asks for the country code");
    pass(`3  the handoff makes a «chat» lead and tells n8n${lead ? " (lead checked in Postgres)" : " (lead not checked: no CHECK_DATABASE_URL)"}`);

    // with Mohamed now: a message goes to him, not to the assistant
    const r3b = await call("POST", "/api/chat", { token, body: { text: "تمام، مستني", page: "/lab" } });
    assert.equal(r3b.j.status, "human");
    assert.equal(r3b.j.reply, undefined);
    lastSeq = Math.max(lastSeq, r3b.j.seq);
    const fwd = await waitFor(() => events.find((e) => e.event === "chat.message"));
    assert.equal(fwd?.message?.text, "تمام، مستني");
    assert.equal(turns.get(convId), 2, "the assistant isn't asked once Mohamed has it");
    pass("3b a message after the handoff goes to Mohamed as chat.message");

    // 4
    const tg = 100_000 + Math.floor(Math.random() * 1_000_000_000);
    assert.equal((await hook({ action: "link", conversationId: convId, telegramMessageId: tg })).status, 200);
    assert.equal((await hook({ action: "link", conversationId: convId, telegramMessageId: tg + 1, messageId: fwd.message.id })).status, 200);
    const reply = await hook({ action: "reply", replyTo: tg, text: "أهلاً، أنا محمد. ابعتلي تفاصيل أكتر" });
    assert.equal(reply.status, 200);
    const fresh = await call("GET", `/api/chat?after=${lastSeq}`, { token });
    assert.equal(fresh.j.status, "human");
    assert.deepEqual(
      fresh.j.messages.map((m) => [m.sender, m.text]),
      [["human", "أهلاً، أنا محمد. ابعتلي تفاصيل أكتر"]],
      "after the widget's cursor: only Mohamed's reply, nothing twice",
    );
    const viaForward = await hook({ action: "reply", replyTo: tg + 1, text: "وصلتني" });
    assert.equal(viaForward.status, 200, "a reply to a forwarded message finds the conversation too");
    assert.equal((await hook({ action: "reply", replyTo: tg + 7, text: "x" })).status, 404);
    const restored = await call("GET", "/api/chat", { token });
    assert.equal(restored.j.messages.length, 7, "a reload gets the whole conversation back");
    assert.equal(restored.j.messages.filter((m) => m.text === "رد تجريبي").length, 1);
    pass("4  a signed link and reply reach the visitor as «محمد»");

    // 5
    assert.equal((await hook({ action: "close", replyTo: tg })).status, 200);
    assert.equal((await call("GET", "/api/chat", { token })).j.status, "closed");
    const closedLead = await leadRow(handoff.leadId);
    if (closedLead) assert.equal(closedLead.status, "contacted");
    pass(`5  close ends the conversation${closedLead ? " and the lead is «contacted»" : ""}`);

    // 6
    const body = { action: "reply", replyTo: tg, text: "مزوّر" };
    assert.equal((await hook(body, { signature: null })).status, 401, "unsigned");
    assert.equal((await hook(body, { signature: "sha256=" + "0".repeat(64) })).status, 401, "badly signed");
    assert.equal((await hook(body, { ts: Date.now() - 6 * 60 * 1000 })).status, 401, "stale");
    assert.equal((await hook(body, { ts: Date.now() + 6 * 60 * 1000 })).status, 401, "from the future");
    const once = { action: "reply", replyTo: tg, text: "مرة واحدة بس" };
    const onceTs = Date.now();
    assert.equal((await hook(once, { ts: onceTs })).status, 200, "a signed call works the first time");
    assert.equal((await hook(once, { ts: onceTs })).status, 401, "the same signed call sent again is refused");
    const after6 = await call("GET", "/api/chat", { token });
    assert.ok(!after6.j.messages.some((m) => m.text === "مزوّر"), "none of them changed anything");
    assert.equal(after6.j.messages.filter((m) => m.text === "مرة واحدة بس").length, 1, "the replay added nothing");
    assert.equal((await call("GET", "/api/chat", { token: "f".repeat(32) })).status, 404, "an unknown token");
    pass("6  unsigned, badly signed, stale and replayed hook calls get 401");

    // 7
    const t0 = Date.now();
    const slow = await call("POST", "/api/chat", { body: { text: "slow please", page: "/" } });
    const took = (Date.now() - t0) / 1000;
    assert.equal(slow.j.fallback, true);
    assert.equal(slow.j.handoff, true);
    assert.ok(took > 10 && took < 14, `gave up after ${took.toFixed(1)} s`);
    pass(`7  a slow assistant gives the contact card after ${took.toFixed(1)} s`);

    assert.equal(badSignatures, 0, "every call to n8n was signed");
    pass("   every call the site made to n8n was signed");
  } finally {
    fake.close();
  }
}

async function off() {
  const file = path.join(process.cwd(), "data", "chat-store.json");
  const before = fs.existsSync(file) ? fs.statSync(file).mtimeMs : null;
  assert.deepEqual((await call("GET", "/api/chat")).j, { live: false });
  const post = await call("POST", "/api/chat", { body: { text: "سؤال وهو مقفول", page: "/" } });
  assert.equal(post.status, 200);
  assert.deepEqual(post.j, { live: false });
  const after = fs.existsSync(file) ? fs.statSync(file).mtimeMs : null;
  assert.equal(after, before, "nothing was stored");
  pass("8  off: GET and POST say { live: false } and nothing is stored");
  const leads = path.join(process.cwd(), "data", "cms-store.json");
  const leadCount = () => (fs.existsSync(leads) ? JSON.parse(fs.readFileSync(leads, "utf8")).leads?.length ?? 0 : 0);
  const n0 = leadCount();
  const ho = await call("POST", "/api/chat/handoff", { body: { name: "تجربة", phone: "01012345678", page: "/" } });
  assert.equal(ho.status, 409);
  assert.deepEqual(ho.j, { live: false });
  assert.equal(leadCount(), n0, "no lead");
  assert.equal(fs.existsSync(file) ? fs.statSync(file).mtimeMs : null, before, "no conversation");
  pass("8c off: a handoff is refused and nothing is stored");
  const raw = JSON.stringify({ action: "close", conversationId: crypto.randomUUID(), ts: Date.now() });
  const h = await call("POST", "/api/chat/hook", { body: raw, headers: { "x-7lol-signature": sign(raw) } });
  assert.equal(h.status, 401);
  pass("8b off: with no secret set, even a well-signed hook call gets 401");
}

try {
  await (mode === "off" ? off() : live());
  console.log(`chat-check ${mode}: ${passed} passed`);
} catch (err) {
  console.error(`chat-check ${mode}: FAILED after ${passed} passed`);
  console.error(err);
  process.exitCode = 1;
}

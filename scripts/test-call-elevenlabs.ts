// npx tsx scripts/test-call-elevenlabs.ts
// The server's two calls to ElevenLabs, against a fake API on this machine: nothing leaves it.
import assert from "node:assert/strict";
import http from "node:http";
import type { AddressInfo } from "node:net";

const KEY = "test-key-never-printed-0123456789";
const AGENT = "agent_test_123";

interface Seen {
  method: string;
  url: string;
  key: string | undefined;
}
const seen: Seen[] = [];
// what the fake answers next, by path
let tokenReply: { status: number; body: unknown } = { status: 200, body: { token: "lk-token", conversation_id: "conv_abc" } };
const conversations: Record<string, { status: number; body: unknown }> = {};

const fake = http.createServer((req, res) => {
  seen.push({ method: req.method || "", url: req.url || "", key: req.headers["xi-api-key"] as string | undefined });
  const url = new URL(req.url || "/", "http://x");
  let reply: { status: number; body: unknown } = { status: 404, body: { detail: { status: "not_found" } } };
  if (url.pathname === "/v1/convai/conversation/token") reply = tokenReply;
  const m = /^\/v1\/convai\/conversations\/([^/]+)$/.exec(url.pathname);
  if (m && conversations[m[1]]) reply = conversations[m[1]];
  res.writeHead(reply.status, { "Content-Type": "application/json" });
  res.end(JSON.stringify(reply.body));
});

const done = (id: string, extra: Record<string, unknown> = {}) => ({
  agent_id: AGENT,
  conversation_id: id,
  status: "done",
  transcript: [
    { role: "agent", message: "أهلاً، أنا المساعد الآلي بتاع حلول أونلاين.", time_in_call_secs: 0 },
    { role: "user", message: "عايز سيستم حجوزات لصالون", time_in_call_secs: 4 },
    { role: "agent", message: null, time_in_call_secs: 6 },
  ],
  metadata: { call_duration_secs: 95, start_time_unix_secs: 1797000000 },
  analysis: {
    transcript_summary: "الزائر عايز سيستم حجوزات لصالون في الرياض.",
    data_collection_results: {
      topic: { data_collection_id: "topic", value: "project", rationale: "" },
      project_summary: { data_collection_id: "project_summary", value: "حجوزات أونلاين لصالون", rationale: "" },
    },
  },
  ...extra,
});

async function main() {
  await new Promise<void>((r) => fake.listen(0, "127.0.0.1", r));
  const port = (fake.address() as AddressInfo).port;
  process.env.ELEVENLABS_API_BASE = `http://127.0.0.1:${port}`;
  process.env.ELEVENLABS_API_KEY = KEY;
  delete process.env.ELEVENLABS_AGENT_ID;

  // everything printed while the module runs, to check the key never shows up
  const printed: string[] = [];
  for (const k of ["log", "warn", "error"] as const) {
    const orig = console[k];
    console[k] = (...args: unknown[]) => {
      printed.push(args.map(String).join(" "));
      orig(...args);
    };
  }

  const el = await import("../src/lib/call/elevenlabs");

  // no agent yet: nothing is asked
  assert.equal(el.aiConfigured(), false, "a key without an agent isn't enough");
  assert.deepEqual(await el.mintConversationToken(), { ok: false, reason: "unconfigured" });
  assert.equal(seen.length, 0, "nothing was sent");

  process.env.ELEVENLABS_AGENT_ID = AGENT;
  assert.equal(el.aiConfigured(), true);

  // the token for one call, with the conversation id that comes with it
  const t = await el.mintConversationToken();
  assert.deepEqual(t, { ok: true, token: "lk-token", conversationId: "conv_abc" });
  assert.equal(seen[0].method, "GET");
  assert.equal(new URL(seen[0].url, "http://x").searchParams.get("agent_id"), AGENT, "for our agent");
  assert.equal(seen[0].key, KEY, "with the key in its header");

  // refused: no minutes left, too many at once, or an answer without the two strings
  tokenReply = { status: 402, body: { detail: { status: "insufficient_credits" } } };
  assert.deepEqual(await el.mintConversationToken(), { ok: false, reason: "refused" });
  tokenReply = { status: 429, body: { detail: { status: "concurrent_limit_exceeded" } } };
  assert.deepEqual(await el.mintConversationToken(), { ok: false, reason: "refused" });
  tokenReply = { status: 200, body: {} };
  assert.deepEqual(await el.mintConversationToken(), { ok: false, reason: "refused" }, "no token");

  // the real answer may carry the token alone (the SDK reads only that): the conversation id is in
  // the LiveKit token's room name, as the SDK finds it; without one the call still goes, unsummarised
  const b64 = (o: unknown) => Buffer.from(JSON.stringify(o)).toString("base64url");
  const jwt = (room: string) => `${b64({ alg: "HS256" })}.${b64({ video: { room, roomJoin: true }, sub: "u" })}.sig`;
  tokenReply = { status: 200, body: { token: jwt("room_conv_xyz789_eu") } };
  assert.deepEqual(await el.mintConversationToken(), { ok: true, token: jwt("room_conv_xyz789_eu"), conversationId: "conv_xyz789" });
  tokenReply = { status: 200, body: { token: jwt("some-room") } };
  assert.deepEqual(await el.mintConversationToken(), { ok: true, token: jwt("some-room"), conversationId: null }, "no id: the call goes on");
  tokenReply = { status: 200, body: { token: "not-a-jwt" } };
  assert.deepEqual(await el.mintConversationToken(), { ok: true, token: "not-a-jwt", conversationId: null });
  tokenReply = { status: 200, body: { token: "lk-token", conversation_id: "bad id!" } };
  assert.deepEqual(await el.mintConversationToken(), { ok: true, token: "lk-token", conversationId: null }, "an odd id isn't kept");
  tokenReply = { status: 200, body: { token: "lk-token", conversation_id: "conv_abc" } };

  // a finished conversation, mapped field by field
  conversations.conv_done = { status: 200, body: done("conv_done") };
  const c = await el.fetchConversation("conv_done");
  assert.ok(c, "found");
  assert.equal(c.ready, true);
  assert.equal(c.summary, "الزائر عايز سيستم حجوزات لصالون في الرياض.");
  assert.equal(c.topic, "project");
  assert.equal(c.projectSummary, "حجوزات أونلاين لصالون");
  assert.equal(c.seconds, 95);
  assert.equal(c.transcript, "المساعد: أهلاً، أنا المساعد الآلي بتاع حلول أونلاين.\nالزائر: عايز سيستم حجوزات لصالون", "one line a turn, empty turns left out");

  assert.equal(c.heardName, "", "no name said");
  assert.equal(c.heardPhone, "", "no number said");

  // the Arabic summary wins over ElevenLabs' own (English) one; the name and number said on the call
  conversations.conv_ar = {
    status: 200,
    body: done("conv_ar", {
      analysis: {
        transcript_summary: "The user wants a booking system.",
        data_collection_results: {
          summary_ar: { value: "  منى عايزة سيستم حجوزات لصالونها.  " },
          caller_name: { value: " منى " },
          caller_phone: { value: "0101 234 5678" },
        },
      },
    }),
  };
  const ar = await el.fetchConversation("conv_ar");
  assert.equal(ar?.summary, "منى عايزة سيستم حجوزات لصالونها.", "the Arabic summary, trimmed");
  assert.equal(ar?.heardName, "منى");
  assert.equal(ar?.heardPhone, "0101 234 5678", "as said: the summary step checks it");
  // an empty Arabic summary falls back; placeholders for "nothing said" are nothing
  conversations.conv_none = {
    status: 200,
    body: done("conv_none", {
      analysis: {
        transcript_summary: "The user asked about prices.",
        data_collection_results: {
          summary_ar: { value: "" },
          caller_name: { value: "null" },
          caller_phone: { value: "غير معروف" },
        },
      },
    }),
  };
  const none = await el.fetchConversation("conv_none");
  assert.equal(none?.summary, "The user asked about prices.", "no Arabic summary: ElevenLabs' own");
  assert.equal(none?.heardName, "", "\"null\" is no name");
  assert.equal(none?.heardPhone, "", "\"غير معروف\" is no number");
  conversations.conv_long = {
    status: 200,
    body: done("conv_long", { analysis: { data_collection_results: { caller_name: { value: "م".repeat(300) }, caller_phone: { value: 1234 } } } }),
  };
  const lng = await el.fetchConversation("conv_long");
  assert.equal(lng?.heardName.length, 80, "a name is cut to 80");
  assert.equal(lng?.heardPhone, "", "a number that isn't text is dropped");

  // a failed one is ready too; one still being analysed isn't
  conversations.conv_failed = { status: 200, body: { ...done("conv_failed"), status: "failed", analysis: null } };
  const f = await el.fetchConversation("conv_failed");
  assert.equal(f?.ready, true);
  assert.equal(f?.summary, "", "no analysis, no summary");
  assert.equal(f?.topic, null);
  conversations.conv_busy = { status: 200, body: { ...done("conv_busy"), status: "processing" } };
  assert.equal((await el.fetchConversation("conv_busy"))?.ready, false, "still processing");

  // a topic outside the three is dropped; a long transcript is cut
  const long = Array.from({ length: 400 }, (_, i) => ({ role: i % 2 ? "user" : "agent", message: "كلام ".repeat(10), time_in_call_secs: i }));
  conversations.conv_odd = {
    status: 200,
    body: done("conv_odd", { transcript: long, analysis: { transcript_summary: "x", data_collection_results: { topic: { value: "<script>" } } } }),
  };
  const odd = await el.fetchConversation("conv_odd");
  assert.equal(odd?.topic, null, "an unknown topic is dropped");
  assert.ok(odd && odd.transcript.length <= 8000, "the transcript stays under 8000 characters");

  // another agent's conversation, a missing one, or a malformed id: nothing
  conversations.conv_other = { status: 200, body: { ...done("conv_other"), agent_id: "agent_someone_else" } };
  assert.equal(await el.fetchConversation("conv_other"), null, "not ours");
  assert.equal(await el.fetchConversation("conv_missing"), null, "404");
  const before = seen.length;
  assert.equal(await el.fetchConversation("../agents/x"), null, "a path is not an id");
  assert.equal(seen.length, before, "and isn't sent");

  // the network down
  process.env.ELEVENLABS_API_BASE = "http://127.0.0.1:1";
  assert.deepEqual(await el.mintConversationToken(), { ok: false, reason: "network" });
  assert.equal(await el.fetchConversation("conv_done"), null);

  assert.ok(!printed.some((p) => p.includes(KEY)), "the key is never printed");
  console.log("call elevenlabs: all checks passed");
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

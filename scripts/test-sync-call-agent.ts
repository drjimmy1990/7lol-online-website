// npx tsx scripts/test-sync-call-agent.ts
// Runs scripts/sync-call-agent.ts against a fake ElevenLabs on this machine: nothing leaves it.
/* eslint-disable @typescript-eslint/no-explicit-any -- the fake API reads and asserts on free-form JSON bodies */
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import http from "node:http";
import type { AddressInfo } from "node:net";
import path from "node:path";

const KEY = "sk_test_key_never_printed_987654321";
const VOICE = "voice_test_abc";

interface Req {
  method: string;
  path: string;
  key: string | undefined;
  body: any;
}
const reqs: Req[] = [];
const tools = new Map<string, any>(); // id → tool_config
let nextTool = 1;
const agents = new Map<string, any>(); // id → its settings, as ElevenLabs keeps them
// what ElevenLabs does to the settings it keeps (a field it ignores or renames, say)
let keep: (a: any) => void = () => {};

const fake = http.createServer((req, res) => {
  let raw = "";
  req.on("data", (c) => (raw += c));
  req.on("end", () => {
    const p = new URL(req.url || "/", "http://x").pathname;
    const body = raw ? JSON.parse(raw) : null;
    reqs.push({ method: req.method || "", path: p, key: req.headers["xi-api-key"] as string | undefined, body });
    const send = (status: number, b: unknown) => {
      res.writeHead(status, { "Content-Type": "application/json" });
      res.end(JSON.stringify(b));
    };
    if (req.method === "GET" && p === "/v1/convai/tools") return send(200, { tools: [...tools].map(([id, tool_config]) => ({ id, tool_config })) });
    if (req.method === "POST" && p === "/v1/convai/tools") {
      const id = `tool_${nextTool++}`;
      tools.set(id, body.tool_config);
      return send(200, { id, tool_config: body.tool_config });
    }
    const t = /^\/v1\/convai\/tools\/([^/]+)$/.exec(p);
    if (req.method === "PATCH" && t && tools.has(t[1])) {
      tools.set(t[1], body.tool_config);
      return send(200, { id: t[1], tool_config: body.tool_config });
    }
    if (req.method === "POST" && p === "/v1/convai/agents/create") {
      const kept = structuredClone(body);
      keep(kept);
      agents.set("agent_new_1", kept);
      return send(200, { agent_id: "agent_new_1" });
    }
    if (req.method === "PATCH" && p === "/v1/convai/agents/agent_new_1") {
      const kept = structuredClone(body);
      keep(kept);
      agents.set("agent_new_1", kept);
      return send(200, { agent_id: "agent_new_1" });
    }
    if (req.method === "GET" && p === "/v1/convai/agents/agent_new_1" && agents.has("agent_new_1")) {
      return send(200, { agent_id: "agent_new_1", ...agents.get("agent_new_1") });
    }
    send(404, { detail: { status: "not_found", message: `secret detail ${KEY}` } });
  });
});

const script = path.join(__dirname, "sync-call-agent.ts");
// async: the fake API runs in this process, so it has to keep answering while the script runs
function run(args: string[], env: Record<string, string | undefined>): Promise<{ code: number | null; out: string }> {
  return new Promise((resolve) => {
    const child = spawn(process.execPath, ["--import", "tsx", script, ...args], { env: { ...process.env, ...env } });
    let out = "";
    child.stdout.on("data", (c) => (out += c));
    child.stderr.on("data", (c) => (out += c));
    const timer = setTimeout(() => child.kill(), 60_000);
    child.on("close", (code) => {
      clearTimeout(timer);
      resolve({ code, out });
    });
  });
}

/** every leaf of an object, with its path */
function leaves(o: any, at = ""): [string, unknown][] {
  if (o === null || typeof o !== "object") return [[at, o]];
  return Object.entries(o).flatMap(([k, v]) => leaves(v, at ? `${at}.${k}` : k));
}

async function main() {
  await new Promise<void>((r) => fake.listen(0, "127.0.0.1", r));
  const base = `http://127.0.0.1:${(fake.address() as AddressInfo).port}`;
  const env = { ELEVENLABS_API_BASE: base, ELEVENLABS_API_KEY: KEY, ELEVENLABS_VOICE_ID: VOICE, ELEVENLABS_AGENT_ID: "" };

  // a dry run says what it would send, and sends nothing
  const dry = await run(["--dry-run"], env);
  assert.equal(dry.code, 0, dry.out);
  assert.equal(reqs.length, 0, "a dry run makes no request");
  assert.match(dry.out, /show_contact_form/);
  assert.ok(!dry.out.includes(KEY), "the key isn't printed");

  // first run: the two tools and the agent are created
  const first = await run([], env);
  assert.equal(first.code, 0, first.out);
  assert.match(first.out, /agent_id=agent_new_1/);
  assert.ok(!first.out.includes(KEY), "the key isn't printed");
  assert.ok(reqs.every((r) => r.key === KEY), "every request carries the key");
  const created = reqs.filter((r) => r.method === "POST" && r.path === "/v1/convai/tools");
  assert.deepEqual(created.map((r) => r.body.tool_config.name).sort(), ["show_contact_form", "transfer_to_mohamed"]);
  for (const r of created) {
    assert.equal(r.body.tool_config.type, "client");
    assert.equal(r.body.tool_config.expects_response, true);
  }
  const form = created.find((r) => r.body.tool_config.name === "show_contact_form")!.body.tool_config;
  assert.equal(form.response_timeout_secs, 120, "the visitor has two minutes to fill the card");

  const agentReq = reqs.find((r) => r.path === "/v1/convai/agents/create");
  assert.ok(agentReq, "the agent is created");
  const a = agentReq.body;
  const cc = a.conversation_config;
  const ps = a.platform_settings;

  assert.equal(ps.auth.enable_auth, true, "no call without our token");
  const ov = leaves(ps.overrides);
  assert.ok(ov.length >= 5, "the overrides are spelled out");
  assert.ok(ov.every(([, v]) => v === false), `every override is off: ${ov.filter(([, v]) => v !== false).map(([k]) => k)}`);
  assert.deepEqual(ps.call_limits, { agent_concurrency_limit: 2, daily_limit: 4, bursting_enabled: false });
  assert.deepEqual(ps.queueing_config, { enabled: true, wait_timeout_seconds: 15 });
  assert.equal(ps.privacy.record_voice, false, "the call's audio isn't kept");
  assert.equal(ps.privacy.retention_days, 30);
  assert.equal(ps.privacy.zero_retention_mode, false, "the summary must stay readable");
  assert.deepEqual(Object.keys(ps.data_collection).sort(), ["caller_name", "caller_phone", "project_summary", "summary_ar", "topic"]);
  assert.deepEqual(ps.data_collection.topic.enum, ["project", "question", "other"]);
  for (const k of ["project_summary", "summary_ar", "caller_name", "caller_phone"]) {
    assert.equal(ps.data_collection[k].type, "string", `${k} is text`);
    assert.ok(ps.data_collection[k].description.length > 20, `${k} says what to fill`);
  }
  assert.match(ps.data_collection.summary_ar.description, /بالعربي/, "the summary is asked for in Arabic");

  assert.equal(cc.conversation.max_duration_seconds, 240);
  assert.equal(cc.tts.voice_id, VOICE);
  assert.equal(cc.tts.model_id, "eleven_v4_turbo");
  assert.equal(cc.agent.language, "ar");
  assert.equal(cc.agent.prompt.llm, "gemini-2.5-flash");
  assert.equal(cc.agent.prompt.built_in_tools.end_call.params.system_tool_type, "end_call");
  assert.deepEqual([...cc.agent.prompt.tool_ids].sort(), [...tools.keys()].sort(), "the agent uses the two tools");
  assert.ok(!("tools" in cc.agent.prompt), "no inline tools (deprecated)");

  const text = JSON.stringify(a);
  assert.ok(!text.includes("{{"), "nothing in it can be filled from the browser");
  assert.match(cc.agent.first_message, /مساعد آلي|المساعد الآلي/, "the first line says it's an automated assistant");
  assert.match(cc.agent.prompt.prompt, /محمد/);
  assert.match(cc.agent.prompt.prompt, /اسمك إيه/, "it asks the visitor's name, so the call shows who it was");
  assert.ok(!/\d[\d,.]*\s*(ريال|جنيه|درهم|\$)/.test(cc.agent.prompt.prompt), "no prices in the instructions");
  assert.match(cc.agent.prompt.prompt, /صالون بيحجز لوحده/, "the projects are in it");

  // second run, with the agent's id: the same tools and the agent are updated, nothing new made
  reqs.length = 0;
  const second = await run([], { ...env, ELEVENLABS_AGENT_ID: "agent_new_1" });
  assert.equal(second.code, 0, second.out);
  assert.match(second.out, /agent_id=agent_new_1/);
  assert.equal(reqs.filter((r) => r.method === "POST").length, 0, "nothing created the second time");
  assert.equal(reqs.filter((r) => r.method === "PATCH" && r.path.startsWith("/v1/convai/tools/")).length, 2, "both tools updated");
  assert.ok(reqs.some((r) => r.method === "PATCH" && r.path === "/v1/convai/agents/agent_new_1"), "the agent updated");

  // the agent is read back after each run: the limits are checked as ElevenLabs kept them
  assert.ok(reqs.some((r) => r.method === "GET" && r.path === "/v1/convai/agents/agent_new_1"), "read back");
  const withAgent = { ...env, ELEVENLABS_AGENT_ID: "agent_new_1" };
  keep = (k) => {
    k.platform_settings.call_limits.daily_limit = 100;
  };
  const ignored = await run([], withAgent);
  assert.notEqual(ignored.code, 0, "a limit ElevenLabs didn't keep stops the sync");
  assert.match(ignored.out, /agent_id=agent_new_1/, "the id is still printed");
  assert.match(ignored.out, /daily_limit/, "naming the field");
  assert.ok(!ignored.out.includes(KEY), "no key");
  for (const [field, change] of [
    ["enable_auth", (k: any) => delete k.platform_settings.auth],
    ["bursting_enabled", (k: any) => (k.platform_settings.call_limits.bursting_enabled = true)],
    ["record_voice", (k: any) => (k.platform_settings.privacy.record_voice = true)],
    ["max_duration_seconds", (k: any) => (k.conversation_config.conversation.max_duration_seconds = 600)],
    ["overrides", (k: any) => (k.platform_settings.overrides.conversation_config_override.agent.prompt.prompt = true)],
  ] as const) {
    keep = change;
    const r = await run([], withAgent);
    assert.notEqual(r.code, 0, `${field} not kept`);
    assert.match(r.out, new RegExp(field), `names ${field}`);
  }
  keep = () => {};
  assert.equal((await run([], withAgent)).code, 0, "kept as sent: fine");

  // a refusal: the status is printed, never the body or the key
  const bad = await run([], { ...env, ELEVENLABS_AGENT_ID: "agent_missing" });
  assert.notEqual(bad.code, 0);
  assert.match(bad.out, /404/);
  assert.ok(!bad.out.includes(KEY) && !bad.out.includes("secret detail"), "no body, no key");

  // without a voice or a key it stops before sending anything
  reqs.length = 0;
  assert.notEqual((await run([], { ...env, ELEVENLABS_VOICE_ID: "" })).code, 0);
  assert.notEqual((await run([], { ...env, ELEVENLABS_API_KEY: "" })).code, 0);
  assert.equal(reqs.length, 0);

  console.log("sync call agent: all checks passed");
  fake.close();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

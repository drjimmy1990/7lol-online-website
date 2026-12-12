// npx tsx scripts/test-call-summary.ts
// The assistant's summary after a call, from a fake ElevenLabs on this machine, into the JSON stores
// in a temporary folder.
import assert from "node:assert/strict";
import fs from "node:fs";
import http from "node:http";
import type { AddressInfo } from "node:net";
import os from "node:os";
import path from "node:path";

process.chdir(fs.mkdtempSync(path.join(os.tmpdir(), "call-summary-")));
for (const k of ["DATABASE_URL", "VAPID_PUBLIC_KEY", "VAPID_PRIVATE_KEY", "N8N_CALL_WEBHOOK_URL", "N8N_LEAD_WEBHOOK_URL"]) delete process.env[k];

const AGENT = "agent_sum";
const convs = new Map<string, unknown>();
let asked = 0;
const fake = http.createServer((req, res) => {
  asked++;
  const m = /^\/v1\/convai\/conversations\/([^/?]+)/.exec(req.url || "");
  const body = m ? convs.get(m[1]) : undefined;
  res.writeHead(body ? 200 : 404, { "Content-Type": "application/json" });
  res.end(JSON.stringify(body ?? { detail: { status: "not_found" } }));
});
const conv = (status: string) => ({
  agent_id: AGENT,
  status,
  transcript: [{ role: "user", message: "عايز موقع", time_in_call_secs: 1 }],
  metadata: { call_duration_secs: 40 },
  analysis: status === "done" ? { transcript_summary: "عايز موقع لمطعم", data_collection_results: { topic: { value: "project" } } } : null,
});

async function main() {
  await new Promise<void>((r) => fake.listen(0, "127.0.0.1", r));
  process.env.ELEVENLABS_API_BASE = `http://127.0.0.1:${(fake.address() as AddressInfo).port}`;
  process.env.ELEVENLABS_API_KEY = "k";
  process.env.ELEVENLABS_AGENT_ID = AGENT;

  const store = await import("../src/lib/call/store");
  const { collectSummary, collectPendingSummaries } = await import("../src/lib/call/summary");
  const { recordOutcome } = await import("../src/lib/call/outcome");
  const { listLeads } = await import("../src/lib/cms/repository");

  const open = async (id: string) => {
    const { call } = await store.createCall({ kind: "ai", page: "/", name: "", contact: "", email: "", providerConversationId: id });
    return call;
  };

  // 1. still being analysed: nothing saved, still waiting
  const a = await open("conv_a");
  await store.finishCall(a.id, ["started"], "completed");
  convs.set("conv_a", conv("processing"));
  assert.equal(await collectSummary(a.id), "pending");
  assert.equal((await store.findCall(a.id))?.aiSummary, null, "nothing yet");

  // 2. ready, with a lead: saved on the call, added to the lead once even when asked twice at once
  const withCard = await store.setCallContact(a.id, { name: "منى", contact: "+201012345678", email: "" });
  assert.equal(withCard, null, "an ended call takes no card");
  const b = await open("conv_b");
  const carded = await store.setCallContact(b.id, { name: "منى", contact: "+201087654321", email: "" });
  await recordOutcome(carded!, "ai");
  await store.finishCall(b.id, ["started"], "completed");
  convs.set("conv_b", conv("done"));
  const results = await Promise.all([collectSummary(b.id), collectSummary(b.id)]);
  assert.ok(results.includes("saved"), "one of them saves it");
  const saved = await store.findCall(b.id);
  assert.equal(saved?.aiSummary, "عايز موقع لمطعم");
  assert.equal(saved?.aiTopic, "project");
  assert.equal(saved?.durationSeconds, 40);
  const lead = (await listLeads()).find((l) => l.id === saved?.leadId);
  assert.equal(lead?.notes.split("ملخص المساعد").length, 2, "added to the lead once");
  assert.equal(await collectSummary(b.id), "skipped", "done is done");

  // 3. a token that never became a conversation: given up after two hours, not asked about forever
  const c = await open("conv_never");
  await store.finishCall(c.id, ["started"], "completed");
  assert.equal(await collectSummary(c.id), "pending", "at first it may still come");
  assert.equal(await collectSummary(c.id, Date.now() + 3 * 60 * 60 * 1000), "saved", "after two hours it's given up");
  assert.equal((await store.findCall(c.id))?.aiSummary, "", "marked done, empty");

  // 4. newest first: a pile of old calls can't keep a new one waiting
  const olds = [];
  for (let i = 0; i < 6; i++) {
    const o = await open(`conv_old_${i}`);
    await store.finishCall(o.id, ["started"], "completed");
    olds.push(o);
  }
  const fresh = await open("conv_fresh");
  await store.finishCall(fresh.id, ["started"], "completed");
  convs.set("conv_fresh", conv("done"));
  asked = 0;
  await collectPendingSummaries();
  assert.equal((await store.findCall(fresh.id))?.aiSummary, "عايز موقع لمطعم", "the newest one is fetched first");
  assert.ok(asked <= 5, "at most 5 a pass");

  // 5. no card: the name and number said on the call are kept apart from the card's, and make no lead;
  //    the Arabic summary and the transcript are kept
  const d = await open("conv_said");
  await store.finishCall(d.id, ["started"], "completed");
  convs.set("conv_said", {
    ...conv("done"),
    analysis: {
      transcript_summary: "The caller wants a website.",
      data_collection_results: {
        topic: { value: "project" },
        summary_ar: { value: "كريم عايز موقع لمطعمه." },
        caller_name: { value: "كريم" },
        caller_phone: { value: "0101 234 5678" },
      },
    },
  });
  assert.equal(await collectSummary(d.id), "saved");
  const said = await store.findCall(d.id);
  assert.equal(said?.aiSummary, "كريم عايز موقع لمطعمه.", "the Arabic summary");
  assert.equal(said?.heardName, "كريم");
  assert.equal(said?.heardContact, "+201012345678", "the number said, as a WhatsApp number");
  assert.equal(said?.name, "", "the card's name stays empty");
  assert.equal(said?.contact, "", "the card's number stays empty");
  assert.equal(said?.leadId, null, "what was said makes no lead");
  assert.equal(said?.aiTranscript, "الزائر: عايز موقع", "the transcript is kept");

  // a number that isn't one is left out; the name stays
  const e = await open("conv_badnum");
  await store.finishCall(e.id, ["started"], "completed");
  convs.set("conv_badnum", {
    ...conv("done"),
    analysis: { transcript_summary: "x", data_collection_results: { caller_name: { value: "سارة" }, caller_phone: { value: "123" } } },
  });
  await collectSummary(e.id);
  const bad = await store.findCall(e.id);
  assert.equal(bad?.heardName, "سارة");
  assert.equal(bad?.heardContact, "", "not a phone number: left out");

  console.log("call summary: all checks passed");
  fake.close();
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

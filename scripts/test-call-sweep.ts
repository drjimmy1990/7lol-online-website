// npx tsx scripts/test-call-sweep.ts             (the JSON files, in a temporary folder)
// DATABASE_URL=postgresql://… npx tsx scripts/test-call-sweep.ts   (Postgres)
import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

// the JSON stores live under the working folder, so run where they can't touch the real data
process.chdir(fs.mkdtempSync(path.join(os.tmpdir(), "call-sweep-")));
// no push keys and no n8n: what the sweep sends stays on this machine
for (const k of ["VAPID_PUBLIC_KEY", "VAPID_PRIVATE_KEY", "N8N_CALL_WEBHOOK_URL", "N8N_LEAD_WEBHOOK_URL"]) delete process.env[k];

async function main() {
  const store = await import("../src/lib/call/store");
  const { listLeads } = await import("../src/lib/cms/repository");
  const { sweepStaleCalls, STALE_MS } = await import("../src/lib/call/sweep");
  const driver = process.env.DATABASE_URL ? "postgres" : "json";

  const contact = `+2010${String(crypto.randomInt(0, 1e8)).padStart(8, "0")}`;
  const { call } = await store.createCall({ kind: "voicemail", page: "/sweep", name: "تجربة الكنس", contact, email: "" });
  const { call: sent } = await store.createCall({ kind: "voicemail", page: "/sweep", name: "وصلت", contact, email: "" });
  await store.finishCall(sent.id, ["started"], "completed", { voicemailPath: "2026/12/x.webm", voicemailMime: "audio/webm", voicemailSeconds: 3 });

  // 1. a call that just started is left open: the visitor may still be recording
  await sweepStaleCalls(new Date());
  assert.equal((await store.findCall(call.id))?.status, "started", "a fresh call stays open");

  // 2. half an hour on and nobody finished it (the tab was killed, the beacon lost): a missed call
  // a minute of slack: the database stamps created_at with its own clock, which can run ahead
  const later = new Date(Date.now() + STALE_MS + 60_000);
  assert.ok(STALE_MS >= 30 * 60 * 1000, "long enough for someone sitting on the review screen");
  await sweepStaleCalls(later);
  const swept = await store.findCall(call.id);
  assert.equal(swept?.status, "missed", "it ends as a missed call");
  assert.ok(swept?.leadId, "with a lead");
  assert.equal((await store.findCall(sent.id))?.status, "completed", "a call that was sent isn't touched");

  // 3. sweeping again makes nothing new
  await sweepStaleCalls(later);
  const mine = (await listLeads()).filter((l) => l.contact === contact);
  assert.equal(mine.length, 1, "one lead");
  assert.ok(mine[0].notes.includes("مكالمة فايتة"), "a missed call");

  console.log(`call sweep (${driver}): all checks passed`);
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

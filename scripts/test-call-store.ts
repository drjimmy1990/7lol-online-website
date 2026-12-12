// npx tsx scripts/test-call-store.ts             (the JSON file, in a temporary folder)
// DATABASE_URL=postgresql://… npx tsx scripts/test-call-store.ts   (Postgres)
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

// the JSON store lives under the working folder, so run where it can't touch the real data
process.chdir(fs.mkdtempSync(path.join(os.tmpdir(), "call-store-")));

async function main() {
  const store = await import("../src/lib/call/store");
  const driver = process.env.DATABASE_URL ? "postgres" : "json";

  const { call, token } = await store.createCall({
    kind: "voicemail",
    page: "/about",
    name: "أحمد",
    contact: "+201012345678",
    email: "",
  });
  assert.match(token, /^[0-9a-f]{32}$/, "the token is 128 bits of hex");
  assert.equal(call.kind, "voicemail");
  assert.equal(call.status, "started");
  assert.equal(call.leadId, null);
  assert.equal(call.voicemailPath, null);
  assert.equal(call.endedAt, null);

  assert.equal((await store.findCallByToken(token))?.id, call.id, "found by its token");
  assert.equal(await store.findCallByToken("0".repeat(32)), null, "a wrong token finds nothing");
  assert.equal(await store.findCallByToken("../x"), null, "a malformed token finds nothing");
  assert.equal((await store.findCall(call.id))?.name, "أحمد", "found by its id");
  assert.equal(await store.findCall("not-a-uuid"), null);

  // ending twice: only the first one moves the status, so a beacon sent twice makes one lead
  const first = await store.finishCall(call.id, ["started"], "missed");
  assert.equal(first?.status, "missed", "the first finish moves it");
  assert.ok(first?.endedAt, "and stamps ended_at");
  assert.equal(await store.finishCall(call.id, ["started"], "missed"), null, "the second finds it already ended");

  // a finish can carry the recording fields
  const { call: vm } = await store.createCall({ kind: "voicemail", page: "/", name: "سارة", contact: "+201112345678", email: "s@x.co" });
  const done = await store.finishCall(vm.id, ["started"], "completed", {
    voicemailPath: "calls/voicemail/2026/12/x.webm",
    voicemailMime: "audio/webm",
    voicemailSeconds: 42,
  });
  assert.equal(done?.voicemailSeconds, 42);
  assert.equal(done?.voicemailMime, "audio/webm");

  // null clears a field (the admin deleting a recording)
  const cleared = await store.updateCall(vm.id, { voicemailPath: null, voicemailMime: null, voicemailSeconds: null });
  assert.equal(cleared?.voicemailPath, null, "null clears");
  const linked = await store.updateCall(vm.id, { leadId: "11111111-1111-4111-8111-111111111111" });
  assert.equal(linked?.leadId, "11111111-1111-4111-8111-111111111111");

  // newest first
  await new Promise((r) => setTimeout(r, 15));
  const { call: newest } = await store.createCall({ kind: "voicemail", page: "/", name: "x", contact: "+201212345678", email: "" });
  const list = await store.listCalls();
  assert.equal(list[0].id, newest.id, "newest first");
  assert.ok(list.length >= 3);

  // push subscriptions: one per endpoint
  const sub = { endpoint: `https://push.example.com/${driver}/abc`, p256dh: "p".repeat(87), auth: "a".repeat(22), userAgent: "test" };
  await store.savePushSub(sub);
  await store.savePushSub({ ...sub, auth: "b".repeat(22) });
  const subs = (await store.listPushSubs()).filter((s) => s.endpoint === sub.endpoint);
  assert.equal(subs.length, 1, "saved twice under one endpoint: one row");
  assert.equal(subs[0].auth, "b".repeat(22), "the second save updates it");
  await store.deletePushSub(sub.endpoint);
  assert.equal((await store.listPushSubs()).filter((s) => s.endpoint === sub.endpoint).length, 0, "deleted");

  // calls nobody finished: started voice messages from before a cutoff
  const { call: open } = await store.createCall({ kind: "voicemail", page: "/", name: "مفتوحة", contact: "+201112345678", email: "" });
  const stale = await store.staleStartedCalls(new Date(Date.now() + 60_000));
  assert.ok(stale.some((c) => c.id === open.id), "a started call from before the cutoff is stale");
  assert.ok(!stale.some((c) => c.id === call.id), "an ended call isn't");
  const early = await store.staleStartedCalls(new Date(Date.now() - 60_000));
  assert.ok(!early.some((c) => c.id === open.id), "a call from after the cutoff isn't");

  console.log(`call store (${driver}): all checks passed`);
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

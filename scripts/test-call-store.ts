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
  assert.equal(call.heardName, "", "nothing heard yet");
  assert.equal(call.heardContact, "");

  // what the assistant heard: kept, cut to size, and cleared with ""
  const heard = await store.updateCall(call.id, { heardName: "س".repeat(120), heardContact: "+201011112222" });
  assert.equal(heard?.heardName.length, 80, "a heard name is cut to 80");
  assert.equal(heard?.heardContact, "+201011112222");
  assert.equal((await store.findCall(call.id))?.heardContact, "+201011112222", "and read back");
  await store.updateCall(call.id, { heardName: "", heardContact: "" });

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
  const stale = await store.staleStartedCalls(new Date(Date.now() + 60_000), "voicemail");
  assert.ok(stale.some((c) => c.id === open.id), "a started call from before the cutoff is stale");
  assert.ok(!stale.some((c) => c.id === call.id), "an ended call isn't");
  const early = await store.staleStartedCalls(new Date(Date.now() - 60_000), "voicemail");
  assert.ok(!early.some((c) => c.id === open.id), "a call from after the cutoff isn't");

  // the assistant's settings: off until Mohamed turns them on
  assert.deepEqual(await store.getCallSettings(), { aiEnabled: false, ownerAvailable: false }, "both off by default");
  await store.setCallSetting("ai_enabled", true);
  assert.deepEqual(await store.getCallSettings(), { aiEnabled: true, ownerAvailable: false }, "the assistant on");
  await store.setCallSetting("owner_available", true);
  await store.setCallSetting("ai_enabled", false);
  assert.deepEqual(await store.getCallSettings(), { aiEnabled: false, ownerAvailable: true }, "each one on its own");
  await store.setCallSetting("owner_available", false);

  // an assistant call: no contact yet, the provider's id kept so its summary can be found
  const conv = `conv_${Date.now()}`;
  const { call: ai } = await store.createCall({ kind: "ai", page: "/", name: "", contact: "", email: "", providerConversationId: conv });
  assert.equal(ai.kind, "ai");
  assert.equal(ai.providerConversationId, conv, "the conversation id is kept");
  // the assistant's card: taken once, only on an open assistant call
  const [one, two] = await Promise.all([
    store.setCallContact(ai.id, { name: "أول", contact: "+201011111111", email: "" }),
    store.setCallContact(ai.id, { name: "تاني", contact: "+201022222222", email: "" }),
  ]);
  assert.equal([one, two].filter(Boolean).length, 1, "two cards at once: one wins");
  assert.equal(await store.setCallContact(open.id, { name: "x", contact: "+201033333333", email: "" }), null, "not on a voice message");
  const named = await store.updateCall(ai.id, { name: "س".repeat(120), contact: "+201012345678", email: "a@b.co" });
  assert.equal(named?.name.length, 80, "the name is clipped like createCall's");
  assert.equal(named?.contact, "+201012345678");
  assert.equal(named?.email, "a@b.co");

  const staleAi = await store.staleStartedCalls(new Date(Date.now() + 60_000), "ai");
  assert.ok(staleAi.some((c) => c.id === ai.id), "an open assistant call is stale after its cutoff");
  assert.ok(!staleAi.some((c) => c.id === open.id), "a voice message isn't in the assistant's list");

  // summaries to fetch: ended assistant calls with none yet, from after `since`
  const since = new Date(Date.now() - 60_000);
  assert.ok(!(await store.aiCallsAwaitingSummary(since)).some((c) => c.id === ai.id), "a call still going isn't waiting");
  await store.finishCall(ai.id, ["started"], "completed");
  assert.ok((await store.aiCallsAwaitingSummary(since)).some((c) => c.id === ai.id), "an ended one is");
  assert.ok(!(await store.aiCallsAwaitingSummary(new Date(Date.now() + 60_000))).some((c) => c.id === ai.id), "not one from before `since`");
  await store.updateCall(ai.id, { aiSummary: "" });
  assert.ok(!(await store.aiCallsAwaitingSummary(since)).some((c) => c.id === ai.id), "an empty summary means it's done");
  const { call: noConv } = await store.createCall({ kind: "ai", page: "/", name: "", contact: "", email: "" });
  await store.finishCall(noConv.id, ["started"], "completed");
  assert.ok(!(await store.aiCallsAwaitingSummary(since)).some((c) => c.id === noConv.id), "nothing to fetch without a conversation id");

  // a card that lands just after the call ended (the beacon got there first): still taken within
  // the window, and only once; an older call's isn't
  const { call: justEnded } = await store.createCall({ kind: "ai", page: "/", name: "", contact: "", email: "" });
  await store.finishCall(justEnded.id, ["started"], "completed");
  const tenMinAgo = new Date(Date.now() - 10 * 60_000);
  const late = await store.setCallContact(justEnded.id, { name: "متأخر", contact: "+201044444444", email: "" }, { endedSince: tenMinAgo });
  assert.equal(late?.contact, "+201044444444", "taken a moment after the call");
  assert.equal(late?.status, "completed", "and the call stays ended");
  assert.equal(await store.setCallContact(justEnded.id, { name: "تاني", contact: "+201055555555", email: "" }, { endedSince: tenMinAgo }), null, "once");
  const { call: old } = await store.createCall({ kind: "ai", page: "/", name: "", contact: "", email: "" });
  await store.finishCall(old.id, ["started"], "completed");
  assert.equal(await store.setCallContact(old.id, { name: "قديم", contact: "+201066666666", email: "" }), null, "without the window, only an open call");
  assert.equal(await store.setCallContact(old.id, { name: "قديم", contact: "+201066666666", email: "" }, { endedSince: new Date(Date.now() + 60_000) }), null, "not one that ended before the window");

  // live calls the sweep may have to close: ringing, answered or waiting for a voice message
  const live = await store.createCall({ kind: "live", page: "/", name: "منى", contact: "+201012345678", email: "" });
  const later2 = new Date(Date.now() + 120_000);
  const staleIds = async () => (await store.staleLiveCalls(later2)).map((c) => c.id);
  assert.ok(!(await staleIds()).includes(live.call.id), "a live call still 'started' isn't one of them");
  for (const st of ["ringing", "answered", "unavailable"] as const) {
    await store.updateCall(live.call.id, { status: st });
    assert.ok((await staleIds()).includes(live.call.id), `${st} is open`);
  }
  assert.ok(!(await store.staleLiveCalls(new Date(Date.now() - 120_000))).some((c) => c.id === live.call.id), "not one from after `before`");
  await store.finishCall(live.call.id, ["unavailable"], "missed");
  assert.ok(!(await staleIds()).includes(live.call.id), "an ended one isn't");
  assert.ok(!(await staleIds()).includes(ai.id), "only live calls");

  // a call saved before the heard fields existed reads them as empty
  if (driver === "json") {
    const file = path.join(process.cwd(), "data", "call-store.json");
    const data = JSON.parse(fs.readFileSync(file, "utf8")) as { calls: Record<string, unknown>[] };
    const before = data.calls.find((c) => c.id === old.id)!;
    delete before.heardName;
    delete before.heardContact;
    fs.writeFileSync(file, JSON.stringify(data), "utf8");
    const legacy = await store.findCall(old.id);
    assert.equal(legacy?.heardName, "", "an old record: no heard name");
    assert.equal(legacy?.heardContact, "", "and no heard number");
  }

  console.log(`call store (${driver}): all checks passed`);
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

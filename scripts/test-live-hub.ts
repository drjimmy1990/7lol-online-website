// npx tsx scripts/test-live-hub.ts
// The live-call hub on its own: one call at a time, queues until a side is listening, the first
// device to answer wins, and every way a call ends tells both sides and the database hook.
import assert from "node:assert/strict";
import { createLiveHub, type LiveEnd } from "../src/lib/call/live-hub";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
type Got = { event: string; data: Record<string, unknown> };
function sink() {
  const got: Got[] = [];
  const send = (event: string, data: unknown) => got.push({ event, data: data as Record<string, unknown> });
  return { got, send, events: () => got.map((g) => g.event) };
}
const who = (id: string) => ({ id, name: "منى", contact: "+201012345678", email: "", context: "" });

async function main() {
  const ends: { id: string; how: LiveEnd; answeredAt: number | null }[] = [];
  const hub = createLiveHub({ ringMs: 300, capMs: 400, graceMs: 150 });
  hub.setOnEnd((id, how, t) => ends.push({ id, how, answeredAt: t.answeredAt }));

  // 1. presence and one call at a time
  assert.equal(hub.adminOnline(), false);
  const phone = sink();
  const laptop = sink();
  const a1 = hub.attachAdmin(phone.send);
  const a2 = hub.attachAdmin(laptop.send);
  assert.equal(hub.adminOnline(), true);
  assert.deepEqual(phone.events(), ["hello"], "each device learns its stream id");
  assert.equal(phone.got[0].data.streamId, a1.streamId);
  assert.equal(phone.got[0].data.live, null, "and that it isn't in a call");
  assert.equal(hub.busy(), false);
  assert.equal(hub.ring(who("c1")), true, "the first caller rings");
  assert.equal(hub.ring(who("c2")), false, "a second one doesn't");
  assert.equal(hub.busy(), true);
  assert.ok(phone.events().includes("ring") && laptop.events().includes("ring"), "every device rings");
  const ms = phone.got.find((g) => g.event === "ring")?.data.ms as number;
  assert.ok(ms > 280 && ms <= 300, `with how long it will ring (${ms} ms)`);

  // 2. messages to the caller wait until its stream is open, then come in order; the relay's
  // credentials reach the caller only once the call is answered, from the device that took it
  const caller = sink();
  assert.equal(hub.answer("c1", a1.streamId), "ok");
  assert.equal(hub.answer("c1", a2.streamId), "taken", "the second device is too late");
  assert.ok(laptop.events().includes("taken"), "and is told");
  assert.equal(hub.answered("c1", a2.streamId, [{ urls: "stun:x" }]), false, "not from the device that lost");
  assert.equal(hub.answered("c1", a1.streamId, [{ urls: "stun:x" }]), true);
  assert.equal(hub.fromAdmin("c1", a2.streamId, { type: "offer", sdp: "x" }), false, "the other device can't signal");
  assert.equal(hub.fromAdmin("c1", a1.streamId, { type: "offer", sdp: "v=0" }), true);
  assert.equal(hub.fromAdmin("c1", a1.streamId, { type: "ice", candidate: { candidate: "a" } }), true);
  const detachCaller = hub.attachCaller("c1", caller.send);
  assert.ok(detachCaller, "the caller attaches to its own call");
  assert.deepEqual(caller.events(), ["answered", "offer", "ice"], "queued, in order");
  assert.deepEqual(caller.got[0].data.iceServers, [{ urls: "stun:x" }], "with the ICE servers");
  assert.equal(hub.attachCaller("nope", sink().send), null, "not another call");

  // 3. the caller's answer and candidates reach the device that answered, only
  assert.equal(hub.fromCaller("c1", { type: "answer", sdp: "v=0" }), true);
  assert.equal(phone.events().at(-1), "answer");
  assert.ok(!laptop.events().includes("answer"));

  // 4. hang up from the caller: the device is told, the hook says answered-ended
  assert.equal(hub.fromCaller("c1", { type: "hangup" }), true);
  assert.equal(phone.events().at(-1), "hangup");
  assert.equal(ends.at(-1)?.how, "answered-ended");
  assert.ok(ends.at(-1)?.answeredAt, "with when it was answered");
  assert.equal(hub.busy(), false, "free again");
  detachCaller!();

  // 5. no answer: the ring times out, the caller hears busy, the devices drop the card
  const c3 = sink();
  hub.ring(who("c3"));
  hub.attachCaller("c3", c3.send);
  await sleep(450);
  assert.equal(ends.at(-1)?.how, "timeout");
  assert.deepEqual(c3.events(), ["busy"]);
  assert.equal(c3.got[0].data.reason, "timeout");
  assert.equal(phone.events().at(-1), "cancel");
  assert.equal(hub.busy(), false);

  // 6. declined
  const c4 = sink();
  hub.ring(who("c4"));
  hub.attachCaller("c4", c4.send);
  assert.equal(hub.decline("c4"), true);
  assert.deepEqual(c4.events(), ["busy"]);
  assert.equal(c4.got[0].data.reason, "declined");
  assert.equal(ends.at(-1)?.how, "declined");
  assert.equal(hub.decline("c4"), false, "once");

  // 7. the caller leaves while it rings (beacon)
  hub.ring(who("c5"));
  hub.callerLeft("c5");
  assert.equal(ends.at(-1)?.how, "caller-left");
  assert.equal(phone.events().at(-1), "cancel");

  // 8. the caller's stream drops and doesn't come back: after the grace it counts as leaving
  const c6 = sink();
  hub.ring(who("c6"));
  const drop = hub.attachCaller("c6", c6.send)!;
  drop();
  await sleep(250);
  assert.equal(ends.at(-1)?.how, "caller-left", "a killed tab ends the ring");
  // …but one that comes back in time keeps the call
  const c7 = sink();
  hub.ring(who("c7"));
  hub.attachCaller("c7", c7.send)!();
  await sleep(50);
  hub.attachCaller("c7", c7.send);
  await sleep(200);
  assert.equal(hub.busy(), true, "reconnected in time");

  // 9. the device that answered closes its page: the caller hears the hang-up
  assert.equal(hub.answer("c7", a2.streamId), "ok");
  a2.detach();
  assert.equal(c7.events().at(-1), "hangup");
  assert.equal(ends.at(-1)?.how, "answered-ended");

  // 10. the 30-minute cap (short here) ends an answered call on both sides
  const c8 = sink();
  hub.ring(who("c8"));
  hub.attachCaller("c8", c8.send);
  hub.answer("c8", a1.streamId);
  await sleep(500);
  assert.equal(c8.events().at(-1), "hangup");
  assert.equal(c8.got.at(-1)?.data.reason, "cap");
  assert.equal(ends.at(-1)?.how, "answered-ended");

  // 11. a device that opens while it rings sees the ring
  hub.ring(who("c9"));
  const late = sink();
  await sleep(60);
  hub.attachAdmin(late.send);
  assert.deepEqual(late.events(), ["hello", "ring"]);
  const left = late.got[1].data.ms as number;
  assert.ok(left > 0 && left <= 250, `with the time left (${left} ms)`);
  hub.decline("c9");

  // 12. the queue can't grow without end
  hub.ring(who("c10"));
  hub.answer("c10", a1.streamId);
  for (let i = 0; i < 500; i++) hub.fromAdmin("c10", a1.streamId, { type: "ice", candidate: { candidate: String(i) } });
  const c10 = sink();
  hub.attachCaller("c10", c10.send);
  assert.ok(c10.got.length <= 101, `capped queue (${c10.got.length})`);
  a1.detach();
  assert.equal(hub.adminOnline(), true, "the late device is still there");

  // 13. it ended before the caller's stream opened (declined at once, or during a reconnect): the
  // caller still gets the last word, once
  hub.ring(who("c11"));
  hub.decline("c11");
  assert.equal(hub.attachCaller("c11", sink().send), null, "the call is over");
  assert.deepEqual(hub.takeLastWords("c11"), [["busy", { reason: "declined" }]], "but its last word is kept");
  assert.equal(hub.takeLastWords("c11"), null, "and given once");
  hub.ring(who("c12"));
  hub.callerLeft("c12");
  assert.equal(hub.takeLastWords("c12"), null, "nothing to tell a caller who left");

  // (a hub with a longer cap for these)
  const hub2 = createLiveHub({ ringMs: 2000, capMs: 10_000, graceMs: 150 });
  hub2.setOnEnd((id, how, t) => ends.push({ id, how, answeredAt: t.answeredAt }));

  // 14. the device in the call loses its stream for a moment (Wi-Fi to mobile data, a laptop
  // waking up): the call goes on, and the same page picks it up again on its new stream
  const tab = "7c0e5f43-3d7a-4f0a-9d1e-5a7b2b0c9e11";
  const desk = sink();
  const d1 = hub2.attachAdmin(desk.send, tab);
  const c13 = sink();
  hub2.ring(who("c13"));
  hub2.attachCaller("c13", c13.send);
  assert.equal(hub2.answer("c13", d1.streamId), "ok");
  d1.detach();
  await sleep(60);
  assert.ok(!c13.events().includes("hangup"), "the caller hears nothing yet");
  const desk2 = sink();
  const d2 = hub2.attachAdmin(desk2.send, tab);
  assert.equal(desk2.got[0].data.live, "c13", "the page learns it's still in the call");
  assert.equal(hub2.fromAdmin("c13", d2.streamId, { type: "ice", candidate: { candidate: "b" } }), true, "on its new stream");
  await sleep(200);
  assert.equal(hub2.busy(), true, "past the grace, still in the call");
  assert.equal(hub2.fromCaller("c13", { type: "ice", candidate: { candidate: "c" } }), true);
  assert.equal(desk2.events().at(-1), "ice", "the caller's messages reach the new stream");
  // a new stream before the old one's end is noticed: the old one going changes nothing
  const desk3 = sink();
  const d3 = hub2.attachAdmin(desk3.send, tab);
  d2.detach();
  await sleep(200);
  assert.equal(hub2.busy(), true, "the old stream's end doesn't end the call");
  // gone for good: after the grace the caller hears the hang-up
  d3.detach();
  await sleep(200);
  assert.equal(c13.events().at(-1), "hangup");
  assert.equal(c13.got.at(-1)?.data.reason, "owner");
  assert.equal(ends.at(-1)?.how, "answered-ended");
  // another page (another tab id) doesn't pick up someone else's call
  hub2.ring(who("c14"));
  const t1 = hub2.attachAdmin(sink().send, tab);
  hub2.answer("c14", t1.streamId);
  t1.detach();
  const other = sink();
  hub2.attachAdmin(other.send, "0d4a1c2e-8b9f-4e3a-a6c5-1f2e3d4c5b6a");
  assert.equal(other.got[0].data.live, null, "not its call");
  await sleep(200);
  assert.equal(ends.at(-1)?.id, "c14", "ended after the grace");

  // 15. answered, but no audio ever got through: either side says so, the call ends as "failed"
  // (a voice message next, on the same call), and the other side is told
  const pc = sink();
  const pd = hub2.attachAdmin(pc.send);
  const c15 = sink();
  hub2.ring(who("c15"));
  hub2.attachCaller("c15", c15.send);
  hub2.answer("c15", pd.streamId);
  assert.equal(hub2.fromAdmin("c15", pd.streamId, { type: "hangup", failed: true }), true);
  assert.deepEqual(c15.got.at(-1), { event: "busy", data: { reason: "failed" } }, "the caller is sent to a voice message");
  assert.equal(ends.at(-1)?.how, "failed");
  const c16 = sink();
  hub2.ring(who("c16"));
  hub2.attachCaller("c16", c16.send);
  hub2.answer("c16", pd.streamId);
  assert.equal(hub2.fromCaller("c16", { type: "hangup", failed: true }), true);
  assert.deepEqual(pc.got.at(-1), { event: "hangup", data: { callId: "c16", reason: "failed" } }, "his page is told");
  assert.equal(ends.at(-1)?.how, "failed");
  hub2.ring(who("c17"));
  hub2.fromCaller("c17", { type: "hangup", failed: true });
  assert.equal(ends.at(-1)?.how, "caller-left", "while it rings, it's just leaving");

  {
    // 18. when a ring ends, the paired phones are told once: timeout, declined, caller-left, answered
    type RingEnd = Parameters<Parameters<typeof hub.setOnRingEnd>[0]>[1];
    const rang: [string, RingEnd][] = [];
    const ended: string[] = [];
    const hub3 = createLiveHub({ ringMs: 200, capMs: 400, graceMs: 100 });
    hub3.setOnEnd((id) => ended.push(id));
    hub3.setOnRingEnd((id, why) => rang.push([id, why]));
    const desk = sink();
    const pocket = sink();
    const d1 = hub3.attachAdmin(desk.send);
    const d2 = hub3.attachAdmin(pocket.send);
    assert.equal(desk.got[0].data.ringing, null, "hello says nothing rings");

    hub3.ring(who("r1"));
    await sleep(260);
    assert.deepEqual(rang, [["r1", "timeout"]], "the ring timed out");

    hub3.ring(who("r2"));
    const late = sink();
    const d3 = hub3.attachAdmin(late.send);
    assert.equal(late.got[0].event, "hello");
    assert.equal(late.got[0].data.ringing, "r2", "a stream that opens mid-ring is told which call rings");
    d3.detach();
    hub3.decline("r2");
    assert.deepEqual(rang.at(-1), ["r2", "declined"]);

    hub3.ring(who("r3"));
    hub3.callerLeft("r3");
    assert.deepEqual(rang.at(-1), ["r3", "caller-left"]);

    hub3.ring(who("r4"));
    assert.equal(hub3.answer("r4", d1.streamId), "ok");
    assert.equal(hub3.answer("r4", d2.streamId), "taken");
    const after = sink();
    const d4 = hub3.attachAdmin(after.send);
    assert.equal(after.got[0].data.ringing, null, "answered: nothing rings any more");
    d4.detach();
    hub3.fromAdmin("r4", d1.streamId, { type: "hangup" });
    assert.deepEqual(rang.filter(([id]) => id === "r4"), [["r4", "answered"]], "once, for the first answer only");
    assert.equal(rang.length, 4, "one per call");
    assert.deepEqual(ended, ["r1", "r2", "r3", "r4"], "the database hook still runs for each");

    // a hook that throws doesn't stop the call from ending
    const hub4 = createLiveHub({ ringMs: 200, capMs: 400 });
    const ended4: string[] = [];
    hub4.setOnEnd((id) => ended4.push(id));
    hub4.setOnRingEnd(() => {
      throw new Error("boom");
    });
    hub4.ring(who("r5"));
    assert.equal(hub4.decline("r5"), true);
    assert.equal(hub4.busy(), false, "the call ended anyway");
    assert.deepEqual(ended4, ["r5"]);
  }

  console.log("live hub: all checks passed");
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

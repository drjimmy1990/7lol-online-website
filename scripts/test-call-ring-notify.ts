// npx tsx scripts/test-call-ring-notify.ts   (fakes only)
// Where a ring goes: paired phones over FCM when one is ready, otherwise Web Push as before;
// nothing at all once the hour's budget is used up.
import assert from "node:assert/strict";

const call = { id: "6f1c2b9e-1111-4a2b-9c3d-123456789abc", name: "منى", contact: "+201012345678" };
const UNTIL = 1_700_000_035_000;

function fakes(allow: boolean, ready: boolean, fcm = { sent: 1, removed: 0 }) {
  const seen = { allow: [] as string[], fcm: [] as [string, number][], push: [] as unknown[] };
  const deps = {
    allow: (o: "ring") => (seen.allow.push(o), allow),
    phonesReady: async () => ready,
    ringPhones: async (id: string, until: number) => (seen.fcm.push([id, until]), fcm),
    sendPush: async (payload: unknown) => (seen.push.push(payload), { sent: 1, removed: 0 }),
  };
  return { seen, deps };
}

async function main() {
  const { notifyRing } = await import("../src/lib/call/ring-notify");

  const budget = fakes(false, true);
  assert.equal(await notifyRing(call, UNTIL, budget.deps), "budget");
  assert.deepEqual(budget.seen.allow, ["ring"], "the ring asks the budget once");
  assert.equal(budget.seen.fcm.length + budget.seen.push.length, 0, "no room: nothing is sent");

  const phones = fakes(true, true);
  assert.equal(await notifyRing(call, UNTIL, phones.deps), "fcm");
  assert.deepEqual(phones.seen.fcm, [[call.id, UNTIL]], "the phones ring until the ring ends");
  assert.equal(phones.seen.push.length, 0, "no Web Push «مكالمة جاية» once a phone is ready");

  // FCM is set up but no phone got the ring (a revoked role, a bad key, every send failed, the
  // phone unregistered): the browsers' «مكالمة جاية» still goes out, so the ring isn't lost
  for (const result of [{ sent: 0, removed: 0 }, { sent: 0, removed: 1 }]) {
    const dead = fakes(true, true, result);
    assert.equal(await notifyRing(call, UNTIL, dead.deps), "webpush", `FCM ${JSON.stringify(result)} falls back`);
    assert.deepEqual(dead.seen.fcm, [[call.id, UNTIL]], "the phones are tried first");
    assert.equal(dead.seen.push.length, 1, "then Web Push, as before");
    assert.deepEqual(dead.seen.allow, ["ring"], "still one slot of the budget");
  }

  const browsers = fakes(true, false);
  assert.equal(await notifyRing(call, UNTIL, browsers.deps), "webpush");
  assert.equal(browsers.seen.fcm.length, 0);
  assert.deepEqual(
    browsers.seen.push,
    [{ title: "مكالمة جاية", body: "منى · +201012345678", url: `/admin?tab=calls&call=${call.id}`, tag: `call-${call.id}`, requireInteraction: true }],
    "Web Push rings exactly as before",
  );

  console.log("ring notify: all checks passed");
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

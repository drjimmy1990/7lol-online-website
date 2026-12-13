// npx tsx scripts/test-call-budget.ts
// The phone's notification budget: 20 an hour in all, 10 missed calls; peek asks without counting,
// and the whole process shares one budget (route bundles don't share module state).
import assert from "node:assert/strict";
import { pushBudget, sharedPushBudget } from "../src/lib/call/push-budget";

const HOUR = 60 * 60 * 1000;

async function main() {
  const allow = pushBudget();
  assert.equal(allow.peek("ring", 0), true, "room at the start");
  for (let i = 0; i < 50; i++) allow.peek("ring", 0);
  for (let i = 0; i < 20; i++) assert.equal(allow("voicemail", i), true, `notification ${i + 1} fits: peeking counted nothing`);
  assert.equal(allow.peek("ring", 30), false, "20 in the hour: no room for a ring");
  assert.equal(allow("ring", 30), false);
  assert.equal(allow.peek("ring", HOUR + 20), true, "an hour later there is room again");

  // missed calls: 10 an hour even with room left overall
  const missed = pushBudget();
  for (let i = 0; i < 10; i++) missed("missed", i);
  assert.equal(missed.peek("missed", 20), false);
  assert.equal(missed.peek("ring", 20), true, "a ring still fits");

  // one budget for the process, kept on globalThis
  assert.equal(sharedPushBudget(), sharedPushBudget());
  assert.equal((globalThis as { __lolPushBudget?: unknown }).__lolPushBudget, sharedPushBudget(), "on globalThis, so every route bundle sees it");
  const { phone } = await import("../src/lib/call/outcome");
  assert.equal(phone, sharedPushBudget(), "the outcomes count in the shared budget");

  console.log("push budget: all checks passed");
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

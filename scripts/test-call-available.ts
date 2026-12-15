// npx tsx scripts/test-call-available.ts   (the JSON store, in a temporary folder; no network)
// When option 2 shows: the switch, no call in progress, and something that will really ring.
import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

process.chdir(fs.mkdtempSync(path.join(os.tmpdir(), "call-available-")));

const env = process.env as Record<string, string | undefined>;

async function main() {
  // FCM set up (a throwaway key), no Web Push keys
  const { privateKey } = crypto.generateKeyPairSync("rsa", { modulusLength: 2048 });
  env.FCM_PROJECT_ID = "hlol-test";
  env.FCM_CLIENT_EMAIL = "fcm@hlol-test.iam.gserviceaccount.com";
  env.FCM_PRIVATE_KEY = privateKey.export({ type: "pkcs8", format: "pem" }).toString();
  env.FCM_API_BASE = "http://127.0.0.1:9";
  env.FCM_OAUTH_URL = "http://127.0.0.1:9/token";
  env.VAPID_PUBLIC_KEY = "";
  env.VAPID_PRIVATE_KEY = "";

  const store = await import("../src/lib/call/store");
  const devices = await import("../src/lib/call/devices");
  const { ownerAvailable, hub } = await import("../src/lib/call/live");
  const { sharedPushBudget } = await import("../src/lib/call/push-budget");

  assert.equal(await ownerAvailable(), false, "the switch is off");
  await store.setCallSetting("owner_available", true);
  assert.equal(await ownerAvailable(), false, "on, but nothing would ring");

  await devices.createDevice({ name: "Xiaomi", fcmToken: "x".repeat(40) });
  assert.equal(await ownerAvailable(), true, "a paired phone and FCM: it rings");

  const project = env.FCM_PROJECT_ID;
  delete env.FCM_PROJECT_ID;
  assert.equal(await ownerAvailable(), false, "a paired phone without FCM on the server can't ring");
  env.FCM_PROJECT_ID = project;
  assert.equal(await ownerAvailable(), true);

  const budget = sharedPushBudget();
  for (let i = 0; i < 20; i++) budget("voicemail");
  assert.equal(await ownerAvailable(), false, "the hour's budget is used up: the phone would stay quiet");

  const page = hub().attachAdmin(() => {});
  assert.equal(await ownerAvailable(), true, "an open admin page rings without the budget");
  hub().ring({ id: crypto.randomUUID(), name: "منى", contact: "+201012345678", email: "", context: "" });
  assert.equal(await ownerAvailable(), false, "one call at a time");
  page.detach();

  console.log("owner available: all checks passed");
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

// npx tsx scripts/test-call-devices.ts   (the JSON store, in a temporary folder; no network)
import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

process.chdir(fs.mkdtempSync(path.join(os.tmpdir(), "call-devices-")));

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const sha256 = (s: string) => crypto.createHash("sha256").update(s).digest("hex");

async function main() {
  const devices = await import("../src/lib/call/devices");
  const { createPairing, takePairing } = await import("../src/lib/call/pairing");

  // a paired phone gets a 64-hex token; only its sha256 is kept
  const first = await devices.createDevice({ name: "Xiaomi 13", fcmToken: "f".repeat(40) });
  assert.notEqual(first, "too_many");
  if (first === "too_many") return;
  assert.match(first.token, /^[0-9a-f]{64}$/);
  assert.equal((await devices.findDeviceByToken(first.token))?.id, first.device.id, "the token finds its phone");
  assert.equal(await devices.findDeviceByToken("x"), null, "a malformed token finds nothing");
  assert.equal(await devices.findDeviceByToken("0".repeat(64)), null, "an unknown token finds nothing");
  const file = fs.readFileSync("data/call-devices.json", "utf8");
  assert.ok(!file.includes(first.token), "the token itself is never stored");
  assert.ok(file.includes(sha256(first.token)), "its sha256 is");

  // the same phone pairing again replaces itself
  const again = await devices.createDevice({ name: "Xiaomi 13", fcmToken: "f".repeat(40) });
  assert.notEqual(again, "too_many");
  if (again === "too_many") return;
  assert.equal((await devices.listDevices()).length, 1, "still one phone");
  assert.equal(await devices.findDeviceByToken(first.token), null, "the old token stops working");
  assert.equal((await devices.findDeviceByToken(again.token))?.id, again.device.id);

  // five phones at most
  for (const c of ["a", "b", "c", "d"]) {
    assert.notEqual(await devices.createDevice({ name: `Phone ${c}`, fcmToken: c.repeat(40) }), "too_many");
  }
  assert.equal((await devices.listDevices()).length, devices.MAX_DEVICES);
  assert.equal(await devices.createDevice({ name: "Sixth", fcmToken: "e".repeat(40) }), "too_many");

  // names and FCM tokens are cut to size
  const listed = await devices.listDevices();
  assert.ok(listed.every((d) => d.name.length <= 60 && d.fcmToken.length <= 512));

  // seen moves lastSeenAt; a new FCM token is kept; an unknown id is null
  const id = again.device.id;
  const before = (await devices.listDevices()).find((d) => d.id === id)!.lastSeenAt;
  await sleep(15);
  const seen = await devices.updateDevice(id, { seen: true });
  assert.ok(seen && seen.lastSeenAt > before, "lastSeenAt gets later");
  const moved = await devices.updateDevice(id, { fcmToken: "g".repeat(40) });
  assert.equal(moved?.fcmToken, "g".repeat(40));
  assert.equal((await devices.listDevices()).find((d) => d.id === id)?.fcmToken, "g".repeat(40), "the new FCM token is stored");
  assert.equal(await devices.updateDevice(crypto.randomUUID(), { seen: true }), null);

  // removal by FCM token (Google says it is gone) and by id
  await devices.deleteDeviceByFcmToken("g".repeat(40));
  assert.equal((await devices.listDevices()).some((d) => d.id === id), false, "the gone phone is removed");
  assert.equal(await devices.deleteDevice(crypto.randomUUID()), false, "an unknown id deletes nothing");
  const other = (await devices.listDevices())[0];
  assert.equal(await devices.deleteDevice(other.id), true);
  assert.equal((await devices.listDevices()).some((d) => d.id === other.id), false);

  // a pairing code: 8 characters with no look-alikes, 10 minutes, single use
  const p = createPairing(0);
  assert.match(p.code, /^[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}$/);
  assert.doesNotMatch(p.code, /[01ILO]/);
  assert.equal(p.expiresAt, 600_000);
  assert.equal(takePairing(p.code.toLowerCase().replace("-", ""), 1000), true, "typed lowercase without the hyphen");
  assert.equal(takePairing(p.code, 1000), false, "single use");

  // expired
  const late = createPairing(0);
  assert.equal(takePairing(late.code, 600_001), false, "expired after 10 minutes");

  // a new code replaces the earlier one
  const old = createPairing(0);
  const fresh = createPairing(0);
  if (old.code !== fresh.code) assert.equal(takePairing(old.code, 1000), false, "the earlier code stops working");
  assert.equal(takePairing(fresh.code, 1000), true);

  // the 5th wrong try burns the code
  const burn = createPairing(0);
  const wrong = (burn.code[0] === "A" ? "B" : "A") + burn.code.slice(1);
  for (let i = 0; i < 5; i++) assert.equal(takePairing(wrong, 1000), false);
  assert.equal(takePairing(burn.code, 1000), false, "burned after 5 wrong tries");

  // four wrong tries are not enough to burn it
  const keep = createPairing(0);
  const miss = (keep.code[0] === "A" ? "B" : "A") + keep.code.slice(1);
  for (let i = 0; i < 4; i++) takePairing(miss, 1000);
  assert.equal(takePairing(keep.code, 1000), true, "still good after 4 wrong tries");

  // nothing to take when no code is open
  assert.equal(takePairing("ABCD-EFGH", 1000), false);

  console.log("devices and pairing: all checks passed");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

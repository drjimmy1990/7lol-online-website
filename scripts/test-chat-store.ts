// npx tsx scripts/test-chat-store.ts             (the JSON file, in a temporary folder)
// DATABASE_URL=postgresql://… npx tsx scripts/test-chat-store.ts   (Postgres)
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

// the JSON store lives under the working folder, so run where it can't touch the real data
process.chdir(fs.mkdtempSync(path.join(os.tmpdir(), "chat-store-")));

async function main() {
  const store = await import("../src/lib/chat/store");
  const driver = process.env.DATABASE_URL ? "postgres" : "json";

  const { conversation: c, token } = await store.createConversation("/lab/some-article");
  assert.match(token, /^[0-9a-f]{32}$/, "the token is 128 bits of hex");
  assert.equal(c.status, "bot");
  assert.equal(c.aiTurns, 0);
  assert.equal(c.leadId, null);

  const found = await store.findConversationByToken(token);
  assert.equal(found?.id, c.id, "found by its token");
  assert.equal(await store.findConversationByToken("0".repeat(32)), null, "a wrong token finds nothing");
  assert.equal(await store.findConversationByToken("not-a-token"), null, "a malformed token finds nothing");

  const m1 = await store.addMessage(c.id, "visitor", "عايز سيستم حجوزات");
  const m2 = await store.addMessage(c.id, "bot", "تمام، إيه نوع الشغل؟");
  const m3 = await store.addMessage(c.id, "visitor", "عيادة أسنان");
  assert.equal(typeof m1.seq, "number", "seq is a number, not a string");
  assert.ok(m1.seq < m2.seq && m2.seq < m3.seq, "seq grows");

  const after = await store.listMessages(c.id, m1.seq);
  assert.deepEqual(after.map((m) => m.text), ["تمام، إيه نوع الشغل؟", "عيادة أسنان"], "after a seq: the newer two, oldest first");
  const all = await store.listMessages(c.id);
  assert.equal(all.length, 3);

  // with no cursor, the latest messages come back (oldest first), not the first ones
  const last2 = await store.listMessages(c.id, undefined, 2);
  assert.deepEqual(last2.map((m) => m.seq), [m2.seq, m3.seq], "no cursor: the latest, in order");

  const up = await store.updateConversation(c.id, { status: "human", name: "تجربة", contact: "+201012345678", aiTurns: 2 });
  assert.equal(up?.status, "human");
  assert.equal(up?.aiTurns, 2);
  assert.equal(up?.contact, "+201012345678");

  // a Telegram message tied to the conversation, and one tied to a single message (fresh ids each run,
  // since a Postgres run keeps the rows of the run before)
  const tg = 100_000 + Math.floor(Math.random() * 1_000_000_000);
  assert.equal(await store.linkTelegram(c.id, tg), true);
  assert.equal((await store.findConversationByTelegramMessageId(tg))?.id, c.id, "found by the handoff card");
  assert.equal(await store.linkTelegram(c.id, tg + 1, m3.id), true);
  assert.equal((await store.findConversationByTelegramMessageId(tg + 1))?.id, c.id, "found by a forwarded message");
  assert.equal(await store.findConversationByTelegramMessageId(tg + 3), null);
  assert.equal(await store.linkTelegram("00000000-0000-4000-8000-000000000000", tg + 2), false, "an unknown conversation links nothing");

  // a second conversation keeps its own messages
  const { conversation: d } = await store.createConversation("/");
  await store.addMessage(d.id, "visitor", "سؤال تاني");
  assert.equal((await store.listMessages(c.id)).length, 3);
  assert.equal((await store.listMessages(d.id)).length, 1);

  console.log(`chat-store (${driver}): all passed`);
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

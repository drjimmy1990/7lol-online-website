// npx tsx scripts/test-voicemail-files.ts   (works in a temporary folder)
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

process.chdir(fs.mkdtempSync(path.join(os.tmpdir(), "voicemail-files-")));

const bytes = (...xs: number[]) => Uint8Array.from(xs);
const ascii = (s: string) => Array.from(s, (c) => c.charCodeAt(0));
const pad = (head: number[], n = 64) => Uint8Array.from([...head, ...new Array(Math.max(0, n - head.length)).fill(7)]);

const webmHead = pad([0x1a, 0x45, 0xdf, 0xa3]);
const oggHead = pad(ascii("OggS"));
const mp4Head = pad([0, 0, 0, 0x20, ...ascii("ftyp"), ...ascii("M4A ")]);

async function main() {
  const files = await import("../src/lib/call/voicemail-files");
  const { audioKind, saveVoicemail, openVoicemail, deleteVoicemail, VOICEMAIL_MAX_BYTES } = files;

  assert.equal(VOICEMAIL_MAX_BYTES, 5 * 1024 * 1024);

  // the type and the bytes have to agree
  assert.equal(audioKind("audio/webm;codecs=opus", webmHead), "webm");
  assert.equal(audioKind("audio/ogg; codecs=opus", oggHead), "ogg");
  assert.equal(audioKind("audio/mp4", mp4Head), "mp4", "Safari's recordings are accepted");
  assert.equal(audioKind("audio/webm", oggHead), null, "an ogg body labelled webm is refused");
  assert.equal(audioKind("audio/mpeg", webmHead), null, "other types are refused");
  assert.equal(audioKind("audio/webm", bytes(0x1a, 0x45, 0xdf)), null, "too short to tell");
  assert.equal(audioKind("text/html", pad(ascii("<html>"))), null);

  // save, open, delete
  const id = "0b9f3c1e-2a4d-4e6f-8a1b-3c5d7e9f1a2b";
  const body = pad([0x1a, 0x45, 0xdf, 0xa3], 2048);
  const rel = await saveVoicemail(id, body, "webm", new Date("2026-12-12T10:00:00Z"));
  assert.equal(rel, `calls/voicemail/2026/12/${id}.webm`);
  assert.ok(fs.existsSync(path.join(process.cwd(), "data", rel)), "written under data/");

  const opened = await openVoicemail(rel);
  assert.ok(opened, "opens");
  assert.equal(opened!.size, 2048, "with its size");
  const chunks: Uint8Array[] = [];
  const reader = opened!.stream.getReader();
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
  }
  assert.equal(Buffer.concat(chunks).length, 2048, "the stream carries the whole file");

  // Safari plays audio only through byte ranges
  const part = await openVoicemail(rel, { start: 0, end: 3 });
  assert.ok(part, "a range opens");
  assert.equal(part!.size, 2048, "size is still the whole file");
  const head = Buffer.from(await new Response(part!.stream).arrayBuffer());
  assert.deepEqual([...head], [0x1a, 0x45, 0xdf, 0xa3], "bytes 0 to 3, inclusive");
  const tail = Buffer.from(await new Response((await openVoicemail(rel, { start: 2040, end: 2047 }))!.stream).arrayBuffer());
  assert.equal(tail.length, 8, "the last eight bytes");

  // nothing outside the recordings folder, and no name that isn't ours
  fs.writeFileSync(path.join(process.cwd(), ".env"), "SECRET=1");
  assert.equal(await openVoicemail("../../.env"), null, "no path escapes");
  assert.equal(await openVoicemail("../.env"), null);
  assert.equal(await openVoicemail("calls/voicemail/2026/12/x.webm"), null, "only <uuid>.<ext> names");
  assert.equal(await openVoicemail(`calls/voicemail/2026/12/${id}.exe`), null);
  assert.equal(await openVoicemail(`calls/voicemail/2026/12/${"0".repeat(36)}.webm`), null, "a missing file is null");
  await deleteVoicemail("../../.env");
  assert.ok(fs.existsSync(path.join(process.cwd(), ".env")), "delete ignores paths that aren't recordings");

  await deleteVoicemail(rel);
  assert.equal(fs.existsSync(path.join(process.cwd(), "data", rel)), false, "deleted");
  await deleteVoicemail(rel); // a second delete is quiet

  console.log("voicemail files: all checks passed");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

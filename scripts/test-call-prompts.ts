// The menu prompts and their audio script, with no network: dry runs into a temp folder, and a real
// run without a key, which has to stop before calling ElevenLabs.
//   npx tsx scripts/test-call-prompts.ts
// The child never gets .env.local and always gets an empty ELEVENLABS_API_KEY, so it can't spend credits.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

async function main() {
  const { CALL_PROMPTS, promptUrl } = await import("../src/lib/call/prompts");

  const ids = Object.keys(CALL_PROMPTS);
  assert.equal(ids.length, 10, "ten prompts");
  assert.equal(promptUrl("welcome"), "/audio/call/welcome.mp3");
  assert.equal(CALL_PROMPTS.opt_voicemail, "ولو حابب تسيب رسالة صوتية، اضغط تلاتة.");
  const total = Object.values(CALL_PROMPTS).reduce((n, t) => n + t.length, 0);
  assert.ok(total > 380 && total < 520, `near 450 characters (${total})`);

  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "call-prompts-"));
  const run = (args: string[], extra: Record<string, string> = {}) => {
    const env: NodeJS.ProcessEnv = { ...process.env, ELEVENLABS_API_KEY: "", CALL_PROMPTS_DIR: dir, ...extra };
    const r = spawnSync(process.execPath, ["--import", "tsx", "scripts/generate-call-prompts.ts", ...args], { env, encoding: "utf8" });
    return { code: r.status, out: `${r.stdout}${r.stderr}` };
  };

  try {
    // 1. nothing made yet: all ten, and the total
    const first = run(["--dry-run"], { ELEVENLABS_VOICE_ID: "voice-test" });
    assert.equal(first.code, 0, first.out);
    assert.match(first.out, /10 prompts, \d+ characters/);
    assert.ok(first.out.includes(String(total)), "the same total");
    assert.ok(!first.out.includes("voice-test"), "the voice id isn't printed");

    // 2. a manifest that matches every text, voice and model: nothing to make
    const manifest = {
      prompts: Object.fromEntries(
        Object.entries(CALL_PROMPTS).map(([id, text]) => [
          id,
          { sha256: crypto.createHash("sha256").update(text).digest("hex"), voiceId: "voice-test", modelId: "eleven_v4_turbo" },
        ]),
      ),
    };
    fs.writeFileSync(path.join(dir, "manifest.json"), JSON.stringify(manifest));
    const second = run(["--dry-run"], { ELEVENLABS_VOICE_ID: "voice-test" });
    assert.equal(second.code, 0, second.out);
    assert.match(second.out, /0 prompts, 0 characters/);

    // 3. another voice makes them all again; --force too
    assert.match(run(["--dry-run"], { ELEVENLABS_VOICE_ID: "other-voice" }).out, /10 prompts/);
    assert.match(run(["--dry-run", "--force"], { ELEVENLABS_VOICE_ID: "voice-test" }).out, /10 prompts/);

    // 4. a real run without a key stops before any call
    const real = run(["--force"], { ELEVENLABS_VOICE_ID: "voice-test", ELEVENLABS_BASE_URL: "http://127.0.0.1:9" });
    assert.notEqual(real.code, 0);
    assert.ok(real.out.includes("حط ELEVENLABS_API_KEY في .env.local"), real.out);
    assert.equal(fs.readdirSync(dir).filter((f) => f.endsWith(".mp3")).length, 0, "no audio written");

    // 5. the key only goes to ElevenLabs: another base URL has to be on this machine (the test's)
    const away = run(["--force"], { ELEVENLABS_API_KEY: "test-key-not-real", ELEVENLABS_VOICE_ID: "voice-test", ELEVENLABS_BASE_URL: "http://example.invalid" });
    assert.notEqual(away.code, 0);
    assert.ok(away.out.includes("ELEVENLABS_BASE_URL"), away.out);
    assert.ok(!away.out.includes("test-key-not-real"), "the key isn't printed");
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
  console.log("call prompts: all checks passed");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

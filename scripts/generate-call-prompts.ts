// Records the «كلّمنا» menu with ElevenLabs into public/audio/call/<id>.mp3, once per text.
//
//   npx tsx --env-file-if-exists=.env.local scripts/generate-call-prompts.ts [--dry-run] [--force]
//
// Reads ELEVENLABS_API_KEY, ELEVENLABS_VOICE_ID and ELEVENLABS_TTS_MODEL (default eleven_v4_turbo)
// and prints none of them but the model. A prompt whose text, voice and model match manifest.json is
// skipped (that costs nothing), unless --force. --dry-run never calls the network: it lists what a
// real run would make and how many characters that spends.
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { CALL_PROMPTS, type PromptId } from "../src/lib/call/prompts";

interface ManifestEntry {
  sha256: string;
  voiceId: string;
  modelId: string;
  chars?: number;
  generatedAt?: string;
}
interface Manifest {
  prompts: Partial<Record<PromptId, ManifestEntry>>;
}

const args = new Set(process.argv.slice(2));
const dryRun = args.has("--dry-run");
const force = args.has("--force");

// CALL_PROMPTS_DIR and ELEVENLABS_BASE_URL are for the test only
const dir = path.resolve(process.env.CALL_PROMPTS_DIR || path.join("public", "audio", "call"));
const base = (process.env.ELEVENLABS_BASE_URL || "https://api.elevenlabs.io").replace(/\/$/, "");
// the key only goes to ElevenLabs: another base URL has to be the test's server on this machine
if (process.env.ELEVENLABS_BASE_URL) {
  let host = "";
  try {
    host = new URL(base).hostname;
  } catch {
    host = "";
  }
  if (!["127.0.0.1", "localhost", "[::1]"].includes(host)) {
    console.error("ELEVENLABS_BASE_URL بيتقبل بس عنوان على الجهاز ده (للتجربة). شيله من .env.local.");
    process.exit(1);
  }
}
const apiKey = process.env.ELEVENLABS_API_KEY?.trim() || "";
const voiceId = process.env.ELEVENLABS_VOICE_ID?.trim() || "";
const modelId = process.env.ELEVENLABS_TTS_MODEL?.trim() || "eleven_v4_turbo";
const manifestPath = path.join(dir, "manifest.json");

const sha = (text: string) => crypto.createHash("sha256").update(text).digest("hex");

function readManifest(): Manifest {
  try {
    const parsed = JSON.parse(fs.readFileSync(manifestPath, "utf8")) as Manifest;
    return { prompts: parsed.prompts ?? {} };
  } catch {
    return { prompts: {} };
  }
}

function writeManifest(m: Manifest) {
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(manifestPath, `${JSON.stringify(m, null, 2)}\n`);
}

async function main() {
  const manifest = readManifest();
  const todo = (Object.entries(CALL_PROMPTS) as [PromptId, string][]).filter(([id, text]) => {
    if (force) return true;
    const done = manifest.prompts[id];
    return !(done && done.sha256 === sha(text) && done.voiceId === voiceId && done.modelId === modelId);
  });
  const chars = todo.reduce((n, [, text]) => n + text.length, 0);

  console.log(`model: ${modelId}`);
  for (const [id, text] of todo) console.log(`  ${id} (${text.length}): ${text}`);
  console.log(`${todo.length} prompts, ${chars} characters${dryRun ? " (dry run: nothing sent)" : ""}`);
  if (dryRun || todo.length === 0) return;

  if (!apiKey) {
    console.error("حط ELEVENLABS_API_KEY في .env.local");
    process.exit(1);
  }
  if (!voiceId) {
    console.error("حط ELEVENLABS_VOICE_ID في .env.local");
    process.exit(1);
  }

  fs.mkdirSync(dir, { recursive: true });
  for (const [id, text] of todo) {
    const res = await fetch(`${base}/v1/text-to-speech/${encodeURIComponent(voiceId)}?output_format=mp3_44100_128`, {
      method: "POST",
      headers: { "xi-api-key": apiKey, "Content-Type": "application/json", Accept: "audio/mpeg" },
      body: JSON.stringify({ text, model_id: modelId, language_code: "ar" }),
    });
    if (res.status !== 200) {
      const body = (await res.json().catch(() => null)) as { detail?: { status?: string } } | null;
      console.error(`stopped at ${id}: HTTP ${res.status}${body?.detail?.status ? ` (${body.detail.status})` : ""}`);
      process.exit(1);
    }
    fs.writeFileSync(path.join(dir, `${id}.mp3`), Buffer.from(await res.arrayBuffer()));
    // saved after each one, so a stop halfway keeps what was already paid for
    manifest.prompts[id] = { sha256: sha(text), voiceId, modelId, chars: text.length, generatedAt: new Date().toISOString() };
    writeManifest(manifest);
    console.log(`  made ${id}.mp3`);
  }
  console.log("done");
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});

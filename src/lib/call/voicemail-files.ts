import { createReadStream } from "fs";
import fs from "fs/promises";
import path from "path";
import { Readable } from "stream";

/**
 * Voice messages left through «كلّمنا». They live under data/ (a volume on the server), never under
 * public/, and only the admin can play them. A stored path is always rebuilt and checked against
 * one exact shape before it touches the disk, so nothing can point outside the recordings folder.
 */

export const VOICEMAIL_MAX_BYTES = 5 * 1024 * 1024;

export type AudioKind = "webm" | "ogg" | "mp4";

const MIME: Record<string, AudioKind> = { "audio/webm": "webm", "audio/ogg": "ogg", "audio/mp4": "mp4" };
const REL_RE = /^calls\/voicemail\/\d{4}\/\d{2}\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(webm|ogg|mp4)$/;

// the paths below are built at run time and checked by resolve(); turbopackIgnore keeps the build
// from tracing the whole project because of them
const dataDir = () => path.join(process.cwd(), "data");
const startsWith = (head: Uint8Array, at: number, sig: number[]) => sig.every((b, i) => head[at + i] === b);

/** The recording's kind when its type and its first bytes agree; null otherwise. */
export function audioKind(mime: string, head: Uint8Array): AudioKind | null {
  const kind = MIME[mime.split(";")[0].trim().toLowerCase()];
  if (!kind) return null;
  if (kind === "webm") return startsWith(head, 0, [0x1a, 0x45, 0xdf, 0xa3]) ? kind : null; // EBML
  if (kind === "ogg") return startsWith(head, 0, [0x4f, 0x67, 0x67, 0x53]) ? kind : null; // OggS
  return startsWith(head, 4, [0x66, 0x74, 0x79, 0x70]) ? kind : null; // ....ftyp
}

/** Where a stored path points on disk, or null when it isn't one of ours. */
function resolve(relPath: string): string | null {
  if (!REL_RE.test(relPath)) return null;
  const full = path.resolve(dataDir(), relPath);
  const root = path.resolve(dataDir(), "calls", "voicemail") + path.sep;
  return full.startsWith(root) ? full : null;
}

/** Writes the recording and returns its path relative to data/. */
export async function saveVoicemail(callId: string, bytes: Uint8Array, kind: AudioKind, now = new Date()): Promise<string> {
  const yyyy = String(now.getUTCFullYear());
  const mm = String(now.getUTCMonth() + 1).padStart(2, "0");
  const rel = `calls/voicemail/${yyyy}/${mm}/${callId.toLowerCase()}.${kind}`;
  const full = resolve(rel);
  if (!full) throw new Error("bad recording path");
  await fs.mkdir(/*turbopackIgnore: true*/ path.dirname(full), { recursive: true });
  await fs.writeFile(/*turbopackIgnore: true*/ full, bytes, { flag: "wx" });
  return rel;
}

/** The recording as a stream; `range` (inclusive, already inside the file) reads only those bytes. */
export async function openVoicemail(
  relPath: string,
  range?: { start: number; end: number },
): Promise<{ stream: ReadableStream<Uint8Array>; size: number } | null> {
  const full = resolve(relPath);
  if (!full) return null;
  try {
    const stat = await fs.stat(/*turbopackIgnore: true*/ full);
    if (!stat.isFile()) return null;
    const stream = Readable.toWeb(createReadStream(/*turbopackIgnore: true*/ full, range)) as ReadableStream<Uint8Array>;
    return { stream, size: stat.size };
  } catch {
    return null;
  }
}

export async function deleteVoicemail(relPath: string): Promise<void> {
  const full = resolve(relPath);
  if (!full) return;
  await fs.rm(/*turbopackIgnore: true*/ full, { force: true });
}

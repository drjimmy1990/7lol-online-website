import { NextResponse } from "next/server";
import { recordOutcome } from "@/lib/call/outcome";
import { findCallByToken, finishCall } from "@/lib/call/store";
import { audioKind, deleteVoicemail, saveVoicemail, VOICEMAIL_MAX_BYTES } from "@/lib/call/voicemail-files";
import { clientIp, rateLimiter } from "@/lib/rate-limit";
import { readBodyBytes } from "@/lib/request-body";

/**
 * The recording itself: multipart with `audio` and `seconds`, sent with the call's token in
 * `x-call-token`. It's kept under data/ (never public), the call is marked done, and Mohamed gets
 * the lead, a notification and the n8n event.
 */
export const dynamic = "force-dynamic";

// the form around the file adds a little; anything past this is refused before it's read
const MAX_BODY = VOICEMAIL_MAX_BYTES + 64 * 1024;
// 5 per address; and from everyone, 20 per 10 minutes and 100 a day, so switching addresses can't
// fill the disk or Mohamed's phone
const limited = rateLimiter({ windowMs: 10 * 60 * 1000, perIp: 5, overall: 20 });
const daily = rateLimiter({ windowMs: 24 * 60 * 60 * 1000, perIp: 100 });
const NO_STORE = { "Cache-Control": "no-store" };

const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: NO_STORE });

export async function POST(request: Request) {
  // 1. only the browser that started this call, and only while it's open
  const token = request.headers.get("x-call-token")?.trim() || "";
  const call = token ? await findCallByToken(token) : null;
  // a voice message, or a live call Mohamed couldn't take (declined or no answer)
  if (!call || (call.kind !== "voicemail" && call.kind !== "live")) return json({ error: "not_found" }, 404);
  // it already arrived and the answer was lost on the way back: say so again, keep the first one
  if (call.status === "completed" && call.voicemailPath) return json({ ok: true }, 200);
  const waiting = call.kind === "voicemail" ? "started" : "unavailable";
  if (call.status !== waiting) return json({ error: "not_found" }, 404);

  // 2. a body that says it's too big isn't read, and doesn't count against the limit
  const declared = Number(request.headers.get("content-length"));
  if (Number.isFinite(declared) && declared > MAX_BODY) return json({ error: "too_large" }, 413);

  // 3.
  if (limited(clientIp(request)) || daily("all")) return json({ error: "rate_limited" }, 429);

  // 4. read at most MAX_BODY, then parse the form from those bytes
  const read = await readBodyBytes(request, MAX_BODY);
  if (!read.ok) return json({ error: read.status === 413 ? "too_large" : "bad_request" }, read.status);
  let form: FormData;
  try {
    form = await new Response(read.value, { headers: { "Content-Type": request.headers.get("content-type") ?? "" } }).formData();
  } catch {
    return json({ error: "bad_request" }, 400);
  }
  const audio = form.get("audio");
  if (!(audio instanceof Blob) || audio.size === 0) return json({ error: "no_audio" }, 400);
  if (audio.size > VOICEMAIL_MAX_BYTES) return json({ error: "too_large" }, 413);

  // 5. the type and the first bytes have to agree
  const bytes = new Uint8Array(await audio.arrayBuffer());
  const kind = audioKind(audio.type, bytes.subarray(0, 12));
  if (!kind) return json({ error: "type" }, 400);
  const seconds = Math.min(130, Math.max(1, Math.round(Number(form.get("seconds")) || 1)));
  const mime = audio.type.split(";")[0].trim().toLowerCase();

  // 6 and 7. keep the file, then close the call; if another request closed it first, undo
  let rel: string;
  try {
    rel = await saveVoicemail(call.id, bytes, kind);
  } catch {
    return json({ error: "conflict" }, 409);
  }
  const done = await finishCall(call.id, [waiting], "completed", { voicemailPath: rel, voicemailMime: mime, voicemailSeconds: seconds });
  if (!done) {
    await deleteVoicemail(rel);
    return json({ error: "conflict" }, 409);
  }

  // 8.
  await recordOutcome(done, "voicemail");
  return json({ ok: true }, 201);
}

import { NextResponse } from "next/server";
import { findCall, updateCall } from "@/lib/call/store";
import { deleteVoicemail, openVoicemail } from "@/lib/call/voicemail-files";
import { requireAdmin } from "@/lib/cms/auth";

/**
 * A voice message, for the admin only. Never cached, and served in byte ranges because Safari
 * won't play audio any other way. DELETE removes the file and clears it from the call.
 */
export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> };
const PRIVATE = { "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" };
const notFound = () => NextResponse.json({ error: "not_found" }, { status: 404, headers: PRIVATE });

/** `bytes=a-b`, `bytes=a-` or `bytes=-n`, one range only; "bad" when it lies outside the file. */
function parseRange(header: string | null, size: number): { start: number; end: number } | "bad" | null {
  const m = header?.trim().match(/^bytes=(\d*)-(\d*)$/);
  if (!m || (!m[1] && !m[2])) return null;
  let start: number;
  let end: number;
  if (!m[1]) {
    start = Math.max(0, size - Number(m[2]));
    end = size - 1;
  } else {
    start = Number(m[1]);
    end = m[2] ? Math.min(Number(m[2]), size - 1) : size - 1;
  }
  if (start >= size || start > end) return "bad";
  return { start, end };
}

export async function GET(request: Request, context: Context) {
  const denied = await requireAdmin(request);
  if (denied) return denied;
  const { id } = await context.params;
  const call = await findCall(id);
  if (!call?.voicemailPath) return notFound();

  const whole = await openVoicemail(call.voicemailPath);
  if (!whole) return notFound();
  const size = whole.size;
  const type = call.voicemailMime || "application/octet-stream";
  const range = parseRange(request.headers.get("range"), size);

  if (range === "bad") {
    await whole.stream.cancel().catch(() => {});
    return new Response(null, { status: 416, headers: { ...PRIVATE, "Content-Range": `bytes */${size}` } });
  }
  if (!range) {
    return new Response(whole.stream, {
      headers: { ...PRIVATE, "Content-Type": type, "Content-Length": String(size), "Accept-Ranges": "bytes" },
    });
  }

  await whole.stream.cancel().catch(() => {});
  const part = await openVoicemail(call.voicemailPath, range);
  if (!part) return notFound();
  return new Response(part.stream, {
    status: 206,
    headers: {
      ...PRIVATE,
      "Content-Type": type,
      "Content-Length": String(range.end - range.start + 1),
      "Content-Range": `bytes ${range.start}-${range.end}/${size}`,
      "Accept-Ranges": "bytes",
    },
  });
}

export async function DELETE(request: Request, context: Context) {
  const denied = await requireAdmin(request);
  if (denied) return denied;
  const { id } = await context.params;
  const call = await findCall(id);
  if (!call) return notFound();
  try {
    if (call.voicemailPath) await deleteVoicemail(call.voicemailPath);
    await updateCall(call.id, { voicemailPath: null, voicemailMime: null, voicemailSeconds: null });
  } catch (err) {
    console.error("[calls] could not delete a recording:", err);
    return NextResponse.json({ error: "server" }, { status: 500 });
  }
  return new Response(null, { status: 204, headers: PRIVATE });
}

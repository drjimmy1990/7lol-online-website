import { NextResponse } from "next/server";
import { z } from "zod";
import { iceServers } from "@/lib/call/ice";
import { requireCallsAccess } from "@/lib/call/device-auth";
import { updateDevice } from "@/lib/call/devices";
import { hub } from "@/lib/call/live";
import { signalSchema } from "@/lib/call/limits";
import { finishCall, updateCall } from "@/lib/call/store";
import { sseResponse } from "@/lib/call/sse";
import { errorLabel } from "@/lib/error-label";
import { readJsonBody } from "@/lib/request-body";

/**
 * Mohamed's side of live calls. GET: every open admin page listens here (that is also how the site
 * knows a device can ring): hello, ring, taken, cancel, and the caller's answer, ICE and hang-up.
 * A page passes `?tab=<uuid>`, the same on every reconnect, so a call it answered survives a drop.
 * POST: answer (the first device wins; it and the caller then get ICE servers), decline, and the
 * answering device's offer, ICE candidates and hang-up (`failed`: no audio ever got through).
 */
export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store" };
const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: NO_STORE });

const id = z.string().uuid();
const schema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("answer"), callId: id, streamId: id }),
  z.object({ action: z.literal("decline"), callId: id }),
  z.object({ action: z.literal("offer"), callId: id, streamId: id, sdp: signalSchema.sdp }),
  z.object({ action: z.literal("ice"), callId: id, streamId: id, candidate: signalSchema.candidate }),
  z.object({ action: z.literal("hangup"), callId: id, streamId: id, failed: z.boolean().optional() }),
]);

export async function GET(request: Request) {
  const caller = await requireCallsAccess(request);
  if (caller instanceof NextResponse) return caller;
  if (caller.kind === "device") void updateDevice(caller.device.id, { seen: true }).catch(() => {});
  const tab = new URL(request.url).searchParams.get("tab");
  return sseResponse(request, (send) => hub().attachAdmin(send, tab && id.safeParse(tab).success ? tab : null).detach);
}

export async function POST(request: Request) {
  const caller = await requireCallsAccess(request);
  if (caller instanceof NextResponse) return caller;
  const read = await readJsonBody(request, 24 * 1024);
  if (!read.ok) return json({ error: "bad_request" }, read.status);
  const parsed = schema.safeParse(read.value);
  if (!parsed.success) return json({ error: "invalid" }, 400);
  const msg = parsed.data;
  const h = hub();

  if (msg.action === "answer") {
    const got = h.answer(msg.callId, msg.streamId);
    if (got === "taken") return json({ error: "taken" }, 409);
    if (got === "gone") return json({ error: "gone" }, 404);
    // the call is his now: both browsers get the relay's credentials for it
    const servers = await iceServers(msg.callId);
    if (!h.answered(msg.callId, msg.streamId, servers)) return json({ error: "gone" }, 404);
    try {
      await updateCall(msg.callId, { status: "answered", answeredAt: new Date().toISOString() });
    } catch (err) {
      console.error("[calls] could not mark a live call answered:", errorLabel(err));
    }
    return json({ iceServers: servers });
  }
  if (msg.action === "decline") return h.decline(msg.callId) ? json({ ok: true }) : json({ error: "gone" }, 404);
  const ok =
    msg.action === "hangup"
      ? h.fromAdmin(msg.callId, msg.streamId, { type: "hangup", failed: msg.failed === true })
      : msg.action === "offer"
        ? h.fromAdmin(msg.callId, msg.streamId, { type: "offer", sdp: msg.sdp })
        : h.fromAdmin(msg.callId, msg.streamId, { type: "ice", candidate: msg.candidate });
  if (ok && msg.action === "hangup" && msg.failed) await waitForVoicemail(msg.callId);
  return ok ? json({ ok: true }) : json({ error: "not_in_call" }, 409);
}

/** No audio got through: the row waits for the caller's voice message before anyone answers back. */
async function waitForVoicemail(callId: string) {
  try {
    await finishCall(callId, ["answered", "ringing"], "unavailable");
  } catch (err) {
    console.error("[calls] could not mark a live call unavailable:", errorLabel(err));
  }
}

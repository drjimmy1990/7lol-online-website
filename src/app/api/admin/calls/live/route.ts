import { NextResponse } from "next/server";
import { z } from "zod";
import { iceServers } from "@/lib/call/ice";
import { hub } from "@/lib/call/live";
import { signalSchema } from "@/lib/call/limits";
import { updateCall } from "@/lib/call/store";
import { sseResponse } from "@/lib/call/sse";
import { requireAdmin } from "@/lib/cms/auth";
import { errorLabel } from "@/lib/error-label";
import { readJsonBody } from "@/lib/request-body";

/**
 * Mohamed's side of live calls. GET: every open admin page listens here (that is also how the site
 * knows a device can ring): hello, ring, taken, cancel, and the caller's answer, ICE and hang-up.
 * POST: answer (the first device wins and gets ICE servers), decline, and the answering device's
 * offer, ICE candidates and hang-up.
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
  z.object({ action: z.literal("hangup"), callId: id, streamId: id }),
]);

export async function GET(request: Request) {
  const denied = await requireAdmin(request);
  if (denied) return denied;
  return sseResponse(request, (send) => hub().attachAdmin(send).detach);
}

export async function POST(request: Request) {
  const denied = await requireAdmin(request);
  if (denied) return denied;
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
    try {
      await updateCall(msg.callId, { status: "answered", answeredAt: new Date().toISOString() });
    } catch (err) {
      console.error("[calls] could not mark a live call answered:", errorLabel(err));
    }
    return json({ iceServers: await iceServers(msg.callId) });
  }
  if (msg.action === "decline") return h.decline(msg.callId) ? json({ ok: true }) : json({ error: "gone" }, 404);
  const ok =
    msg.action === "hangup"
      ? h.fromAdmin(msg.callId, msg.streamId, { type: "hangup" })
      : msg.action === "offer"
        ? h.fromAdmin(msg.callId, msg.streamId, { type: "offer", sdp: msg.sdp })
        : h.fromAdmin(msg.callId, msg.streamId, { type: "ice", candidate: msg.candidate });
  return ok ? json({ ok: true }) : json({ error: "not_in_call" }, 409);
}

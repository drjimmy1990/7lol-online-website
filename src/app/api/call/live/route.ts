import { NextResponse } from "next/server";
import { z } from "zod";
import { hub, ownerAvailable } from "@/lib/call/live";
import { ringSeconds } from "@/lib/call/live-hub";
import { phone as pushAllowed } from "@/lib/call/outcome";
import { sendPush } from "@/lib/call/push";
import { createCall, findCallByToken, finishCall, getCallSettings, setCallContact, updateCall } from "@/lib/call/store";
import { sweepNowAndThen } from "@/lib/call/sweep";
import { normalizeEmail, normalizePhone } from "@/lib/contact-format";
import { errorLabel } from "@/lib/error-label";
import { clientIp, rateLimiter } from "@/lib/rate-limit";
import { readJsonBody } from "@/lib/request-body";

/**
 * Option 2: «كلّم محمد بنفسه». With the caller's card (and, from the assistant, the conversation so
 * far), it rings every admin page that is open and his devices, if he can take the call now. The
 * token that comes back is for this call only: its stream, its signaling, and a voice message if
 * he can't answer. Not available: `{available:false}`, and the caller leaves a voice message.
 * The relay's credentials come on the call's stream once he answers, never with the ring.
 * From the assistant's hand-over, the assistant call's own token comes too: the name and number typed
 * here are put on that call as well, so its row says who it was.
 */
export const dynamic = "force-dynamic";

// three rings per address an hour, and 30 from everyone
const limited = rateLimiter({ windowMs: 60 * 60 * 1000, perIp: 3, overall: 30 });
const NO_STORE = { "Cache-Control": "no-store" };
const CONTEXT_MAX = 1500;

const schema = z.object({
  name: z.string().trim().min(2).max(80),
  phone: z.string().max(40),
  email: z.string().max(160).optional(),
  page: z.string().trim().max(300).optional(),
  website: z.string().max(200).optional(),
  // any length (the body is capped at 16 KB): only the last part is kept
  context: z.string().optional(),
  // the assistant call this rings from, when it's the assistant's hand-over
  assistantToken: z.string().max(64).optional(),
});

// the hand-over comes right after the assistant's call ends
const HANDOVER_MS = 10 * 60 * 1000;

const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: NO_STORE });
const NOT_NOW = { available: false };

export async function POST(request: Request) {
  const read = await readJsonBody(request, 16 * 1024);
  if (!read.ok) return json({ error: "bad_request" }, read.status);
  const parsed = schema.safeParse(read.value);
  if (!parsed.success) return json({ error: "invalid" }, 400);
  const { name, page, website } = parsed.data;
  if (website) return json(NOT_NOW);

  const phone = normalizePhone(parsed.data.phone);
  if (!("phone" in phone)) return json({ error: "contact", reason: phone.error }, 400);
  const email = normalizeEmail(parsed.data.email ?? "");
  if (email === null) return json({ error: "email" }, 400);
  // the assistant conversation so far, as plain text, last lines kept
  const context = (parsed.data.context ?? "").replace(/\r/g, "").trim().slice(-CONTEXT_MAX);

  try {
    // off: nothing counted, nothing saved
    if (!(await getCallSettings()).ownerAvailable) return json(NOT_NOW);
  } catch (err) {
    console.error("[calls] could not read the call settings:", errorLabel(err));
    return json(NOT_NOW);
  }
  if (limited(clientIp(request))) return json({ error: "rate_limited" }, 429);
  void sweepNowAndThen();

  try {
    if (!(await ownerAvailable())) return json(NOT_NOW);
    const { call, token } = await createCall({ kind: "live", page: page || "/", name, contact: phone.phone, email });
    await updateCall(call.id, { status: "ringing", ...(context ? { aiTranscript: context } : {}) });
    await nameAssistantCall(parsed.data.assistantToken, { name, contact: phone.phone, email });
    // the check and the ring happen together in the hub: a second caller who got this far loses
    if (!hub().ring({ id: call.id, name, contact: phone.phone, email, context })) {
      await finishCall(call.id, ["ringing"], "unavailable");
      return json({ available: false, token });
    }
    if (pushAllowed("ring")) {
      void sendPush({
        title: "مكالمة جاية",
        body: `${name} · ${phone.phone}`,
        url: `/admin?tab=calls&call=${call.id}`,
        tag: `call-${call.id}`,
        requireInteraction: true,
      });
    }
    return json({ available: true, token, ringSeconds: ringSeconds() }, 201);
  } catch (err) {
    console.error("[calls] could not start a live call:", errorLabel(err));
    return json({ error: "server" }, 500);
  }
}

/**
 * The assistant call this hand-over came from gets the caller's name and number, if it has none yet
 * (no lead: the live call makes it). Only the visitor holds that token. Never stops the ring.
 */
async function nameAssistantCall(token: string | undefined, who: { name: string; contact: string; email: string }) {
  if (!token) return;
  try {
    const ai = await findCallByToken(token.trim());
    if (ai?.kind === "ai") await setCallContact(ai.id, who, { endedSince: new Date(Date.now() - HANDOVER_MS) });
  } catch (err) {
    console.error("[calls] could not name the assistant call:", errorLabel(err));
  }
}

import { NextResponse } from "next/server";
import { z } from "zod";
import { aiConfigured, mintConversationToken } from "@/lib/call/elevenlabs";
import { createCall, getCallSettings } from "@/lib/call/store";
import { sweepNowAndThen } from "@/lib/call/sweep";
import { errorLabel } from "@/lib/error-label";
import { clientIp, rateLimiter } from "@/lib/rate-limit";
import { readJsonBody } from "@/lib/request-body";

/**
 * Option 1: a call with the assistant. When Mohamed has it on and this address hasn't had two
 * today, the server asks ElevenLabs for a token for this one call and keeps the conversation's id,
 * so the summary can be fetched afterwards without trusting the browser. Anything else answers
 * `available: false`, and the visitor hears «المساعد واقف».
 */
export const dynamic = "force-dynamic";

// two assistant calls per address a day, and 20 tokens a day from everyone: the agent's own daily
// limit (4 calls) caps the minutes, this caps tokens that never become a call
const limited = rateLimiter({ windowMs: 24 * 60 * 60 * 1000, perIp: 2, overall: 20 });

const schema = z.object({
  page: z.string().trim().max(300).optional(),
  website: z.string().max(200).optional(),
});

const NO_STORE = { "Cache-Control": "no-store" };
const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: NO_STORE });
const unavailable = () => json({ available: false });

export async function POST(request: Request) {
  const read = await readJsonBody(request, 4 * 1024);
  if (!read.ok) return json({ error: "bad_request" }, read.status);
  const parsed = schema.safeParse(read.value);
  if (!parsed.success) return json({ error: "invalid" }, 400);
  if (parsed.data.website) return unavailable();

  try {
    const settings = await getCallSettings();
    // off doesn't count toward the visitor's two
    if (!settings.aiEnabled || !aiConfigured()) return unavailable();
  } catch (err) {
    console.error("[calls] could not read the call settings:", errorLabel(err));
    return unavailable();
  }
  if (limited(clientIp(request))) return unavailable();
  void sweepNowAndThen();

  const minted = await mintConversationToken();
  if (!minted.ok) return unavailable();
  try {
    const { token } = await createCall({
      kind: "ai",
      page: parsed.data.page || "/",
      name: "",
      contact: "",
      email: "",
      providerConversationId: minted.conversationId,
    });
    return json({ available: true, token, conversationToken: minted.token }, 201);
  } catch (err) {
    console.error("[calls] could not start an assistant call:", errorLabel(err));
    return unavailable();
  }
}

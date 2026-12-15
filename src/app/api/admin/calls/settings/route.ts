import { NextResponse } from "next/server";
import { z } from "zod";
import { requireCallsAccess } from "@/lib/call/device-auth";
import { aiConfigured } from "@/lib/call/elevenlabs";
import { relayConfigured } from "@/lib/call/ice";
import { getCallSettings, setCallSetting } from "@/lib/call/store";
import { errorLabel } from "@/lib/error-label";
import { readJsonBody } from "@/lib/request-body";

/**
 * The Calls tab's switches: the assistant on or off, and Mohamed taking live calls (option 2).
 * `relay` says whether a TURN relay is set up, without which a phone on mobile data often can't hear.
 */
export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store" };
const schema = z.object({ aiEnabled: z.boolean().optional(), ownerAvailable: z.boolean().optional() }).strict();

async function current() {
  const s = await getCallSettings();
  return { aiEnabled: s.aiEnabled, ownerAvailable: s.ownerAvailable, aiConfigured: aiConfigured(), relay: relayConfigured() };
}

export async function GET(request: Request) {
  const caller = await requireCallsAccess(request);
  if (caller instanceof NextResponse) return caller;
  try {
    return NextResponse.json(await current(), { headers: NO_STORE });
  } catch (err) {
    console.error("[calls] could not read the call settings:", errorLabel(err));
    return NextResponse.json({ error: "server" }, { status: 500, headers: NO_STORE });
  }
}

export async function POST(request: Request) {
  const caller = await requireCallsAccess(request);
  if (caller instanceof NextResponse) return caller;
  const read = await readJsonBody(request, 1024);
  if (!read.ok) return NextResponse.json({ error: "bad_request" }, { status: read.status, headers: NO_STORE });
  const parsed = schema.safeParse(read.value);
  if (!parsed.success) return NextResponse.json({ error: "invalid" }, { status: 400, headers: NO_STORE });
  try {
    if (parsed.data.aiEnabled !== undefined) await setCallSetting("ai_enabled", parsed.data.aiEnabled);
    if (parsed.data.ownerAvailable !== undefined) await setCallSetting("owner_available", parsed.data.ownerAvailable);
    return NextResponse.json(await current(), { headers: NO_STORE });
  } catch (err) {
    console.error("[calls] could not save the call settings:", errorLabel(err));
    return NextResponse.json({ error: "server" }, { status: 500, headers: NO_STORE });
  }
}

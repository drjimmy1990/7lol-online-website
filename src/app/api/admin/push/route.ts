import { NextResponse } from "next/server";
import { z } from "zod";
import { pushPublicKey } from "@/lib/call/push";
import { deletePushSub, listPushSubs, savePushSub } from "@/lib/call/store";
import { requireAdmin } from "@/lib/cms/auth";
import { readJsonBody } from "@/lib/request-body";

/**
 * Mohamed's devices for call notifications. GET says whether push is set up on the server and
 * how many devices get it; POST adds this browser, DELETE removes it.
 */
export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store" };
const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: NO_STORE });

const endpoint = z
  .string()
  .max(1000)
  .refine((v) => {
    try {
      return new URL(v).protocol === "https:";
    } catch {
      return false;
    }
  });
const key = z.string().regex(/^[A-Za-z0-9_-]{1,200}={0,2}$/);
const subscribe = z.object({ endpoint, keys: z.object({ p256dh: key, auth: key }) });
const unsubscribe = z.object({ endpoint });

export async function GET(request: Request) {
  const denied = await requireAdmin(request);
  if (denied) return denied;
  try {
    return json({ publicKey: pushPublicKey(), devices: (await listPushSubs()).length });
  } catch (err) {
    console.error("[push] could not read the devices:", err);
    return json({ error: "server" }, 500);
  }
}

export async function POST(request: Request) {
  const denied = await requireAdmin(request);
  if (denied) return denied;
  const read = await readJsonBody(request, 4 * 1024);
  if (!read.ok) return json({ error: "bad_request" }, read.status);
  const parsed = subscribe.safeParse(read.value);
  if (!parsed.success) return json({ error: "invalid" }, 400);
  try {
    await savePushSub({
      endpoint: parsed.data.endpoint,
      p256dh: parsed.data.keys.p256dh,
      auth: parsed.data.keys.auth,
      userAgent: (request.headers.get("user-agent") ?? "").slice(0, 200),
    });
  } catch (err) {
    console.error("[push] could not save a device:", err);
    return json({ error: "server" }, 500);
  }
  return json({ ok: true }, 201);
}

export async function DELETE(request: Request) {
  const denied = await requireAdmin(request);
  if (denied) return denied;
  const read = await readJsonBody(request, 4 * 1024);
  if (!read.ok) return json({ error: "bad_request" }, read.status);
  const parsed = unsubscribe.safeParse(read.value);
  if (!parsed.success) return json({ error: "invalid" }, 400);
  try {
    await deletePushSub(parsed.data.endpoint);
  } catch (err) {
    console.error("[push] could not remove a device:", err);
    return json({ error: "server" }, 500);
  }
  return new Response(null, { status: 204, headers: NO_STORE });
}

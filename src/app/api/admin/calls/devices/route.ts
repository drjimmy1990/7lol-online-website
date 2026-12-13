import { NextResponse } from "next/server";
import { z } from "zod";
import { deleteDevice, listDevices } from "@/lib/call/devices";
import { fcmConfigured } from "@/lib/call/fcm";
import { createPairing } from "@/lib/call/pairing";
import { requireAdmin } from "@/lib/cms/auth";
import { errorLabel } from "@/lib/error-label";

/**
 * The admin's «Phones»: GET the paired phones (never a token), POST a one-time pairing code
 * (it replaces any earlier one), DELETE ?id= to remove a phone at once. Admin only.
 */
export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store" };
const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: NO_STORE });

export async function GET(request: Request) {
  const denied = await requireAdmin(request);
  if (denied) return denied;
  try {
    const devices = (await listDevices()).map(({ id, name, createdAt, lastSeenAt }) => ({ id, name, createdAt, lastSeenAt }));
    return json({ devices, fcm: fcmConfigured() });
  } catch (err) {
    console.error("[app] could not list the phones:", errorLabel(err));
    return json({ error: "server" }, 500);
  }
}

export async function POST(request: Request) {
  const denied = await requireAdmin(request);
  if (denied) return denied;
  return json(createPairing());
}

export async function DELETE(request: Request) {
  const denied = await requireAdmin(request);
  if (denied) return denied;
  const id = new URL(request.url).searchParams.get("id") ?? "";
  if (!z.string().uuid().safeParse(id).success) return json({ error: "invalid" }, 400);
  try {
    return (await deleteDevice(id)) ? json({ ok: true }) : json({ error: "gone" }, 404);
  } catch (err) {
    console.error("[app] could not remove a phone:", errorLabel(err));
    return json({ error: "server" }, 500);
  }
}

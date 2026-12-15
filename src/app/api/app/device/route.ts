import { NextResponse } from "next/server";
import { z } from "zod";
import { requireDevice } from "@/lib/call/device-auth";
import { deleteDevice, updateDevice } from "@/lib/call/devices";
import { errorLabel } from "@/lib/error-label";
import { readJsonBody } from "@/lib/request-body";

/** The paired phone itself: POST a new name or FCM token (also marks it seen), DELETE to unpair. */
export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store" };
const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: NO_STORE });

const schema = z.object({ name: z.string().trim().min(1).max(60).optional(), fcmToken: z.string().min(20).max(512).optional() }).strict();

export async function POST(request: Request) {
  const device = await requireDevice(request);
  if (device instanceof NextResponse) return device;
  const read = await readJsonBody(request, 1024);
  if (!read.ok) return json({ error: "invalid" }, read.status === 413 ? 413 : 400);
  const parsed = schema.safeParse(read.value);
  if (!parsed.success) return json({ error: "invalid" }, 400);
  try {
    const saved = await updateDevice(device.id, { ...parsed.data, seen: true });
    if (!saved) return json({ error: "Unauthorized" }, 401);
    return json({ ok: true, deviceId: saved.id });
  } catch (err) {
    console.error("[app] could not update a phone:", errorLabel(err));
    return json({ error: "server" }, 500);
  }
}

export async function DELETE(request: Request) {
  const device = await requireDevice(request);
  if (device instanceof NextResponse) return device;
  try {
    await deleteDevice(device.id);
    return json({ ok: true });
  } catch (err) {
    console.error("[app] could not unpair a phone:", errorLabel(err));
    return json({ error: "server" }, 500);
  }
}

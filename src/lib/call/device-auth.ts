import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/cms/auth";
import { type AppDevice, findDeviceByToken } from "./devices";

/**
 * Who may use the calls routes: the admin (cookie or API key, unchanged), or a paired phone with
 * its device token. A request that sends the token header is judged by the token alone, so a
 * phone's token never borrows a cookie. The token opens only the routes that call these helpers.
 */

export const DEVICE_HEADER = "x-device-token";

export type CallsCaller = { kind: "admin" } | { kind: "device"; device: AppDevice };

const NO_STORE = { "Cache-Control": "no-store" };

export async function requireDevice(request: Request): Promise<AppDevice | NextResponse> {
  const token = request.headers.get(DEVICE_HEADER)?.trim();
  if (!token) return NextResponse.json({ error: "Unauthorized" }, { status: 401, headers: NO_STORE });
  let device: AppDevice | null;
  try {
    device = await findDeviceByToken(token);
  } catch {
    // a store outage must not look like an unpairing: the app forgets its token on a 401
    return NextResponse.json({ error: "server" }, { status: 503, headers: NO_STORE });
  }
  return device ?? NextResponse.json({ error: "Unauthorized" }, { status: 401, headers: NO_STORE });
}

export async function requireCallsAccess(request: Request): Promise<CallsCaller | NextResponse> {
  if (request.headers.has(DEVICE_HEADER)) {
    const device = await requireDevice(request);
    return device instanceof NextResponse ? device : { kind: "device", device };
  }
  const denied = await requireAdmin(request);
  return denied ?? { kind: "admin" };
}

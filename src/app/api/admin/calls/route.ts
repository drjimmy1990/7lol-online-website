import { NextResponse } from "next/server";
import { listCalls } from "@/lib/call/store";
import { requireAdmin } from "@/lib/cms/auth";

/** The latest 100 calls for the admin's Calls tab. */
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const denied = await requireAdmin(request);
  if (denied) return denied;
  try {
    return NextResponse.json({ calls: await listCalls(100) }, { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    console.error("[calls] could not list calls:", err);
    return NextResponse.json({ error: "server" }, { status: 500 });
  }
}

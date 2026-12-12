import { NextResponse } from "next/server";
import { sendPush } from "@/lib/call/push";
import { requireAdmin } from "@/lib/cms/auth";

/** A test notification to every device, so Mohamed can see it works before a real call. */
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const denied = await requireAdmin(request);
  if (denied) return denied;
  const result = await sendPush({
    title: "تجربة إشعار",
    body: "الإشعارات شغالة على الجهاز ده",
    url: "/admin?tab=calls",
    tag: "push-test",
  });
  return NextResponse.json(result, { headers: { "Cache-Control": "no-store" } });
}

import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/cms/auth";
import { updateLeadStatus } from "@/lib/cms/repository";
import { leadPatchSchema } from "@/lib/cms/validators";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const denied = await requireAdmin(request);
  if (denied) return denied;

  try {
    const { id } = await context.params;
    const body = await request.json();
    const parsed = leadPatchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid lead status" }, { status: 400 });
    }
    const updated = await updateLeadStatus(id, parsed.data.status);
    if (!updated) {
      return NextResponse.json({ error: "Lead not found" }, { status: 404 });
    }
    return NextResponse.json({ lead: updated });
  } catch {
    return NextResponse.json({ error: "Failed to update lead" }, { status: 400 });
  }
}

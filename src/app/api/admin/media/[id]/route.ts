import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/cms/auth";
import { deleteMediaAsset } from "@/lib/cms/repository";
import { deleteStoredImage } from "@/lib/cms/storage";

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const denied = await requireAdmin(request);
  if (denied) return denied;

  const { id } = await context.params;
  const deleted = await deleteMediaAsset(id);
  if (!deleted) {
    return NextResponse.json({ error: "Media asset not found" }, { status: 404 });
  }

  await deleteStoredImage(deleted.filename);
  return NextResponse.json({ ok: true });
}

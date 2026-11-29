import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/cms/auth";
import { listMedia, recordMediaAsset } from "@/lib/cms/repository";
import { processAndStoreImage } from "@/lib/cms/storage";

export async function GET(request: Request) {
  const denied = await requireAdmin(request);
  if (denied) return denied;
  const media = await listMedia();
  return NextResponse.json({ media });
}

export async function POST(request: Request) {
  const denied = await requireAdmin(request);
  if (denied) return denied;

  try {
    const formData = await request.formData();
    const file = formData.get("file");
    const altAr = String(formData.get("altAr") ?? "").trim();
    const altEn = String(formData.get("altEn") ?? "").trim();

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Missing image file field" }, { status: 400 });
    }

    const stored = await processAndStoreImage(file);
    const asset = await recordMediaAsset({
      filename: stored.filename,
      originalName: stored.originalName,
      url: stored.url,
      mimeType: stored.mimeType,
      bytes: stored.bytes,
      width: stored.width,
      height: stored.height,
      altAr,
      altEn,
    });

    return NextResponse.json({ asset }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Upload failed";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

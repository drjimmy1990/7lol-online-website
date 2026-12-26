import fs from "fs/promises";
import path from "path";
import sharp from "sharp";
import { NextResponse } from "next/server";
import { resolveStoredImagePath } from "@/lib/cms/storage";
import { THUMB_WIDTHS, type ThumbWidth, thumbSource } from "@/lib/thumb";

export const dynamic = "force-dynamic";

// the home page shows three of these at two widths; a few more for covers that change
const cache = new Map<string, Buffer>();
const CACHE_MAX = 48;

/** A small WebP of one of the site's own pictures: `?src=/og/night.jpg&w=640`. See lib/thumb.ts for what it serves. */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const src = url.searchParams.get("src") ?? "";
  const width = Number(url.searchParams.get("w")) as ThumbWidth;
  const source = thumbSource(src);
  if (!source || !THUMB_WIDTHS.includes(width)) return NextResponse.json({ error: "Invalid picture" }, { status: 400 });

  const file = source.kind === "og" ? path.join(process.cwd(), "public", "og", source.file) : resolveStoredImagePath(source.segments);
  if (!file) return NextResponse.json({ error: "Invalid picture" }, { status: 400 });

  const key = `${src}@${width}`;
  let out = cache.get(key);
  if (!out) {
    try {
      out = await sharp(await fs.readFile(file)).resize({ width, withoutEnlargement: true }).webp({ quality: 72 }).toBuffer();
    } catch {
      return NextResponse.json({ error: "Picture not found" }, { status: 404 });
    }
    if (cache.size >= CACHE_MAX) cache.delete(cache.keys().next().value as string);
    cache.set(key, out);
  }
  return new NextResponse(new Uint8Array(out), {
    status: 200,
    headers: {
      "Content-Type": "image/webp",
      // a week: a share card can be redrawn under the same name
      "Cache-Control": "public, max-age=604800, stale-while-revalidate=86400",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

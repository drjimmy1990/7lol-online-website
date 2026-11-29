import { renderGuideOgImage } from "@/lib/seo/guide-og";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const slug = searchParams.get("slug")?.trim() || "";
  return renderGuideOgImage(slug);
}

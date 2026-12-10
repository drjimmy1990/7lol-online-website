import { spriteSVG } from "@/components/work/project-tools";

export const dynamic = "force-static";

/** The tool logos on the project pages, as one SVG sprite. Pages link it with a content hash (?v=), so it can be cached for a year. */
export function GET() {
  return new Response(spriteSVG(), {
    headers: {
      "Content-Type": "image/svg+xml; charset=utf-8",
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}

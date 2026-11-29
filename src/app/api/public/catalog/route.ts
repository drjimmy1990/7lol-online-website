import { NextResponse } from "next/server";
import { listPosts, listSolutions } from "@/lib/cms/repository";

export const dynamic = "force-dynamic";

export async function GET() {
  const [posts, solutions] = await Promise.all([listPosts(), listSolutions()]);
  return NextResponse.json({
    posts: posts.map((p) => ({
      slug: p.slug,
      category: p.category,
      titleAr: p.titleAr,
      titleEn: p.titleEn,
    })),
    solutions: solutions.map((s) => ({
      slug: s.slug,
      pillar: s.pillar,
      badgeAr: s.badgeAr,
      badgeEn: s.badgeEn,
      titleAr: s.titleAr,
      titleEn: s.titleEn,
      stack: s.stack,
    })),
  });
}

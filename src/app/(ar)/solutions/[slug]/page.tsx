import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getSolutionBySlug, listSolutions } from "@/lib/cms/repository";
import { SolutionDetailView } from "@/components/solutions/solution-detail-view";
import { JsonLd } from "@/components/seo/json-ld";
import { buildPageMetadata } from "@/lib/seo/config";
import { buildSolutionDetailJsonLd } from "@/lib/seo/json-ld";

export const revalidate = 300;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const solution = await getSolutionBySlug(slug);
  if (!solution) return { title: "الحل غير موجود", robots: { index: false, follow: false } };

  return buildPageMetadata({
    locale: "ar",
    arPath: `/solutions/${solution.slug}`,
    title: solution.titleAr,
    description: solution.summaryAr,
    image: solution.coverImageUrl,
  });
}

export default async function SolutionDetailPageAr({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [solution, all] = await Promise.all([getSolutionBySlug(slug), listSolutions()]);
  if (!solution) notFound();
  const related = all.filter((s) => s.slug !== solution.slug).slice(0, 3);
  return (
    <>
      <JsonLd data={buildSolutionDetailJsonLd(solution, "ar")} />
      <SolutionDetailView solution={solution} related={related} />
    </>
  );
}

import type { Metadata } from "next";
import { listSolutions } from "@/lib/cms/repository";
import { SolutionsCatalogView } from "@/components/solutions/solutions-catalog-view";
import { JsonLd } from "@/components/seo/json-ld";
import { buildPageMetadata } from "@/lib/seo/config";
import { buildSolutionsHubJsonLd } from "@/lib/seo/json-ld";

export const revalidate = 300;

export const metadata: Metadata = buildPageMetadata({
  locale: "en",
  arPath: "/solutions",
  title: "Solutions & Production Systems",
  description:
    "Explore custom websites, mobile apps, restaurant POS, multi-portal legal/clinic OS, WhatsApp AI bots, and RAG pipelines by 7lol.online.",
});

export default async function SolutionsPageEn() {
  const solutions = await listSolutions();
  return (
    <>
      <JsonLd data={buildSolutionsHubJsonLd(solutions, "en")} />
      <SolutionsCatalogView solutions={solutions} />
    </>
  );
}

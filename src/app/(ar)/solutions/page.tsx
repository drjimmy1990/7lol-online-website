import type { Metadata } from "next";
import { listSolutions } from "@/lib/cms/repository";
import { SolutionsCatalogView } from "@/components/solutions/solutions-catalog-view";
import { JsonLd } from "@/components/seo/json-ld";
import { buildPageMetadata } from "@/lib/seo/config";
import { buildSolutionsHubJsonLd } from "@/lib/seo/json-ld";

export const revalidate = 300;

export const metadata: Metadata = buildPageMetadata({
  locale: "ar",
  arPath: "/solutions",
  title: "كتالوج الحلول والأنظمة المخصصة",
  description:
    "استعرض مواقع الويب، تطبيقات الموبايل، أنظمة إدارة المطاعم والعيادات والمكاتب، وبوتات واتساب والذكاء الاصطناعي من حلول أونلاين.",
});

export default async function SolutionsPageAr() {
  const solutions = await listSolutions();
  return (
    <>
      <JsonLd data={buildSolutionsHubJsonLd(solutions, "ar")} />
      <SolutionsCatalogView solutions={solutions} />
    </>
  );
}

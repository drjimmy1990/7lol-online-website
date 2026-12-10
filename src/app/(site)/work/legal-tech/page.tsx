import type { Metadata } from "next";
import { LegalWork } from "@/components/work/legal-work";
import { legalMarkup } from "@/components/work/legal-markup";
import { whatsappHref } from "@/lib/contact";
import { JsonLd } from "@/components/seo/json-ld";
import { buildPageMetadata } from "@/lib/seo/config";
import { buildProjectPageJsonLd } from "@/lib/seo/json-ld";

const TITLE = "منصة قانونية بتفهم الأنظمة";
const DESCRIPTION =
  "منصة للمكاتب والمحامين: القضايا والجلسات والمستندات والفواتير في مكان واحد، ومكتبة أنظمة سعودية متوصّلة ببعضها، ومساعد بيجاوب من النص نفسه.";

export const metadata: Metadata = buildPageMetadata({
  locale: "ar",
  arPath: "/work/legal-tech",
  title: TITLE,
  description: DESCRIPTION,
  image: "/og/work-legal-tech.jpg",
});

export default function LegalTechPage() {
  return (
    <>
      <JsonLd data={buildProjectPageJsonLd({ path: "/work/legal-tech", title: TITLE, description: DESCRIPTION })} />
      <LegalWork html={legalMarkup({ whatsappHref: whatsappHref(), year: new Date().getFullYear() })} />
    </>
  );
}

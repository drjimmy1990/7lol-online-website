import type { Metadata } from "next";
import { LegalWork } from "@/components/work/legal-work";
import { legalMarkup } from "@/components/work/legal-markup";
import { whatsappHref } from "@/lib/contact";
import { buildPageMetadata } from "@/lib/seo/config";

export const metadata: Metadata = buildPageMetadata({
  locale: "ar",
  arPath: "/work/legal-tech",
  title: "منصة قانونية بتفهم الأنظمة",
  description:
    "منصة للمكاتب والمحامين والشركات والأفراد: القضايا والجلسات والمستندات والفواتير في مكان واحد، ومكتبة أنظمة سعودية متوصّلة ببعضها، ومساعد بيجاوب من النص نفسه.",
});

export default function LegalTechPage() {
  return <LegalWork html={legalMarkup({ whatsappHref: whatsappHref(), year: new Date().getFullYear() })} />;
}

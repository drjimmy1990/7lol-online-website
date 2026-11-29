import type { Metadata } from "next";
import { StartScoperView } from "@/components/start/start-scoper-view";
import { JsonLd } from "@/components/seo/json-ld";
import { buildPageMetadata, absoluteUrl } from "@/lib/seo/config";
import { buildBreadcrumbJsonLd } from "@/lib/seo/json-ld";

export const metadata: Metadata = buildPageMetadata({
  locale: "ar",
  arPath: "/start",
  title: "ابدأ مشروعك وحدّد النطاق",
  description:
    "حدّد متطلبات موقعك، تطبيق الموبايل، نظام إدارة الأعمال، أو بوت الذكاء الاصطناعي في دقيقة واحدة واحصل على خطة تنفيذ واضحة من حلول أونلاين.",
});

export default function StartPageAr() {
  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "ContactPage",
              url: absoluteUrl("/start"),
              name: "ابدأ مشروعك مع حلول أونلاين",
              inLanguage: "ar-EG",
            },
            buildBreadcrumbJsonLd(
              [
                { name: "الرئيسية", path: "/" },
                { name: "ابدأ مشروعك", path: "/start" },
              ],
              "ar",
            ),
          ],
        }}
      />
      <StartScoperView />
    </>
  );
}

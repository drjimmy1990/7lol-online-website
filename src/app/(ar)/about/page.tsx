import type { Metadata } from "next";
import { AboutStudioView } from "@/components/legal/about-studio-view";
import { JsonLd } from "@/components/seo/json-ld";
import { absoluteUrl, buildPageMetadata } from "@/lib/seo/config";
import { buildBreadcrumbJsonLd } from "@/lib/seo/json-ld";

export const metadata: Metadata = buildPageMetadata({
  locale: "ar",
  arPath: "/about",
  title: "عن استوديو حلول أونلاين ومعايير الهندسة",
  description:
    "تعرّف على استوديو حلول أونلاين (7lol.online): معايير بناء المواقع، تطبيقات الموبايل، أنظمة الإدارة المخصصة، وبوتات الذكاء الاصطناعي بملكية كاملة للكود.",
});

export default function AboutPageAr() {
  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "AboutPage",
              url: absoluteUrl("/about"),
              name: "عن استوديو حلول أونلاين",
              inLanguage: "ar-EG",
            },
            buildBreadcrumbJsonLd(
              [
                { name: "الرئيسية", path: "/" },
                { name: "عن الاستوديو", path: "/about" },
              ],
              "ar",
            ),
          ],
        }}
      />
      <AboutStudioView locale="ar" />
    </>
  );
}

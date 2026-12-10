import type { Metadata } from "next";
import { FounderPage } from "@/components/about/founder-page";
import { founderMarkup } from "@/components/about/founder-markup";
import { whatsappHref } from "@/lib/contact";
import { JsonLd } from "@/components/seo/json-ld";
import { absoluteUrl, buildPageMetadata } from "@/lib/seo/config";
import { buildBreadcrumbJsonLd } from "@/lib/seo/json-ld";

const NAME = "محمد جمال";
const ROLE = "مطور أنظمة وبرامج وأوتوميشن";
const DESCRIPTION =
  "محمد جمال، مؤسس حلول أونلاين، مطور أنظمة وبرامج وأوتوميشن. ببني سيستمات ومواقع ومساعدين أذكيا بيشيلوا الشغل المتكرر من على الناس.";

export const metadata: Metadata = buildPageMetadata({
  locale: "ar",
  arPath: "/about",
  title: `${NAME}، مؤسس حلول أونلاين`,
  description: DESCRIPTION,
  image: "/og/about.jpg",
});

export default function AboutPage() {
  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "AboutPage",
              url: absoluteUrl("/about"),
              name: `${NAME}، مؤسس حلول أونلاين`,
              inLanguage: "ar",
              mainEntity: {
                "@type": "Person",
                name: NAME,
                jobTitle: ROLE,
                url: absoluteUrl("/about"),
                worksFor: { "@type": "Organization", name: "حلول أونلاين", url: absoluteUrl("/") },
              },
            },
            buildBreadcrumbJsonLd(
              [
                { name: "الرئيسية", path: "/" },
                { name: NAME, path: "/about" },
              ],
              "ar",
            ),
          ],
        }}
      />
      <FounderPage html={founderMarkup({ whatsappHref: whatsappHref(), year: new Date().getFullYear() })} />
    </>
  );
}

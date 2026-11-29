import type { Metadata } from "next";
import { AboutStudioView } from "@/components/legal/about-studio-view";
import { JsonLd } from "@/components/seo/json-ld";
import { absoluteUrl, buildPageMetadata } from "@/lib/seo/config";
import { buildBreadcrumbJsonLd } from "@/lib/seo/json-ld";

export const metadata: Metadata = buildPageMetadata({
  locale: "en",
  arPath: "/about",
  title: "About 7lol.online & Engineering Standards",
  description:
    "Meet 7lol.online: our architecture principles, 100% code ownership guarantee, RBAC security standards, and delivery process across Egypt & MENA.",
});

export default function AboutPageEn() {
  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "AboutPage",
              url: absoluteUrl("/en/about"),
              name: "About 7lol.online Studio",
              inLanguage: "en-US",
            },
            buildBreadcrumbJsonLd(
              [
                { name: "Home", path: "/" },
                { name: "About", path: "/about" },
              ],
              "en",
            ),
          ],
        }}
      />
      <AboutStudioView locale="en" />
    </>
  );
}

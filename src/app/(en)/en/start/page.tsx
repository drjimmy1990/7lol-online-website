import type { Metadata } from "next";
import { StartScoperView } from "@/components/start/start-scoper-view";
import { JsonLd } from "@/components/seo/json-ld";
import { buildPageMetadata, absoluteUrl } from "@/lib/seo/config";
import { buildBreadcrumbJsonLd } from "@/lib/seo/json-ld";

export const metadata: Metadata = buildPageMetadata({
  locale: "en",
  arPath: "/start",
  title: "Scope & Start Your Project",
  description:
    "Answer 5 quick questions to scope your website, mobile app, custom business system, or WhatsApp AI bot with 7lol.online.",
});

export default function StartPageEn() {
  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "ContactPage",
              url: absoluteUrl("/en/start"),
              name: "Scope & Start Your Project — 7lol.online",
              inLanguage: "en-US",
            },
            buildBreadcrumbJsonLd(
              [
                { name: "Home", path: "/" },
                { name: "Start a Project", path: "/start" },
              ],
              "en",
            ),
          ],
        }}
      />
      <StartScoperView />
    </>
  );
}

import type { Metadata, Viewport } from "next";
import { Analytics } from "@/components/analytics/analytics";
import { AskWidget } from "@/components/ask/ask-widget";
import { CallMount } from "@/components/call/call-mount";
import { JsonLd } from "@/components/seo/json-ld";
import { whatsappHref } from "@/lib/contact";
import { fontVariables } from "@/lib/fonts";
import { buildGlobalJsonLd } from "@/lib/seo/json-ld";
import { buildRootMetadata } from "@/lib/seo/root-metadata";

/**
 * Root layout for the scroll-driven pages (home and project pages). It has no Tailwind and no
 * shared header: each page brings its own markup and styles from the approved prototypes.
 */
export const metadata: Metadata = buildRootMetadata("ar");

export const viewport: Viewport = {
  themeColor: "#14161A",
  colorScheme: "dark",
  viewportFit: "cover",
};

export default function SiteRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl" className={fontVariables}>
      <body>
        <JsonLd data={buildGlobalJsonLd("ar")} />
        {children}
        <AskWidget whatsapp={whatsappHref()} />
        <CallMount whatsapp={whatsappHref()} />
        <Analytics />
      </body>
    </html>
  );
}

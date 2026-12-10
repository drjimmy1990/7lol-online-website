import type { Metadata, Viewport } from "next";
import { JsonLd } from "@/components/seo/json-ld";
import { fontVariables } from "@/lib/fonts";
import { buildGlobalJsonLd } from "@/lib/seo/json-ld";
import { buildRootMetadata } from "@/lib/seo/root-metadata";

/**
 * Root layout for the scroll-driven pages (home and project pages). It has no Tailwind and no
 * shared header: each page brings its own markup and styles from the approved prototypes.
 */
export const metadata: Metadata = buildRootMetadata("ar");

export const viewport: Viewport = {
  themeColor: "#0b0907",
  colorScheme: "dark",
  viewportFit: "cover",
};

export default function SiteRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl" className={fontVariables}>
      <body>
        <JsonLd data={buildGlobalJsonLd("ar")} />
        {children}
      </body>
    </html>
  );
}

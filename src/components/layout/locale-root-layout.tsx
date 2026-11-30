import type { Metadata } from "next";
import {
  Cairo,
  IBM_Plex_Sans_Arabic,
  JetBrains_Mono,
  Plus_Jakarta_Sans,
} from "next/font/google";
import { AppProviders } from "@/components/providers/app-providers";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/ui/footer";
import { JsonLd } from "@/components/seo/json-ld";
import type { LocaleCode } from "@/lib/i18n/types";
import { GOOGLE_SITE_VERIFICATION, SITE_URL, absoluteUrl } from "@/lib/seo/config";
import { buildGlobalJsonLd } from "@/lib/seo/json-ld";
import "@/app/globals.css";

const cairo = Cairo({
  variable: "--font-cairo",
  subsets: ["arabic", "latin"],
  weight: ["600", "700", "800"],
});

const ibmArabic = IBM_Plex_Sans_Arabic({
  variable: "--font-ibm-arabic",
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "600", "700"],
});

const plusJakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export function buildRootMetadata(locale: LocaleCode): Metadata {
  const isAr = locale === "ar";
  const defaultTitle = isAr
    ? "حلول أونلاين | بناء المواقع والأنظمة وبوتات AI"
    : "7lol.online | Websites, Systems, Apps & AI Bots";
  const description = isAr
    ? "استوديو حلول أونلاين (7lol.online): هندسة المواقع، تطبيقات الموبايل، أنظمة إدارة الأعمال المخصصة، وبوتات واتساب والذكاء الاصطناعي في مصر والشرق الأوسط."
    : "7lol.online engineering studio: custom websites, mobile apps, business OS/POS systems, WhatsApp AI bots, and deep-tech automation built for production.";

  return {
    metadataBase: new URL(SITE_URL),
    title: {
      default: defaultTitle,
      template: isAr ? "%s | حلول أونلاين" : "%s | 7lol.online",
    },
    description,
    applicationName: isAr ? "حلول أونلاين" : "7lol.online",
    authors: [{ name: "7lol.online Engineering", url: SITE_URL }],
    creator: "7lol.online",
    publisher: "7lol.online",
    alternates: {
      types: {
        "application/rss+xml": absoluteUrl("/feed.xml"),
      },
    },
    openGraph: {
      siteName: isAr ? "حلول أونلاين | 7lol.online" : "7lol.online",
      locale: isAr ? "ar_EG" : "en_US",
      alternateLocale: isAr ? ["en_US"] : ["ar_EG"],
      type: "website",
      images: [
        {
          url: absoluteUrl("/api/og/site"),
          width: 1200,
          height: 630,
          alt: defaultTitle,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      images: [absoluteUrl("/api/og/site")],
    },
    ...(GOOGLE_SITE_VERIFICATION
      ? { verification: { google: GOOGLE_SITE_VERIFICATION } }
      : {}),
  };
}

export function LocaleRootLayout({
  locale,
  children,
}: {
  locale: LocaleCode;
  children: React.ReactNode;
}) {
  const dir = locale === "ar" ? "rtl" : "ltr";

  return (
    <html
      lang={locale}
      dir={dir}
      suppressHydrationWarning
      className={`${cairo.variable} ${ibmArabic.variable} ${plusJakarta.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-background text-foreground">
        <JsonLd data={buildGlobalJsonLd(locale)} />
        <AppProviders initialLocale={locale}>
          <SiteHeader />
          <main className="flex-1">{children}</main>
          <SiteFooter />
        </AppProviders>
      </body>
    </html>
  );
}

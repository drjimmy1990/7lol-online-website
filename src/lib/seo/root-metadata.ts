import type { Metadata } from "next";
import type { LocaleCode } from "@/lib/i18n/types";
import { GOOGLE_SITE_VERIFICATION, SITE_URL, absoluteUrl } from "@/lib/seo/config";

/** Site-wide metadata shared by every root layout. */
export function buildRootMetadata(locale: LocaleCode): Metadata {
  const isAr = locale === "ar";
  const defaultTitle = isAr
    ? "حلول أونلاين | سيستمات ومواقع وتطبيقات وذكاء اصطناعي"
    : "7lol.online | Websites, Systems, Apps & AI Bots";
  const description = isAr
    ? "استوديو حلول أونلاين (7lol.online): هندسة المواقع، تطبيقات الموبايل، أنظمة إدارة الأعمال المخصصة، والذكاء الاصطناعي والأتمتة في مصر والشرق الأوسط."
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
      type: "website",
      images: [
        {
          url: absoluteUrl("/og/site.jpg"),
          width: 1200,
          height: 630,
          alt: defaultTitle,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      images: [absoluteUrl("/og/site.jpg")],
    },
    ...(GOOGLE_SITE_VERIFICATION
      ? { verification: { google: GOOGLE_SITE_VERIFICATION } }
      : {}),
  };
}

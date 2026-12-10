import type { Metadata } from "next";
import type { LocaleCode } from "@/lib/i18n/types";

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://7lol.online").replace(
  /\/+$/,
  "",
);

export const CONTACT_EMAIL = process.env.NEXT_PUBLIC_CONTACT_EMAIL?.trim() || "hello@7lol.online";
export const WHATSAPP_PHONE = process.env.NEXT_PUBLIC_WHATSAPP_PHONE?.trim() || "";
export const GOOGLE_SITE_VERIFICATION =
  process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION?.trim() || "";

export interface VerifiedSocialProfile {
  name: string;
  href: string;
}

function safeHttpsUrl(value: string | undefined): string | null {
  const trimmed = value?.trim();
  if (!trimmed) return null;
  try {
    const u = new URL(trimmed);
    if (u.protocol === "https:" && u.pathname.length > 1) {
      return u.toString();
    }
  } catch {
    return null;
  }
  return null;
}

export function getVerifiedSocials(): VerifiedSocialProfile[] {
  const candidates: [string, string | undefined][] = [
    ["Facebook", process.env.NEXT_PUBLIC_SOCIAL_FACEBOOK],
    ["YouTube", process.env.NEXT_PUBLIC_SOCIAL_YOUTUBE],
    ["Instagram", process.env.NEXT_PUBLIC_SOCIAL_INSTAGRAM],
    ["GitHub", process.env.NEXT_PUBLIC_SOCIAL_GITHUB],
  ];
  const out: VerifiedSocialProfile[] = [];
  for (const [name, raw] of candidates) {
    const valid = safeHttpsUrl(raw);
    if (valid) out.push({ name, href: valid });
  }
  return out;
}

/**
 * Prefix an internal route with `/en` when locale is English, keeping Arabic at root `/`.
 */
export function localeHref(rawPath: string, locale: LocaleCode): string {
  if (!rawPath.startsWith("/")) return rawPath;
  if (rawPath.startsWith("/admin") || rawPath.startsWith("/api")) return rawPath;

  const [pathname, query] = rawPath.split("?");
  const clean = pathname === "/" ? "/" : pathname.replace(/\/+$/, "");
  const withoutEn = clean === "/en" ? "/" : clean.replace(/^\/en(?=\/|$)/, "") || "/";

  const localizedPath =
    locale === "en" ? (withoutEn === "/" ? "/en" : `/en${withoutEn}`) : withoutEn;

  return query ? `${localizedPath}?${query}` : localizedPath;
}

export function switchLocalePath(currentPathname: string, targetLocale: LocaleCode): string {
  if (currentPathname.startsWith("/admin")) return currentPathname;
  return localeHref(currentPathname, targetLocale);
}

export function absoluteUrl(path: string): string {
  if (/^https?:\/\//i.test(path)) return path;
  const clean = path.startsWith("/") ? path : `/${path}`;
  return `${SITE_URL}${clean === "/" ? "" : clean}`;
}

export function buildAlternates(arPath: string, locale: LocaleCode): NonNullable<Metadata["alternates"]> {
  // Arabic only for now: one canonical URL, no hreflang pairs pointing at removed /en pages.
  return { canonical: absoluteUrl(localeHref(arPath, locale)) };
}

export function clampSeoText(text: string, maxChars: number): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= maxChars) return clean;
  const sliced = clean.slice(0, maxChars - 1);
  const lastSpace = sliced.lastIndexOf(" ");
  return `${(lastSpace > maxChars * 0.6 ? sliced.slice(0, lastSpace) : sliced).trimEnd()}…`;
}

export function buildPageMetadata({
  locale,
  arPath,
  title,
  description,
  image,
  type = "website",
  publishedTime,
  modifiedTime,
  authors,
  keywords,
  absoluteTitle = false,
}: {
  locale: LocaleCode;
  arPath: string;
  title: string;
  description: string;
  image?: string | null;
  type?: "website" | "article";
  publishedTime?: string;
  modifiedTime?: string;
  authors?: string[];
  keywords?: string[];
  absoluteTitle?: boolean;
}): Metadata {
  // Titles keep every word: Google trims the display by width, and an ellipsis in the tag drops
  // keywords for nothing. Long titles skip the "| حلول أونلاين" suffix instead.
  const fullTitle = title.replace(/\s+/g, " ").trim();
  const withSuffix = !absoluteTitle && fullTitle.length <= 52;
  const conciseDesc = clampSeoText(description, 155);
  const url = absoluteUrl(localeHref(arPath, locale));
  const ogImage = image ? absoluteUrl(image) : absoluteUrl("/og/site.jpg");

  return {
    title: withSuffix ? fullTitle : { absolute: fullTitle },
    description: conciseDesc,
    ...(keywords?.length ? { keywords } : {}),
    alternates: buildAlternates(arPath, locale),
    openGraph: {
      title: fullTitle,
      description: conciseDesc,
      url,
      siteName: locale === "ar" ? "حلول أونلاين | 7lol.online" : "7lol.online",
      locale: locale === "ar" ? "ar_EG" : "en_US",
      type,
      images: [
        {
          url: ogImage,
          width: 1200,
          height: 630,
          alt: fullTitle,
        },
      ],
      ...(type === "article"
        ? {
            publishedTime,
            modifiedTime,
            authors,
          }
        : {}),
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description: conciseDesc,
      images: [ogImage],
    },
  };
}

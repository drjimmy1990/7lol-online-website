import type { LocaleCode } from "@/lib/i18n/types";
import { displayCoverUrl } from "@/lib/cms/cover";
import type { CmsPost } from "@/lib/cms/types";
import {
  CONTACT_EMAIL,
  SITE_URL,
  absoluteUrl,
  getVerifiedSocials,
  localeHref,
} from "@/lib/seo/config";

export interface FaqEntry {
  question: string;
  answer: string;
}

/**
 * Automatically extracts Q&A pairs under a `## الأسئلة الشائعة` or `## Frequently Asked Questions`
 * section from any guide's Markdown body so both seeded & CMS posts emit valid FAQPage JSON-LD.
 */
export function extractFaqsFromMarkdown(markdown: string): FaqEntry[] {
  const faqHeadingMatch = /(?:^|\n)##\s+(?:الأسئلة الشائعة|Frequently Asked Questions)[^\n]*\n([\s\S]*?)(?=\n##\s+|$)/i.exec(
    markdown,
  );
  if (!faqHeadingMatch) return [];

  const section = faqHeadingMatch[1];
  const entries: FaqEntry[] = [];
  const regex = /###\s+([^\n]+)\n+([\s\S]*?)(?=\n###\s+|$)/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(section)) !== null) {
    const question = match[1].replace(/\*\*|`/g, "").trim();
    const answer = match[2]
      .replace(/```[\s\S]*?```/g, "")
      .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
      .replace(/[*_`>#]/g, "")
      .replace(/\s+/g, " ")
      .trim();
    if (question.length >= 6 && answer.length >= 20) {
      entries.push({ question, answer });
    }
  }
  return entries;
}

export function buildGlobalJsonLd(locale: LocaleCode) {
  const sameAs = getVerifiedSocials().map((s) => s.href);

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": ["Organization", "ProfessionalService"],
        "@id": `${SITE_URL}/#organization`,
        name: "7lol.online — حلول أونلاين",
        alternateName: ["7lol.online", "حلول أونلاين"],
        url: SITE_URL,
        logo: {
          "@type": "ImageObject",
          url: absoluteUrl("/icon.png"),
          width: 192,
          height: 192,
        },
        email: CONTACT_EMAIL,
        areaServed: [
          { "@type": "Country", name: "Egypt" },
          { "@type": "Country", name: "Saudi Arabia" },
          { "@type": "Country", name: "United Arab Emirates" },
          { "@type": "Place", name: "Middle East and North Africa" },
        ],
        knowsLanguage: ["ar", "en"],
        description:
          locale === "ar"
            ? "حلول أونلاين بيبني سيستمات على المقاس ومواقع وتطبيقات وذكاء اصطناعي وأتمتة، بتشيل الشغل المتكرر عن أصحاب البيزنس في مصر والسعودية والإمارات."
            : "7lol.online engineering studio building websites, mobile apps, custom business systems, and production AI bots.",
        ...(sameAs.length > 0 ? { sameAs } : {}),
      },
      {
        "@type": "WebSite",
        "@id": `${SITE_URL}/#website`,
        url: SITE_URL,
        name: locale === "ar" ? "حلول أونلاين | 7lol.online" : "7lol.online",
        inLanguage: locale === "ar" ? "ar-EG" : "en-US",
        publisher: { "@id": `${SITE_URL}/#organization` },
      },
    ],
  };
}

/** A project page: the work itself (no client, no dates) and the path back to «شغلنا» and the home page. */
export function buildProjectPageJsonLd(project: { path: string; title: string; description: string }) {
  const url = absoluteUrl(project.path);
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CreativeWork",
        "@id": `${url}#work`,
        name: project.title,
        description: project.description,
        url,
        inLanguage: "ar",
        creator: { "@id": `${SITE_URL}/#organization` },
      },
      buildBreadcrumbJsonLd(
        [
          { name: "الرئيسية", path: "/" },
          { name: "شغلنا", path: "/work" },
          { name: project.title, path: project.path },
        ],
        "ar",
      ),
    ],
  };
}

export function buildBreadcrumbJsonLd(
  items: { name: string; path: string }[],
  locale: LocaleCode,
) {
  return {
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: item.name,
      item: absoluteUrl(localeHref(item.path, locale)),
    })),
  };
}

export function buildGuideArticleJsonLd(post: CmsPost, locale: LocaleCode) {
  const headline = locale === "ar" ? post.titleAr : post.titleEn;
  const description = locale === "ar" ? post.descriptionAr : post.descriptionEn;
  const body = locale === "ar" ? post.bodyAr : post.bodyEn;
  const authorName = locale === "ar" ? post.authorAr : post.authorEn;
  const url = absoluteUrl(localeHref(`/lab/${post.slug}`, locale));
  const image = absoluteUrl(displayCoverUrl(post.coverImageUrl) || `/og/lab-${post.category}.jpg`);
  const wordCount = body.split(/\s+/).filter(Boolean).length;
  const faqs = extractFaqsFromMarkdown(body);

  const graph: Record<string, unknown>[] = [
    {
      "@type": "TechArticle",
      "@id": `${url}#article`,
      headline,
      description,
      url,
      mainEntityOfPage: { "@type": "WebPage", "@id": url },
      image: [image],
      datePublished: post.publishedAt,
      dateModified: post.updatedAt,
      inLanguage: locale === "ar" ? "ar-EG" : "en-US",
      wordCount,
      author: {
        "@type": "Organization",
        name: authorName,
        url: absoluteUrl(localeHref("/about", locale)),
      },
      publisher: { "@id": `${SITE_URL}/#organization` },
      articleSection: post.category,
    },
    buildBreadcrumbJsonLd(
      [
        { name: locale === "ar" ? "الرئيسية" : "Home", path: "/" },
        { name: locale === "ar" ? "الشروحات" : "Lab", path: "/lab" },
        { name: headline, path: `/lab/${post.slug}` },
      ],
      locale,
    ),
  ];

  if (faqs.length > 0) {
    graph.push({
      "@type": "FAQPage",
      "@id": `${url}#faq`,
      mainEntity: faqs.map((f) => ({
        "@type": "Question",
        name: f.question,
        acceptedAnswer: {
          "@type": "Answer",
          text: f.answer,
        },
      })),
    });
  }

  return {
    "@context": "https://schema.org",
    "@graph": graph,
  };
}

export function buildGuidesHubJsonLd(posts: CmsPost[], locale: LocaleCode) {
  const url = absoluteUrl(localeHref("/lab", locale));
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        "@id": `${url}#collection`,
        url,
        name: locale === "ar" ? "الشروحات: مقالات بالعربي من شغل حقيقي" : "Lab: articles and guides",
        inLanguage: locale === "ar" ? "ar-EG" : "en-US",
        isPartOf: { "@id": `${SITE_URL}/#website` },
        mainEntity: {
          "@type": "ItemList",
          itemListElement: posts.map((post, idx) => ({
            "@type": "ListItem",
            position: idx + 1,
            url: absoluteUrl(localeHref(`/lab/${post.slug}`, locale)),
            name: locale === "ar" ? post.titleAr : post.titleEn,
          })),
        },
      },
      buildBreadcrumbJsonLd(
        [
          { name: locale === "ar" ? "الرئيسية" : "Home", path: "/" },
          { name: locale === "ar" ? "الشروحات" : "Lab", path: "/lab" },
        ],
        locale,
      ),
    ],
  };
}

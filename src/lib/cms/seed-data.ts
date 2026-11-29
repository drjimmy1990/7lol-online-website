import { GUIDES_CATALOG, SOLUTIONS_CATALOG, type GuideArticle } from "@/data/site-content";
import { GUIDE_PLAYBOOKS } from "./guide-playbooks";
import type { CmsPost, CmsSolution } from "./types";

function sectionsToMarkdown(article: GuideArticle, lang: "ar" | "en"): string {
  const parts: string[] = [];
  for (const sec of article.sections) {
    parts.push(`## ${sec.heading[lang]}`);
    for (const p of sec.paragraphs) {
      parts.push(p[lang]);
    }
    if (sec.codeBlock) {
      parts.push(
        `\`\`\`${sec.codeBlock.language}\n// ${sec.codeBlock.filename}\n${sec.codeBlock.code}\n\`\`\``,
      );
    }
    if (sec.callout) {
      parts.push(`> ${sec.callout[lang]}`);
    }
  }
  return parts.join("\n\n");
}

const BASE_TIMESTAMPS = [
  "2026-11-24T12:00:00.000Z",
  "2026-11-20T12:00:00.000Z",
  "2026-11-16T12:00:00.000Z",
  "2026-11-11T12:00:00.000Z",
  "2026-11-06T12:00:00.000Z",
  "2026-11-01T12:00:00.000Z",
];

export function buildSeedPosts(): CmsPost[] {
  return GUIDES_CATALOG.map((g, idx) => {
    const ts = BASE_TIMESTAMPS[idx] ?? "2026-11-01T12:00:00.000Z";
    const playbook = GUIDE_PLAYBOOKS[g.slug];
    return {
      id: `seed-post-${idx + 1}`,
      slug: g.slug,
      category: g.category,
      track: g.track,
      titleAr: g.title.ar,
      titleEn: g.title.en,
      descriptionAr: g.description.ar,
      descriptionEn: g.description.en,
      bodyAr: playbook?.ar ?? sectionsToMarkdown(g, "ar"),
      bodyEn: playbook?.en ?? sectionsToMarkdown(g, "en"),
      coverImageUrl: `/media/guides/${g.slug}.webp`,
      videoUrl: null,
      diagramKind: g.diagramKind,
      readTimeAr: playbook?.readTimeAr ?? g.readTime.ar,
      readTimeEn: playbook?.readTimeEn ?? g.readTime.en,
      authorAr: g.author.ar,
      authorEn: g.author.en,
      keyTakeawaysAr: g.keyTakeaways.ar,
      keyTakeawaysEn: g.keyTakeaways.en,
      status: "published",
      publishedAt: ts,
      createdAt: ts,
      updatedAt: ts,
    };
  });
}

export function buildSeedSolutions(): CmsSolution[] {
  const ts = "2026-11-20T12:00:00.000Z";
  return SOLUTIONS_CATALOG.map((s, idx) => ({
    id: `seed-sol-${idx + 1}`,
    slug: s.slug,
    pillar: s.pillar,
    badgeAr: s.badge.ar,
    badgeEn: s.badge.en,
    titleAr: s.title.ar,
    titleEn: s.title.en,
    summaryAr: s.summary.ar,
    summaryEn: s.summary.en,
    architectureAr: s.architecture.ar,
    architectureEn: s.architecture.en,
    coverImageUrl: `/media/solutions/${s.slug}.webp`,
    galleryUrls: [],
    outcomesAr: s.outcomes.ar,
    outcomesEn: s.outcomes.en,
    stack: s.stack,
    metrics: s.metrics.map((m) => ({
      labelAr: m.label.ar,
      labelEn: m.label.en,
      value: m.value,
    })),
    previewUrl: null,
    previewType: s.previewType,
    status: "published",
    sortOrder: idx,
    createdAt: ts,
    updatedAt: ts,
  }));
}

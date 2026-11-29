import type { GuideArticle, PillarId } from "@/data/site-content";

export type PostCategory = "ai-bots" | "systems" | "web-mobile" | "deep-tech";
export type PostTrack = "business" | "engineering";
export type PublishStatus = "draft" | "published";
export type LeadStatus = "new" | "contacted" | "qualified" | "archived";

export interface CmsPost {
  id: string;
  slug: string;
  category: PostCategory;
  track: PostTrack;
  titleAr: string;
  titleEn: string;
  descriptionAr: string;
  descriptionEn: string;
  bodyAr: string;
  bodyEn: string;
  coverImageUrl: string | null;
  videoUrl: string | null;
  diagramKind: GuideArticle["diagramKind"];
  readTimeAr: string;
  readTimeEn: string;
  authorAr: string;
  authorEn: string;
  keyTakeawaysAr: string[];
  keyTakeawaysEn: string[];
  status: PublishStatus;
  publishedAt: string; // ISO string
  createdAt: string;
  updatedAt: string;
}

export interface CmsSolution {
  id: string;
  slug: string;
  pillar: PillarId;
  badgeAr: string;
  badgeEn: string;
  titleAr: string;
  titleEn: string;
  summaryAr: string;
  summaryEn: string;
  architectureAr: string;
  architectureEn: string;
  coverImageUrl: string | null;
  galleryUrls: string[];
  outcomesAr: string[];
  outcomesEn: string[];
  stack: string[];
  metrics: { labelAr: string; labelEn: string; value: string }[];
  previewUrl: string | null;
  previewType: "web" | "mobile" | "bot" | "ai";
  status: PublishStatus;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface CmsMediaAsset {
  id: string;
  filename: string;
  originalName: string;
  url: string;
  mimeType: string;
  bytes: number;
  width: number | null;
  height: number | null;
  altAr: string;
  altEn: string;
  createdAt: string;
}

export interface CmsLead {
  id: string;
  track: string;
  sector: string;
  features: string[];
  timeline: string;
  name: string;
  contact: string;
  notes: string;
  locale: "ar" | "en";
  status: LeadStatus;
  createdAt: string;
}

export const POST_CATEGORY_LABELS: Record<PostCategory, { ar: string; en: string }> = {
  "ai-bots": { ar: "الذكاء الاصطناعي والبوتات", en: "AI & Bots" },
  systems: { ar: "أنظمة إدارة الأعمال", en: "Business Systems" },
  "web-mobile": { ar: "الويب وتطبيقات الموبايل", en: "Web & Mobile" },
  "deep-tech": { ar: "هندسة AI وتقنية عميقة", en: "Deep Tech AI" },
};

export const POST_TRACK_LABELS: Record<PostTrack, { ar: string; en: string }> = {
  business: { ar: "شرح عملي لأصحاب الأعمال", en: "Business Blueprint" },
  engineering: { ar: "شرح تقني عميق", en: "Engineering Deep Dive" },
};

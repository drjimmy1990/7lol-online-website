import type { CmsPost, PostCategory } from "@/lib/cms/types";
import { getVerifiedSocials } from "@/lib/seo/config";

/** One lab card on the homepage. `cat` picks the small animated scene. */
export interface LabCard {
  cat: "bots" | "systems" | "web" | "ai";
  label: string;
  fmt: string;
  mins: number;
  href: string;
  title: string;
}

export interface LabVideoCard {
  title: string;
  sub: string;
  href: string | null;
  soon: boolean;
  thumb: string | null;
  chapters: string[];
}

const SCENE: Record<PostCategory, { cat: LabCard["cat"]; label: string }> = {
  "ai-bots": { cat: "bots", label: "الذكاء الاصطناعي والبوتات" },
  systems: { cat: "systems", label: "أنظمة إدارة الأعمال" },
  "web-mobile": { cat: "web", label: "الويب والموبايل" },
  "deep-tech": { cat: "ai", label: "هندسة الذكاء الاصطناعي" },
};
const SCENE_ORDER: PostCategory[] = ["ai-bots", "systems", "web-mobile", "deep-tech"];

const AR_DIGITS = "٠١٢٣٤٥٦٧٨٩";
function readMinutes(text: string): number {
  const western = text.replace(/[٠-٩]/g, (d) => String(AR_DIGITS.indexOf(d)));
  const n = parseInt(western.match(/\d+/)?.[0] ?? "", 10);
  return Number.isFinite(n) && n > 0 ? n : 5;
}

function toCard(post: CmsPost): LabCard {
  const scene = SCENE[post.category] ?? SCENE["deep-tech"];
  return {
    cat: scene.cat,
    label: scene.label,
    fmt: post.track === "engineering" ? "شرح تقني" : "مقال",
    mins: readMinutes(post.readTimeAr),
    href: `/lab/${post.slug}`,
    title: post.titleAr,
  };
}

/** Up to four cards: the newest post of each category first, so every scene shows. */
export function pickLabCards(posts: CmsPost[], max = 4): LabCard[] {
  const picked: CmsPost[] = [];
  for (const cat of SCENE_ORDER) {
    const p = posts.find((x) => x.category === cat);
    if (p) picked.push(p);
  }
  for (const p of posts) {
    if (picked.length >= max) break;
    if (!picked.includes(p)) picked.push(p);
  }
  return picked.slice(0, max).map(toCard);
}

const CHAPTERS = ["رسالة العميل", "البوت", "قاعدة البيانات", "لوحة التحكم"];

/** The YouTube card: a post with a video when there is one, otherwise "coming soon". */
export function pickLabVideo(posts: CmsPost[]): LabVideoCard {
  const withVideo = posts.find((p) => p.videoUrl);
  if (withVideo) {
    return {
      title: withVideo.titleAr,
      sub: withVideo.descriptionAr,
      href: `/lab/${withVideo.slug}`,
      soon: false,
      thumb: null,
      chapters: CHAPTERS,
    };
  }
  const channel = getVerifiedSocials().find((s) => s.name === "YouTube")?.href ?? null;
  return {
    title: "بنبني سيستم كامل قدامك",
    sub: "حلقات يوتيوب من أول رسالة العميل لحد لوحة التحكم.",
    href: channel,
    soon: true,
    thumb: null,
    chapters: CHAPTERS,
  };
}

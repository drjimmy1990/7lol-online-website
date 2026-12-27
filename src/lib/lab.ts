import { displayCoverUrl } from "@/lib/cms/cover";
import { POST_CATEGORY_LABELS, type CmsPost, type PostCategory } from "@/lib/cms/types";
import { thumbUrl } from "@/lib/thumb";

/** One lab card in the journey on «شغلنا». `cat` picks the small animated scene. */
export interface LabCard {
  cat: "bots" | "systems" | "web" | "ai";
  label: string;
  fmt: string;
  mins: number;
  href: string;
  title: string;
}

const SCENE: Record<PostCategory, { cat: LabCard["cat"]; label: string }> = {
  "ai-bots": { cat: "bots", label: "الذكاء الاصطناعي والبوتات" },
  systems: { cat: "systems", label: "أنظمة إدارة الأعمال" },
  "web-mobile": { cat: "web", label: "الويب والموبايل" },
  "deep-tech": { cat: "ai", label: "هندسة الذكاء الاصطناعي" },
};
const SCENE_ORDER: PostCategory[] = ["systems", "web-mobile", "ai-bots", "deep-tech"];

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

/** One of the newest topics, as the home page's first section shows it. */
export interface LatestTopic {
  href: string;
  title: string;
  /** day and month, in Arabic */
  date: string;
  label: string;
  readTime: string;
  /** the topic's own cover, or its section's share card, at two small widths (320 and 640) */
  image: string;
  imageSmall: string;
  /** published in the last three weeks */
  fresh: boolean;
}

const FRESH_MS = 21 * 24 * 60 * 60 * 1000;
const dayMonth = new Intl.DateTimeFormat("ar-EG", { day: "numeric", month: "long", timeZone: "UTC" });

/** The newest topics, newest first. `posts` is the list as «الشروحات» shows it (film pages included). */
export function pickLatest(posts: CmsPost[], now: number, max = 3): LatestTopic[] {
  return posts.slice(0, max).map((post) => {
    const at = new Date(post.publishedAt);
    const cover = displayCoverUrl(post.coverImageUrl) ?? `/og/lab-${post.category}.jpg`;
    return {
      href: `/lab/${post.slug}`,
      title: post.titleAr,
      date: Number.isNaN(at.getTime()) ? "" : dayMonth.format(at),
      label: (POST_CATEGORY_LABELS[post.category] ?? POST_CATEGORY_LABELS["deep-tech"]).ar,
      readTime: post.readTimeAr,
      image: thumbUrl(cover, 640),
      imageSmall: thumbUrl(cover, 320),
      fresh: now - at.getTime() < FRESH_MS,
    };
  });
}

/** The last lab card: this site's own code map. Counts come from the site's GitNexus index
 *  (2026-12-10): functions, methods and interfaces; calls and imports between them; traced flows. */
export const LAB_SITE_MAP = { parts: 437, links: 928, flows: 159 } as const;

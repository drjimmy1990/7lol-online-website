import type { CmsPost, PostCategory } from "@/lib/cms/types";

/** One lab card on the homepage. `cat` picks the small animated scene. */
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

/** The last lab card: this site's own code map. Counts come from the site's GitNexus index
 *  (2026-12-10): functions, methods and interfaces; calls and imports between them; traced flows. */
export const LAB_SITE_MAP = { parts: 418, links: 875, flows: 154 } as const;

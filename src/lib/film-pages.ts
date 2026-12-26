import type { CmsPost } from "@/lib/cms/types";

/**
 * Film pages in «الشروحات». Each one is a finished document with its own route in src/app/lab/<slug>/, so it has no
 * article in the database. This is only its card in the list; the card opens that route.
 */
const FILM_PAGES: CmsPost[] = [
  {
    id: "film-night-shift",
    slug: "night-shift-github-projects",
    category: "ai-bots",
    track: "business",
    titleAr: "شركتك شغّالة وإنت نايم: 10 مشاريع على GitHub وورقة الوردية",
    titleEn: "Your Company Works While You Sleep: 10 GitHub Projects and the Shift Sheet",
    descriptionAr:
      "عشر مشاريع ماسكين وردية بالليل: مين مكانه السيرفر ومين على جهازك، ولينك كل واحد وأمر تركيبه، وورقة تطبعها لوردية محلك.",
    descriptionEn:
      "Ten projects on the night shift: which belong on a server and which on your computer, each with its link and install command, and a sheet to print for your own shop.",
    bodyAr: "",
    bodyEn: "",
    coverImageUrl: "/og/night.jpg",
    videoUrl: null,
    diagramKind: "system-architecture",
    readTimeAr: "8 دقائق قراءة",
    readTimeEn: "8 min read",
    authorAr: "فريق هندسة حلول أونلاين",
    authorEn: "7lol.online Engineering",
    keyTakeawaysAr: [],
    keyTakeawaysEn: [],
    status: "published",
    publishedAt: "2026-12-25T20:39:00.000Z",
    createdAt: "2026-12-25T20:39:00.000Z",
    updatedAt: "2026-12-25T20:39:00.000Z",
  },
];

/** The list's posts with the film pages, newest first. A post in the database with the same slug wins. */
export function withFilmPages(posts: CmsPost[]): CmsPost[] {
  const own = FILM_PAGES.filter((film) => !posts.some((post) => post.slug === film.slug));
  return [...posts, ...own].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
}

import type { CmsPost } from "@/lib/cms/types";

/**
 * Film pages in «الشروحات». Each one is a finished document with its own route in src/app/lab/<slug>/, so it has no
 * article in the database. This is only its card in the list; the card opens that route.
 */
const FILM_PAGES: CmsPost[] = [
  {
    id: "film-ai-abilities",
    slug: "12-ai-abilities",
    category: "ai-bots",
    track: "business",
    titleAr: "12 قدرة تركّبهم على الـ AI بتاعك: اللينكات وطريقة التركيب",
    titleEn: "12 Abilities for Your AI: Links and How to Install Them",
    descriptionAr:
      "يتفرج على فيديو ويلخصه، يدوّر على أرخص رحلة، يبني مشهد 3D، ويمسك موبايلك: كل قدرة بلينكها، والسطر اللي تنسخه، وأول طلب تكتبه.",
    descriptionEn:
      "Watch a video for you, find the cheapest flight, build a 3D scene, use your phone: each ability with its link, the line to copy and the first request to write.",
    bodyAr: "",
    bodyEn: "",
    coverImageUrl: "/og/qudrat.jpg",
    videoUrl: null,
    diagramKind: "system-architecture",
    readTimeAr: "8 دقائق قراءة",
    readTimeEn: "8 min read",
    authorAr: "فريق هندسة حلول أونلاين",
    authorEn: "7lol.online Engineering",
    keyTakeawaysAr: [],
    keyTakeawaysEn: [],
    status: "published",
    publishedAt: "2026-12-30T21:57:30.000Z",
    createdAt: "2026-12-30T21:57:30.000Z",
    updatedAt: "2026-12-30T21:57:30.000Z",
  },
  {
    id: "film-app-ten",
    slug: "app-from-10-free-projects",
    category: "ai-bots",
    track: "business",
    titleAr: "أبليكيشن كامل من 10 حاجات مجانية: اللينكات وأوامر التركيب",
    titleEn: "A Whole App From 10 Free Projects: Links and Install Lines",
    descriptionAr:
      "من الفكرة لحد المتجر: كل مشروع من العشرة بيعمل إيه، لينكه، والأمر اللي تنسخه، وأول طلب تكتبه لفكرتك، وإيه اللي مش ببلاش.",
    descriptionEn:
      "From the idea to the store: what each of the ten does, its link, the line to copy, the first request to write, and what is not free.",
    bodyAr: "",
    bodyEn: "",
    coverImageUrl: "/og/dorak.jpg",
    videoUrl: null,
    diagramKind: "system-architecture",
    readTimeAr: "6 دقائق قراءة",
    readTimeEn: "6 min read",
    authorAr: "فريق هندسة حلول أونلاين",
    authorEn: "7lol.online Engineering",
    keyTakeawaysAr: [],
    keyTakeawaysEn: [],
    status: "published",
    publishedAt: "2026-12-30T01:34:02.000Z",
    createdAt: "2026-12-30T01:34:02.000Z",
    updatedAt: "2026-12-30T01:34:02.000Z",
  },
  {
    id: "film-mcp-boss",
    slug: "mcp-12-weapons",
    category: "ai-bots",
    track: "business",
    titleAr: "الـ AI بتاعك ضد الوحش: 12 مشروع MCP بسطر التثبيت",
    titleEn: "Your AI vs the Boss: 12 MCP Projects, Each With Its Install Line",
    descriptionAr:
      "اتناشر مشروع MCP مفتوح المصدر بيدّوا الـ AI بتاعك عينين وإيدين: كل واحد بيعمل إيه، لينكه، والأمر اللي تنسخه، والقاعدة اللي تخليك ماتركّبهمش كلهم مع بعض.",
    descriptionEn:
      "Twelve open-source MCP projects that give your AI eyes and hands: what each does, its link, the line to copy, and the rule that says not to install all twelve at once.",
    bodyAr: "",
    bodyEn: "",
    coverImageUrl: "/og/mcp.jpg",
    videoUrl: null,
    diagramKind: "system-architecture",
    readTimeAr: "6 دقائق قراءة",
    readTimeEn: "6 min read",
    authorAr: "فريق هندسة حلول أونلاين",
    authorEn: "7lol.online Engineering",
    keyTakeawaysAr: [],
    keyTakeawaysEn: [],
    status: "published",
    publishedAt: "2026-12-26T18:14:59.000Z",
    createdAt: "2026-12-26T18:14:59.000Z",
    updatedAt: "2026-12-26T18:14:59.000Z",
  },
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

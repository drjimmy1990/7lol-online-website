/**
 * What the site sells, in one place. The home page, the line above the header and the cards on the other pages
 * all read this file, so a product's state or link changes here and nowhere else.
 *
 * The office is on sale since 2026-12-27: its price and the button to its shop page are on /office#prices only (the
 * page is made in the studio). To stop taking orders again, set its state to "paused" and give it a `bookLabel` and a
 * `bookHref`; the page as it was then, with its booking form, is in git before this date.
 */
export type ProductKey = "office" | "guide" | "encyclopedia";

/** available: it can be bought now, on its own page. paused: no new orders, people book. book: by booking, orders open. */
export type ProductState = "available" | "paused" | "book";

export interface Product {
  key: ProductKey;
  /** its short name, as the menu says it */
  name: string;
  /** what the visitor wants when this is the product for them: the first line of its door on the home page */
  ask: string;
  /** the headline on its card; may hold <em> */
  title: string;
  /** one line under the headline */
  line: string;
  /** a shorter line, for the small card */
  short: string;
  /** the same picture at two widths, widest last */
  image: { small: string; large: string; smallWidth: number; largeWidth: number; ratio: string; alt: string };
  /** its own page */
  href: string;
  state: ProductState;
  /** the button that opens its page */
  seeLabel: string;
  /** the booking button, used while the state is "paused" or "book" */
  bookLabel?: string;
  bookHref?: string;
  /** a second, quieter link */
  extra?: { label: string; href: string };
  /** two or three words under its name on the shelf at the top of every page */
  tag: string;
  /** its page's part with the price: where the shelf leads on that page itself */
  buy: string;
  /** the topics (their slugs) whose middle card is this product: the pages that explain something it is often taken for */
  topics?: string[];
  /** the headline of that card; may hold <em> */
  topicLead?: string;
  /** topics (their slugs) that also get this product's card near their top, just before the section with that heading */
  early?: Record<string, { before: string; lead: string }>;
}

/** The shop's own page with every product and its price (nzmly). It opens beside the site, as every shop link does. */
export const STORE_HREF = "https://dr-jimmy.nzmly.com/";

/** The guide and the encyclopedia together, which cost less than each alone: sold on the encyclopedia's page. */
export const BUNDLE_HREF = "/agents#pay";

/** The office's price and the button that buys it, on its own page. */
export const BUY_OFFICE_HREF = "/office#prices";

export const PRODUCTS: Product[] = [
  {
    key: "office",
    name: "المكتب",
    ask: "عايز موظفين يشتغلوا مكانك؟",
    title: "فريق موظفين AI على جهازك، <em>وإنت المدير.</em>",
    line: "اكتب محتاج إيه بكلامك العادي، والمدير يوزّعه على الفريق، ويرجعلك بملفات جاهزة.",
    short: "فريق موظفين AI على جهازك، وإنت المدير.",
    image: {
      small: "/products/office-hq4-640.webp",
      large: "/products/office-hq4-1280.webp",
      smallWidth: 640,
      largeWidth: 1280,
      ratio: "16 / 10",
      alt: "المكتب من جوه: خانة الطلب، وعمارة كل فريق فيها ليه دور",
    },
    href: "/office",
    state: "available",
    seeLabel: "ادخل المكتب",
    extra: { label: "السعر والشراء", href: BUY_OFFICE_HREF },
    tag: "موظفين AI ليك",
    buy: BUY_OFFICE_HREF,
    // the ten GitHub projects of the office film: the office is a program of its own, not those ten
    topics: ["ai-company-from-10-github-projects"],
    topicLead: "المكتب برنامج لوحده، <em>مش العشر مشاريع دي.</em>",
    // the page of the film «فريق»: the most visited topic, and the office was only in the strip at its very end
    early: {
      "ai-agent-team-github-projects": {
        before: "الإبداع",
        lead: "مالكش في الأوامر والتركيب؟ <em>المكتب بيتثبّت بكام دوسة.</em>",
      },
    },
  },
  {
    key: "guide",
    name: "الدليل",
    ask: "عايز أدوات مجانية بدل المدفوع؟",
    title: "406 أداة مجانية في دليل واحد",
    line: "15 فرع، و60 أداة مشروحين خطوة خطوة.",
    short: "406 أداة مجانية، و60 منهم مشروحين خطوة خطوة.",
    image: {
      small: "/products/guide-480.webp",
      large: "/products/guide-960.webp",
      smallWidth: 480,
      largeWidth: 960,
      ratio: "1200 / 630",
      alt: "406 أداة في دليل واحد",
    },
    href: "/guide",
    state: "available",
    seeLabel: "شوف الدليل",
    extra: { label: "10 أدوات مجانًا", href: "/tree" },
    tag: "406 أداة مجانية",
    buy: "/guide#pay",
  },
  // MCP tools, skills and agents for the visitor's own AI program; sold alone, or with the guide (/agents#pay)
  {
    key: "encyclopedia",
    name: "الموسوعة",
    ask: "عايز الـ AI بتاعك يعمل بإيده؟",
    title: "موسوعة أسلحة الـ AI، <em>ومثبّت يكتب الإعداد مكانك.</em>",
    line: "196 أداة MCP متفحوصة، و40 شرح بالصور، و32 Skill. جرّب واحدة في الصفحة.",
    short: "196 أداة MCP متفحوصة، و40 منهم مشروحين بالصور.",
    image: {
      small: "/products/encyclopedia-480.webp",
      large: "/products/encyclopedia-960.webp",
      smallWidth: 480,
      largeWidth: 960,
      ratio: "1200 / 630",
      alt: "موسوعة أسلحة الـ AI",
    },
    href: "/agents",
    state: "available",
    seeLabel: "جرّب سلاح",
    extra: { label: "خد عينة مجانية", href: "/agents#free" },
    tag: "196 أداة MCP",
    buy: "/agents#pay",
  },
];

export const STATE_LABEL: Record<ProductState, string> = {
  available: "متاح دلوقتي",
  paused: "الطلبات الجديدة متوقفة حاليًا",
  book: "الحجز مفتوح",
};

export const product = (key: ProductKey): Product => PRODUCTS.find((p) => p.key === key) as Product;

/** The product whose card sits in the middle of a topic: the one that names the topic, the guide otherwise. */
export const productForTopic = (slug: string): Product => PRODUCTS.find((p) => p.topics?.includes(slug)) ?? product("guide");

/** The card near the top of a topic, for the few topics that have one. */
export function earlyCard(slug: string): { key: ProductKey; before: string; lead: string } | null {
  for (const p of PRODUCTS) if (p.early && Object.hasOwn(p.early, slug)) return { key: p.key, ...p.early[slug] };
  return null;
}

/** Where a link came from, so the visitors count can tell which place on the site sent people: `/guide?from=line`. */
export const from = (href: string, place: string): string => {
  const [path, hash] = href.split("#");
  return `${path}${path.includes("?") ? "&" : "?"}from=${place}${hash ? `#${hash}` : ""}`;
};

/** A product's main button: its own page when it can be bought there, its booking otherwise. */
export function mainAction(p: Product, place: string): { label: string; href: string } {
  if (p.state !== "available" && p.bookHref) return { label: p.bookLabel ?? "احجز", href: from(p.bookHref, place) };
  return { label: p.seeLabel, href: from(p.href, place) };
}

/** The quieter link beside the main button: the product's page while its main button books, its extra link otherwise. */
export function secondAction(p: Product, place: string): { label: string; href: string } | null {
  if (p.state !== "available" && p.bookHref) return { label: p.seeLabel, href: from(p.href, place) };
  return p.extra ? { label: p.extra.label, href: from(p.extra.href, place) } : null;
}

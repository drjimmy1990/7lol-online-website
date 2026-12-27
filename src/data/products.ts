/**
 * What the site sells, in one place. The home page, the line above the header and the cards on the other pages
 * all read this file, so a product's state or link changes here and nowhere else.
 *
 * To open the office's orders again, or to send its button to another page (its Nzmly page, say), change
 * `state` and `bookHref` in its entry below.
 */
export type ProductKey = "office" | "guide";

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
  /** the line above the header, when this product is the one shown there */
  promo: string;
  promoGo: string;
  /** the topics (their slugs) whose middle card is this product: the pages that explain something it is often taken for */
  topics?: string[];
  /** the headline of that card; may hold <em> */
  topicLead?: string;
}

/** The booking form: a short form on the office's own page that opens WhatsApp with the booking written. The night-shift
 * film's page has the same form at its own #book, for the links already out there. */
export const BOOK_OFFICE_HREF = "/office#book";

export const PRODUCTS: Product[] = [
  {
    key: "office",
    name: "المكتب",
    ask: "عايز موظفين يشتغلوا مكانك؟",
    title: "شركة موظفينها AI، <em>وناقصها المدير.</em>",
    line: "لف جوّه المكتب، عيّن موظف، ادّيله شغل، واعملهم اجتماع.",
    short: "شركة موظفينها AI، وناقصها المدير.",
    image: {
      small: "/products/office-640.webp",
      large: "/products/office-1280.webp",
      smallWidth: 640,
      largeWidth: 1280,
      ratio: "16 / 10",
      alt: "المكتب من فوق، والموظفين على مكاتبهم",
    },
    href: "/office",
    state: "paused",
    seeLabel: "ادخل المكتب",
    bookLabel: "احجز مكتبك",
    bookHref: BOOK_OFFICE_HREF,
    promo: "المكتب: شركة موظفينها AI، وناقصها المدير",
    promoGo: "ادخل شوفه",
    // the ten GitHub projects of the office film: the office is a program of its own, not those ten
    topics: ["ai-company-from-10-github-projects"],
    topicLead: "المكتب برنامج لوحده، <em>مش العشر مشاريع دي.</em>",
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
    promo: "الدليل الكامل: 406 أداة مجانية",
    promoGo: "شوفه من جوه",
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

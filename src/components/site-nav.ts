/**
 * The frame every page shares: the header, its menu on phones and tablets, the row of a page's own links, and the
 * footer. One list of links, written once, for the pages sent as one block (home, work, about), the finished documents
 * (the office, the guide, the films' pages: products/dress-document.ts) and the pages React draws (layout/site-header.tsx
 * and ui/footer.tsx read the same lists). Their styles are site-chrome.css, and menu-sheet.js opens the menu.
 */
import { STORE_HREF, from } from "@/data/products";
import { BRAND_MARK_SVG } from "./layout/brand-mark";
import { promoLineHTML } from "./products/product-html";

/** The header's items. `k` is also what a page passes to say which item it belongs to. */
export const NAV_ITEMS = [
  { k: "office", label: "المكتب", href: "/office" },
  { k: "guide", label: "الدليل", href: "/guide" },
  { k: "encyclopedia", label: "الموسوعة", href: "/agents" },
  { k: "lab", label: "الشروحات", href: "/lab" },
  { k: "work", label: "شغلنا", href: "/work" },
] as const;
export type NavKey = (typeof NAV_ITEMS)[number]["k"];

/** The header's button on every page: a project of the visitor's own. The office's booking stays on the office's own
 * card and page, since its new orders are paused. */
export const HEADER_CTA = { label: "ابدأ مشروعك", href: from("/start", "header") } as const;

/** The footer's links. `#call` opens the call sheet, which the finished documents do not have. */
export const FOOTER_ITEMS: readonly { label: string; href: string }[] = [
  ...NAV_ITEMS.map(({ label, href }) => ({ label, href })),
  { label: "كل المنتجات", href: STORE_HREF },
  { label: "عننا", href: "/about" },
  { label: "ابدأ مشروعك", href: "/start" },
  { label: "كلّمنا", href: "#call" },
  { label: "الخصوصية", href: "/privacy" },
  { label: "الشروط", href: "/terms" },
];
/** The shop is another site: its link opens in a new tab. */
export const isOutside = (href: string): boolean => /^https?:/.test(href);
export const FOOTER_LINE = "حلول أونلاين — سيستمات ومواقع وتطبيقات بتشتغل لوحدها.";

export interface HeaderOptions {
  /** the item the page belongs to; the home and about pages have none */
  on?: NavKey;
  /** the page's path: the line above the header picks its product by it. Without it there is no line (the home page,
   * where the products are the first thing on the page) */
  line?: string;
  /** false for a page whose first scene runs under the header, and whose script makes it solid later */
  solid?: boolean;
}

/** The line above the header, the header itself (brand, the links on wide screens, the button, the menu button on
 * phones and tablets) and the menu sheet. */
export function siteHeaderHTML({ on, line, solid = true }: HeaderOptions = {}): string {
  const cur = (k: NavKey) => (k === on ? ' aria-current="page"' : "");
  return `${line ? promoLineHTML(line) : ""}
<header class="hdr${solid ? " solid" : ""}">
  <a class="brand" href="/" aria-label="حلول أونلاين — الرئيسية">
    ${BRAND_MARK_SVG}
    <span>حلول أونلاين</span>
  </a>
  <nav class="nav" aria-label="القائمة الرئيسية">
    ${NAV_ITEMS.map((i) => `<a href="${i.href}"${cur(i.k)}>${i.label}</a>`).join("\n    ")}
  </nav>
  <div class="hdr-cta">
    <a class="pill" href="${HEADER_CTA.href}">${HEADER_CTA.label}</a>
    <button class="mbtn" type="button" aria-expanded="false" aria-controls="mnav" aria-label="القائمة"><i></i><i></i></button>
  </div>
</header>
<div class="mnav" id="mnav" inert data-lenis-prevent>
  <nav aria-label="القائمة">
    <ol>
      ${NAV_ITEMS.map((i, n) => `<li style="--i:${n}"><a href="${i.href}"${cur(i.k)}><b>${String(n + 1).padStart(2, "0")}</b><span>${i.label}</span><i aria-hidden="true">←</i></a></li>`).join("\n      ")}
    </ol>
  </nav>
  <a class="pill mnav-cta" style="--i:${NAV_ITEMS.length}" href="${HEADER_CTA.href}">${HEADER_CTA.label} <span aria-hidden="true">←</span></a>
</div>`;
}

/** The footer. `tag` is "div" inside a finished document, which has a footer of its own for its sources and licences. */
export function siteFooterHTML(year: number, { tag = "footer", call = true }: { tag?: "footer" | "div"; call?: boolean } = {}): string {
  const items = FOOTER_ITEMS.filter((i) => call || i.href !== "#call");
  return `<${tag} class="site-ftr">
  <div>© ${year} ${FOOTER_LINE}</div>
  <nav aria-label="روابط الموقع">${items.map((i) => `<a href="${i.href}"${isOutside(i.href) ? ' target="_blank" rel="noopener"' : ""}>${i.label}</a>`).join("")}</nav>
</${tag}>`;
}

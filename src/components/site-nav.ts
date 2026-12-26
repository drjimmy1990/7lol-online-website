/**
 * The header's links, shared by the homepage (jumps inside the page) and every other page (links back to it, or to the item's own page).
 * Wide screens show them in the header; phones and tablets get the same list in a menu sheet (site-menu.js).
 */
import { BOOK_OFFICE_HREF, from } from "@/data/products";
import { BRAND_MARK_SVG } from "./layout/brand-mark";
import { promoLineHTML } from "./products/product-html";

export type NavWhere = "home" | "work" | "about";

/** The header's items, also used by the regular pages' header (layout/site-header.tsx). `id` is the item's
 * section on the homepage, `page` its own page: from any other page an item goes to its page when it has one.
 * The office, the guide and the posts always open their own page, the homepage included; `sec` only marks the
 * item while its section is on screen. */
export const NAV_ITEMS = [
  { k: "office", label: "المكتب", page: "/office" },
  { k: "guide", label: "الدليل", page: "/guide" },
  { k: "lab", label: "الشروحات", page: "/lab", sec: "act-lab" },
  { k: "work", label: "شغلنا", id: "act-work" },
  { k: "start", label: "تواصل", id: "act-start" },
] as const;
export type NavItem = (typeof NAV_ITEMS)[number];
const ITEMS = NAV_ITEMS;

/** Where an item goes from a page other than the homepage. */
export const awayHref = (i: NavItem): string => ("page" in i ? i.page : `/#${i.id}`);

/** The header's button on every page: the office's booking. */
export const HEADER_CTA = { label: "احجز مكتبك", href: from(BOOK_OFFICE_HREF, "header") } as const;

function attrs(i: NavItem, where: NavWhere): string {
  const home = where === "home";
  const id = "id" in i ? i.id : null;
  const href = home && id ? `#${id}` : awayHref(i);
  const go = home && id ? ` data-go="#${id}" data-sec="${id}"` : home && "sec" in i ? ` data-sec="${i.sec}"` : "";
  const cur = i.k === where ? ' class="on" aria-current="page"' : "";
  return `href="${href}"${go}${cur}`;
}

/** The line above the header, the header itself (brand, the links on wide screens, the button, the menu button on
 * phones and tablets) and the menu sheet. */
export function siteHeaderHTML(where: NavWhere): string {
  const home = where === "home";
  return `${promoLineHTML(home ? "/" : `/${where}`)}
<header class="hdr${home ? " solid" : ""}">
  <a class="brand" href="${home ? "#top" : "/"}"${home ? ' data-go="#top"' : ""} aria-label="حلول أونلاين — الرئيسية">
    ${BRAND_MARK_SVG}
    <span>حلول أونلاين</span>
  </a>
  <nav class="nav" aria-label="الأقسام">
    ${ITEMS.map((i) => `<a ${attrs(i, where)}>${i.label}</a>`).join("\n    ")}
  </nav>
  <div class="hdr-cta">
    <a class="pill" href="${HEADER_CTA.href}">${HEADER_CTA.label}</a>
    <button class="mbtn" type="button" aria-expanded="false" aria-controls="mnav" aria-label="القائمة"><i></i><i></i></button>
  </div>
</header>
<div class="mnav" id="mnav" inert data-lenis-prevent>
  <nav aria-label="القائمة">
    <ol>
      ${ITEMS.map((i, n) => `<li style="--i:${n}"><a ${attrs(i, where)}><b>${String(n + 1).padStart(2, "0")}</b><span>${i.label}</span><i aria-hidden="true">←</i></a></li>`).join("\n      ")}
    </ol>
  </nav>
  <a class="pill mnav-cta" style="--i:${ITEMS.length}" href="${HEADER_CTA.href}">${HEADER_CTA.label} <span aria-hidden="true">←</span></a>
</div>`;
}

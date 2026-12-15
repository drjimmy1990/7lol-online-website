/**
 * The header's links, shared by the homepage (jumps inside the page) and every other page (links back to it, or to the item's own page).
 * Wide screens show them in the header; phones and tablets get the same list in a menu sheet (site-menu.js).
 */
export type NavWhere = "home" | "work" | "about";

/** The header's items, also used by the regular pages' header (layout/site-header.tsx). `id` is the item's
 * section on the homepage, `page` its own page: from any other page an item goes to its page when it has one.
 * The posts always open their own page, the homepage included; `sec` only marks the item while its section is on screen. */
export const NAV_ITEMS = [
  { k: "work", label: "الشغل", id: "act-work" },
  { k: "stack", label: "العدّة", id: "act-stack" },
  { k: "lab", label: "الشروحات", page: "/lab", sec: "act-lab" },
  { k: "about", label: "عننا", page: "/about" },
  { k: "start", label: "تواصل", id: "act-start" },
] as const;
export type NavItem = (typeof NAV_ITEMS)[number];
const ITEMS = NAV_ITEMS;

/** Where an item goes from a page other than the homepage. */
export const awayHref = (i: NavItem): string => ("page" in i ? i.page : `/#${i.id}`);

function attrs(i: NavItem, where: NavWhere): string {
  const home = where === "home";
  const id = "id" in i ? i.id : null;
  const href = home && id ? `#${id}` : awayHref(i);
  const go = home && id ? ` data-go="#${id}" data-sec="${id}"` : home && "sec" in i ? ` data-sec="${i.sec}"` : "";
  const cur = i.k === where ? ' class="on" aria-current="page"' : "";
  return `href="${href}"${go}${cur}`;
}

/** On phones and tablets the links are in the menu; the posts also keep a link in the header itself. */
export const POSTS_LINK = NAV_ITEMS[2];

const cta = (where: NavWhere) => (where === "home" ? `href="#act-start" data-go="#act-start"` : `href="/start"`);

/** The header: brand, the links (wide screens), the call to action and the menu button (phones and tablets). */
export function siteHeaderHTML(where: NavWhere): string {
  const home = where === "home";
  return `<header class="hdr">
  <a class="brand" href="/"${home ? ' data-go="#act-chaos"' : ""} aria-label="حلول أونلاين — الرئيسية">
    <svg viewBox="270 270 505 510" aria-hidden="true"><polygon points="291,292 570,292 505,423 402,423 402,482 291,482" fill="#f4ece2"/><polygon points="622,292 753,292 505,761 372,761" fill="#ff5a1f"/><polygon points="616,292 624,292 376,761 368,761" fill="#7a2c10"/></svg>
    <span>حلول أونلاين</span>
  </a>
  <nav class="nav" aria-label="الأقسام">
    ${ITEMS.map((i) => `<a ${attrs(i, where)}>${i.label}</a>`).join("\n    ")}
  </nav>
  <div class="hdr-cta">
    <a class="hdr-posts" href="${POSTS_LINK.page}">${POSTS_LINK.label}</a>
    <a class="pill" ${cta(where)}>ابدأ مشروعك</a>
    <button class="mbtn" type="button" aria-expanded="false" aria-controls="mnav" aria-label="القائمة"><i></i><i></i></button>
  </div>
</header>
<div class="mnav" id="mnav" inert data-lenis-prevent>
  <nav aria-label="القائمة">
    <ol>
      ${ITEMS.map((i, n) => `<li style="--i:${n}"><a ${attrs(i, where)}><b>${String(n + 1).padStart(2, "0")}</b><span>${i.label}</span><i aria-hidden="true">←</i></a></li>`).join("\n      ")}
    </ol>
  </nav>
  <a class="pill mnav-cta" style="--i:${ITEMS.length}" ${cta(where)}>ابدأ مشروعك <span aria-hidden="true">←</span></a>
</div>`;
}

/**
 * The products as they show outside their own pages: the shelf at the top of every page, the card inside a page, and the
 * strip with all of them further down. Plain HTML strings, so the same markup serves the pages React draws, the
 * pages sent as one block (home, work, about) and the finished documents (the office, the guide).
 * Their styles are products.css; every class starts with `pz`.
 */
import { BUNDLE_HREF, type Product, type ProductKey, PRODUCTS, STATE_LABEL, from, mainAction, product, secondAction } from "@/data/products";

const stateClass = (p: Product) => (p.state === "available" ? "open" : p.state === "paused" ? "paused" : "book");
const stateHTML = (p: Product) => `<span class="pz-state ${stateClass(p)}">${STATE_LABEL[p.state]}</span>`;

function imgHTML(p: Product, sizes: string, eager = false): string {
  const i = p.image;
  return `<img src="${i.large}" srcset="${i.small} ${i.smallWidth}w, ${i.large} ${i.largeWidth}w" sizes="${sizes}" alt="${i.alt}" style="aspect-ratio:${i.ratio}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">`;
}

/** The shelf at the top of every page: everything on sale, seen on a phone before any scrolling (the owner, 2027-01-01: the
 * products were buried, the encyclopedia up to 28 screens down). On a product's own page its tile leads to the price. */
const SHELF_ORDER: ProductKey[] = ["office", "encyclopedia", "guide"];
export function productShelfHTML(path = "/"): string {
  const page = path.split(/[?#]/)[0].replace(/\/+$/, "") || "/";
  const tile = (k: string, name: string, tag: string, href: string, here = false) =>
    `<a class="pz-t" href="${href}"${here ? ' aria-current="true"' : ""}><img src="/products/shelf-${k}.webp" width="264" height="120" alt="" decoding="async"><span><b>${name}</b><i>${tag}</i></span></a>`;
  const tiles = SHELF_ORDER.map((k) => {
    const p = product(k), here = page === p.href;
    return tile(k, p.name, here ? "السعر والشراء" : p.tag, here ? p.buy : from(p.href, "shelf"), here);
  });
  tiles.push(tile("bundle", "الباكدج", "الاتنين سوا", from(BUNDLE_HREF, "shelf-both")));
  return `<nav class="pz pz-shelf" aria-label="منتجاتنا">${tiles.join("")}</nav>`;
}

/** The guide in one line over the shelf, on the office's pages only: it stood there until the shelf came on 2027-01-01, and sent the guide
 * more visitors than any other place on the site. Counted as from=line, as before. */
export function guideLineHTML(path = "/"): string {
  if (!/^\/office(\/|$|\?|#)/.test(path)) return "";
  return `<a class="pz pz-line1" href="${from(product("guide").href, "line")}"><span>الدليل الكامل: 406 أداة مجانية</span><i>شوفه من جوه <span aria-hidden="true">←</span></i></a>`;
}

/** The link that buys a page's own product, as the page's price part writes it (the first link to the shop): its words hold the price, so
 * the button in the first screen can never say another one. `price` finds the number when those words have none. */
export function shopLink(html: string, price?: RegExp): { href: string; label: string } | null {
  const a = /<a\b[^>]*\bhref="(https:\/\/[^"]*nzmly\.com\/l\/[^"]+)"[^>]*>([^<]+)<\/a>/.exec(html);
  if (!a) return null;
  const n = !/\d/.test(a[2]) && price ? price.exec(html)?.[1] : undefined;
  return { href: a[1], label: n ? `${a[2].trim()} بـ ${n} جنيه` : a[2].trim() };
}
/** That link as the button of the first screen. */
export const buyButtonHTML = (b: { href: string; label: string }): string =>
  `<div class="pz pz-buy"><a class="pz-go" href="${b.href}" target="_blank" rel="noopener">${b.label}</a></div>`;

/** One product as a card inside a page. `lead` replaces the headline; it may hold <br> and <em>. */
export function productCardHTML(key: ProductKey, place: string, lead?: string): string {
  const p = product(key);
  const main = mainAction(p, place), second = secondAction(p, place);
  return `<aside class="pz pz-card" aria-label="${p.name}">
  <a class="pz-pic" href="${from(p.href, place)}" tabindex="-1" aria-hidden="true">${imgHTML(p, "(max-width: 900px) 92vw, 480px")}</a>
  <div class="pz-body">
    ${stateHTML(p)}
    <h3>${lead ?? p.title}</h3>
    <p>${lead ? p.short : p.line}</p>
    <div class="pz-acts"><a class="pz-go" href="${main.href}">${main.label}</a>${second ? `<a class="pz-more" href="${second.href}">${second.label}</a>` : ""}</div>
  </div>
</aside>`;
}

/** The products in one strip, for the end of a page. `skip` leaves one out (a page about it has no need of it). */
export function productStripHTML(place: string, skip?: ProductKey): string {
  const both = `<div class="pz-item">
      <a class="pz-pic" href="${from(BUNDLE_HREF, place)}" tabindex="-1" aria-hidden="true"><img src="/products/shelf-bundle.webp" width="264" height="120" alt="" style="object-position:50% 50%" loading="lazy" decoding="async"></a>
      <div><a class="pz-name" href="${from(BUNDLE_HREF, place)}">الباكدج</a><span class="pz-d">الموسوعة والدليل مع بعض، أوفر من إنك تاخد كل واحد لوحده.</span>${stateHTML(product("encyclopedia"))}</div>
      <a class="pz-go sm ghost" href="${from(BUNDLE_HREF, place)}">شوف الباكدج</a>
    </div>`;
  const items = PRODUCTS.filter((p) => p.key !== skip)
    .map((p) => {
      const main = mainAction(p, place);
      return `<div class="pz-item">
      <a class="pz-pic" href="${from(p.href, place)}" tabindex="-1" aria-hidden="true">${imgHTML(p, "132px")}</a>
      <div><a class="pz-name" href="${from(p.href, place)}">${p.name}</a><span class="pz-d">${p.short}</span>${stateHTML(p)}</div>
      <a class="pz-go sm${p.state === "available" ? " ghost" : ""}" href="${main.href}">${main.label}</a>
    </div>`;
    })
    .concat(both)
    .join("\n    ");
  return `<aside class="pz pz-strip" aria-label="من حلول أونلاين">
  <p class="pz-k">عندنا كمان</p>
  <div class="pz-items${skip ? " pz-by3" : ""}">
    ${items}
  </div>
</aside>`;
}

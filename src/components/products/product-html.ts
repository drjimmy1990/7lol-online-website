/**
 * The products as they show outside their own pages: the line above the header, the card inside a page, and the
 * strip with all of them at the end of a page. Plain HTML strings, so the same markup serves the pages React draws, the
 * pages sent as one block (home, work, about) and the finished documents (the office, the guide).
 * Their styles are products.css; every class starts with `pz`.
 */
import { type Product, type ProductKey, PRODUCTS, STATE_LABEL, from, mainAction, product, secondAction } from "@/data/products";

const stateClass = (p: Product) => (p.state === "available" ? "open" : p.state === "paused" ? "paused" : "book");
const stateHTML = (p: Product) => `<span class="pz-state ${stateClass(p)}">${STATE_LABEL[p.state]}</span>`;

function imgHTML(p: Product, sizes: string, eager = false): string {
  const i = p.image;
  return `<img src="${i.large}" srcset="${i.small} ${i.smallWidth}w, ${i.large} ${i.largeWidth}w" sizes="${sizes}" alt="${i.alt}" style="aspect-ratio:${i.ratio}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">`;
}

/** Which product the line above the header shows on a page: the guide on the office's own page, the office everywhere else
 * (the topics have the guide's card in their middle, and the newest thing on sale is the office). */
export const promoFor = (path: string): Product => product(path.startsWith("/office") ? "guide" : "office");

/** The line above the header: one product in one line, seen on a phone without opening the menu. */
export function promoLineHTML(path = "/"): string {
  const p = promoFor(path);
  const tag = p.state === "available" ? `<b>${STATE_LABEL.available}</b>` : "";
  return `<a class="pz pz-promo" href="${from(p.href, "line")}">${tag}<span>${p.promo}</span><i>${p.promoGo} <span aria-hidden="true">←</span></i></a>`;
}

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
  const items = PRODUCTS.filter((p) => p.key !== skip)
    .map((p) => {
      const main = mainAction(p, place);
      return `<div class="pz-item">
      <a class="pz-pic" href="${from(p.href, place)}" tabindex="-1" aria-hidden="true">${imgHTML(p, "132px")}</a>
      <div><a class="pz-name" href="${from(p.href, place)}">${p.name}</a><span class="pz-d">${p.short}</span>${stateHTML(p)}</div>
      <a class="pz-go sm${p.state === "available" ? " ghost" : ""}" href="${main.href}">${main.label}</a>
    </div>`;
    })
    .join("\n    ");
  return `<aside class="pz pz-strip" aria-label="من حلول أونلاين">
  <p class="pz-k">عندنا كمان</p>
  <div class="pz-items">
    ${items}
  </div>
</aside>`;
}

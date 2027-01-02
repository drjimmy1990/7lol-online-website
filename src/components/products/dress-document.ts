/**
 * What the site adds to a finished document (the office, the guide, the tree, a film's page) as it is served: the
 * site's header and footer in place of the document's own header, so every page of the site has the same menu; the
 * document's own links as a second row under it; the line above the header; and a product's card where the page asks
 * for one. The documents are made in the studio and are never edited here: these are replacements on the way out, and
 * one that finds nothing to replace changes nothing (scripts/test-dress-document.ts checks they all still find it).
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { ProductKey } from "@/data/products";
import { type NavKey, siteFooterHTML, siteHeaderHTML } from "@/components/site-nav";
import { buyButtonHTML, productCardHTML, productStripHTML, shopLink } from "./product-html";

/** The header as the studio's documents write it: the brand, then a <nav> of the page's own links. */
export const OWN_HEADER = /<header class="top">[\s\S]*?<\/header>/;

const read = (path: string) => readFileSync(join(process.cwd(), path), "utf8");
const once = (make: () => string) => {
  let made: string | undefined;
  return () => (made ??= make());
};

/** The site's colours, written on the boxes the site adds and nowhere else: a document has names of its own. */
const chromeCss = once(() => {
  const colours = /:root\s*\{([\s\S]*?)\}/.exec(read("src/styles/tokens.css"))?.[1] ?? "";
  return `${read("src/components/products/products.css")}
.hdr,.mnav,.sub-nav,.site-ftr{${colours.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\s+/g, " ")}}
:root{--hdr:72px}@media (max-width:760px){:root{--hdr:62px}}
html{scroll-padding-top:calc(var(--hdr) + 14px)!important}@media (min-width:901px){html:has(.sub-nav){scroll-padding-top:calc(var(--hdr) + 60px)!important}}
${read("src/components/site-chrome.css")}
/* a film's page starts with three cards that sat close under its own header */
main>.three:first-child{margin-top:18px}`;
});

/** The menu's script as the site's pages import it, turned into a plain one. */
const menuJs = once(
  () => `(function(){${read("src/components/menu-sheet.js").replace("export function", "function")}
initMenu({on:function(el,type,fn,opts){el.addEventListener(type,fn,opts)},lenis:null})})()`,
);

/** On a film's page these lead to its parts about the office and the guide, or back to «الشروحات»: the menu above has all three. */
const IN_MENU = new Set(["#office", "#guide", "#more", "/lab"]);

/** The document's own links as the row under the header. The one it marks (`whole`) goes to the far end, in lime. */
function subNavHTML(header: string, on: NavKey, label?: string): string {
  const nav = /<nav\b[^>]*>([\s\S]*?)<\/nav>/.exec(header)?.[1] ?? "";
  const links = [...nav.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/g)]
    .map(([, attrs, text]) => ({ href: /\bhref="([^"]*)"/.exec(attrs)?.[1] ?? "", main: /\bclass="[^"]*\bwhole\b/.test(attrs), text }))
    .filter((l) => l.href && !(on === "lab" && IN_MENU.has(l.href)));
  // one link is not a menu
  if (links.length < 2) return "";
  const row = [...links.filter((l) => !l.main), ...links.filter((l) => l.main)];
  return `<nav class="sub-nav" aria-label="أقسام الصفحة">${label ? `<b>${label}</b>` : ""}${row.map((l) => `<a${l.main ? ' class="go-to"' : ""} href="${l.href}">${l.text}</a>`).join("")}</nav>`;
}

export interface Dress {
  /** the page's path, which decides the product the line above the header shows */
  path: string;
  /** the menu's item the page belongs to */
  on: NavKey;
  /** the page's short name, first in the row of its own links */
  label?: string;
  /** rules that fit the document under the site's header */
  css?: string;
  /** a product's card, put just before the first place `before` is found */
  card?: { key: ProductKey; place: string; before: string; lead?: string };
  /** all the other products in one strip, put just before the first place `before` is found; `skip` is the page's own */
  strip?: { place: string; before: string; skip?: ProductKey };
  /** the button that buys the page's product, in its first screen: put before `before`, or in place of it when `instead` writes it its own way.
   * Its link and price are read from the page's own price part. */
  buy?: { before: string; price?: RegExp; instead?: (b: { href: string; label: string }) => string };
}

export function dressDocument(html: string, { path, on, label, css = "", card, strip, buy }: Dress): string {
  const own = OWN_HEADER.exec(html)?.[0] ?? "";
  let out = own ? html.replace(own, () => "") : html;
  out = out.replace("</head>", () => `<style>${chromeCss()}\n${css}</style>\n</head>`);
  out = out.replace(/<body[^>]*>/, (body) => `${body}\n${siteHeaderHTML({ on, line: path })}\n${subNavHTML(own, on, label)}`);
  const shop = buy ? shopLink(html, buy.price) : null;
  if (buy && shop) out = out.replace(buy.before, () => (buy.instead ? buy.instead(shop) : `${buyButtonHTML(shop)}\n${buy.before}`));
  if (card) {
    const block = `<div class="pz-wrap">${productCardHTML(card.key, card.place, card.lead)}</div>\n`;
    out = out.replace(card.before, () => block + card.before);
  }
  if (strip) {
    const block = `<div class="pz-wrap">${productStripHTML(strip.place, strip.skip)}</div>\n`;
    out = out.replace(strip.before, () => block + strip.before);
  }
  // before the document's own footer (its sources and licences), whose empty space at the end is for its fixed button
  out = out.replace(/<footer\b/, (footer) => `${siteFooterHTML(new Date().getFullYear(), { tag: "div", call: false })}\n${footer}`);
  return out.replace("</body>", () => `<script>${menuJs()}</script>\n</body>`);
}

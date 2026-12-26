/**
 * What the site adds to a finished document (the office, the guide, the tree, a film's page) as it is served: the
 * site's logo in place of the document's own, the line above the header, and a product's card where the page asks
 * for one. The documents are made in the studio and are never edited here: these are replacements on the way out,
 * and one that finds nothing to replace changes nothing (scripts/test-dress-document.ts checks they all still find it).
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { BRAND_MARK_SVG } from "@/components/layout/brand-mark";
import type { ProductKey } from "@/data/products";
import { productCardHTML, promoLineHTML } from "./product-html";

/** The brand as the studio's documents write it. */
export const OWN_BRAND = '<a class="brand" href="/"><b dir="ltr">7lol</b><span>حلول أونلاين</span></a>';
const SITE_BRAND = `<a class="brand" href="/" aria-label="حلول أونلاين — الرئيسية">${BRAND_MARK_SVG.replace("<svg ", '<svg class="pz-mark" ')}<span>حلول أونلاين</span></a>`;

let css: string | null = null;
const productsCss = () => (css ??= readFileSync(join(process.cwd(), "src/components/products/products.css"), "utf8"));

export interface Dress {
  /** the page's path, which decides the product the line shows */
  path: string;
  /** the document's header lies over its first section (the office), so it moves down by the line's height */
  headerOverHero?: boolean;
  /** a product's card, put just before the first place `before` is found */
  card?: { key: ProductKey; place: string; before: string; lead?: string };
}

export function dressDocument(html: string, { path, headerOverHero, card }: Dress): string {
  const style = `<style>${productsCss()}
.brand{align-items:center!important}.brand .pz-mark{width:30px;height:30px;flex:none}
${headerOverHero ? ".top{top:36px!important}@media (max-width:520px){.top{top:34px!important}}" : ""}</style>`;
  let out = html.replace(OWN_BRAND, () => SITE_BRAND);
  out = out.replace("</head>", () => `${style}\n</head>`);
  out = out.replace(/<body[^>]*>/, (body) => `${body}\n${promoLineHTML(path)}`);
  if (card) {
    const block = `<div class="pz-wrap">${productCardHTML(card.key, card.place, card.lead)}</div>\n`;
    out = out.replace(card.before, () => block + card.before);
  }
  return out;
}

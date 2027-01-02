import { readFileSync } from "node:fs";
import { join } from "node:path";
import { GTM_ID } from "@/lib/analytics";
import { SITE_URL, absoluteUrl } from "@/lib/seo/config";
import { guideLineHTML, productShelfHTML } from "@/components/products/product-html";

export const dynamic = "force-static";

/**
 * The manual of the office (Company HQ 4): the same page that comes with the program, with its search. It is made in the
 * studio repo: board-ai-company/qa/port_manual.py writes manual.html and public/office/manual/, so change it there, not here.
 */

// The same choices as lib/analytics.ts: statistics only, WhatsApp clicks counted, and Google's file
// waits until the page has opened.
const analytics = GTM_ID
  ? `<script>(function(){window.dataLayer=window.dataLayer||[];function g(){dataLayer.push(arguments)}
g("consent","default",{ad_storage:"denied",ad_user_data:"denied",ad_personalization:"denied",analytics_storage:"granted"});g("js",new Date());
function load(){var s=document.createElement("script");s.async=true;s.src="https://www.googletagmanager.com/gtm.js?id=${GTM_ID}";document.head.appendChild(s)}
addEventListener("load",function(){setTimeout(function(){"requestIdleCallback" in window?requestIdleCallback(load,{timeout:4000}):load()},5000)});
document.addEventListener("click",function(e){if(e.target.closest&&e.target.closest('a[href*="//wa.me/"]'))g("event","whatsapp_click",{})},true)})()</script>`
  : "";

export function GET() {
  const html = readFileSync(join(process.cwd(), "src/app/office/manual/manual.html"), "utf8");
  const title = /<title>([^<]+)</.exec(html)?.[1] ?? "";
  const description = /name="description" content="([^"]+)"/.exec(html)?.[1] ?? "";
  const url = absoluteUrl("/office/manual");
  const image = `${SITE_URL}/og/office-hq4.jpg`;
  const head = `<link rel="canonical" href="${url}">
<link rel="icon" href="/favicon.ico">
<meta property="og:type" content="website">
<meta property="og:locale" content="ar_EG">
<meta property="og:site_name" content="حلول أونلاين">
<meta property="og:url" content="${url}">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${description}">
<meta property="og:image" content="${image}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
${analytics}`;
  // a function, so a "$" in the text is never read as a pattern
  // the site's shelf of products stands over the manual here; the copy that comes with the program has none
  const css = readFileSync(join(process.cwd(), "src/components/products/products.css"), "utf8");
  const page = html.replace("<!--head-->", () => `${head}\n<style>${css}\n.pz-top{grid-column:1/-1}.pz-top>.pz-shelf{margin:0}</style>`).replace("<body>", () => `<body>\n<div class="pz-top">${guideLineHTML("/office/manual")}${productShelfHTML("/office/manual")}</div>`);
  return new Response(page, {
    headers: { "Content-Type": "text/html; charset=utf-8" },
  });
}

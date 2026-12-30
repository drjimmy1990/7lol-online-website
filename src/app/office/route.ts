import { readFileSync } from "node:fs";
import { join } from "node:path";
import { GTM_ID } from "@/lib/analytics";
import { SITE_URL, absoluteUrl } from "@/lib/seo/config";
import { dressDocument } from "@/components/products/dress-document";
import { product } from "@/data/products";

export const dynamic = "force-static";

/**
 * The office page: a finished document with its own type, colours and 3D floor, so it brings no
 * layout, no chat button and no React. Its files live in public/office/, and the page is made in the
 * studio repo: qa/port_page.mjs writes office.html and those files, so edit it there, not here.
 */

// The same choices as lib/analytics.ts: statistics only, WhatsApp clicks counted, and Google's file
// waits until the 3D office has opened.
const analytics = GTM_ID
  ? `<script>(function(){window.dataLayer=window.dataLayer||[];function g(){dataLayer.push(arguments)}
g("consent","default",{ad_storage:"denied",ad_user_data:"denied",ad_personalization:"denied",analytics_storage:"granted"});g("js",new Date());
function load(){var s=document.createElement("script");s.async=true;s.src="https://www.googletagmanager.com/gtm.js?id=${GTM_ID}";document.head.appendChild(s)}
addEventListener("load",function(){setTimeout(function(){"requestIdleCallback" in window?requestIdleCallback(load,{timeout:4000}):load()},5000)});
document.addEventListener("click",function(e){if(e.target.closest&&e.target.closest('a[href*="//wa.me/"]'))g("event","whatsapp_click",{})},true)})()</script>`
  : "";

export function GET() {
  const html = readFileSync(join(process.cwd(), "src/app/office/office.html"), "utf8");
  const title = /<title>([^<]+)</.exec(html)?.[1] ?? "";
  const description = /name="description" content="([^"]+)"/.exec(html)?.[1] ?? "";
  const url = absoluteUrl("/office");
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
  // a smaller product's card (the encyclopedia, whose page also sells it with the guide) sits after the office's own price and first steps; while the office takes no new orders it moves
  // up beside the offers and says what can be bought today
  const paused = product("office").state === "paused";
  const lead = paused ? "طلبات المكتب الجديدة متوقفة حاليًا.<br><em>الدليل تقدر تاخده النهارده.</em>" : "عايز تبدأ بحاجة أصغر؟ <em>خد الموسوعة، لوحدها أو مع الدليل.</em>";
  const page = dressDocument(html.replace("<!--head-->", () => head), {
    path: "/office",
    on: "office",
    label: "المكتب",
    // the page kept room for a header lying over its first scene; the site's header stands above it instead
    css: `.hero{min-height:max(calc(100svh - 154px),640px);padding-top:36px}.hero::before{display:none}
@media (max-width:900px){.hero{min-height:0;padding-top:26px}}`,
    card: { key: paused ? "guide" : "encyclopedia", place: "office", before: paused ? '<section class="prices' : '<section class="faq', lead },
  });
  return new Response(page, {
    headers: { "Content-Type": "text/html; charset=utf-8" },
  });
}

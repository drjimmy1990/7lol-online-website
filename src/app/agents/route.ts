import { readFileSync } from "node:fs";
import { join } from "node:path";
import { GTM_ID } from "@/lib/analytics";
import { SITE_URL, absoluteUrl } from "@/lib/seo/config";
import { dressDocument } from "@/components/products/dress-document";

export const dynamic = "force-static";

/**
 * The encyclopedia of AI weapons (MCP tools, skills and agents): a bench where the visitor hands the robot a tool and
 * the real config file is written, the encyclopedia from inside, its free sample, and the price of it alone or with the
 * guide. Its files live in public/agents/. Made in the studio repo: 01-active/encyclopedia-launch/ (make.py writes the
 * document, port.mjs puts it here, prices.json holds the prices), so edit it there.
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
  const html = readFileSync(join(process.cwd(), "src/app/agents/agents.html"), "utf8");
  const title = /<title>([^<]+)</.exec(html)?.[1] ?? "";
  const description = /name="description" content="([^"]+)"/.exec(html)?.[1] ?? "";
  const url = absoluteUrl("/agents");
  const image = `${SITE_URL}/og/agents.jpg`;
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
  return new Response(dressDocument(html.replace("<!--head-->", () => head), {
    path: "/agents",
    on: "encyclopedia",
    label: "الموسوعة",
    css: `.en-hero .en-btn{white-space:nowrap}@media (min-width:761px){.en-hero .en-act{flex-direction:column}}
@media (max-width:760px){.en-hero .en-btn{padding:0 8px;font-size:16px}.en-hero .en-btn:first-child{flex:1.55 1 0}}`,
    buy: {
      before: '<a class="en-btn" href="#pay">شوف السعر</a>',
      instead: (b) => `<a class="en-btn" href="${b.href}" target="_blank" rel="noopener">${b.label}</a>`,
    },
    strip: { place: "agents", before: '<section class="en-dead', skip: "encyclopedia" },
  }), {
    headers: { "Content-Type": "text/html; charset=utf-8" },
  });
}

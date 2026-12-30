import { readFileSync } from "node:fs";
import { join } from "node:path";
import { GTM_ID } from "@/lib/analytics";
import { SITE_URL, absoluteUrl } from "@/lib/seo/config";
import { dressDocument } from "@/components/products/dress-document";

export const dynamic = "force-static";

/**
 * The page of the film «12 قدرة» in «الشروحات»: twelve free abilities for an AI (five Skills, three MCP, four Agents), in the
 * film's order, each with what it does, its link, the line to copy and the first request to write; who should start where;
 * what needs a key; then the products. A finished document. Its files live in public/qudrat/, and it is made in the studio repo:
 * board-ai-fifteen/qa/page/make.py writes the document and board-ai-fifteen/qa/port_page.mjs puts it here, so edit it there.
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
  const html = readFileSync(join(process.cwd(), "src/app/lab/12-ai-abilities/page.html"), "utf8");
  const title = /<title>([^<]+)</.exec(html)?.[1] ?? "";
  const description = /name="description" content="([^"]+)"/.exec(html)?.[1] ?? "";
  const url = absoluteUrl("/lab/12-ai-abilities");
  const image = `${SITE_URL}/og/qudrat.jpg`;
  const head = `<link rel="canonical" href="${url}">
<link rel="icon" href="/favicon.ico">
<meta property="og:type" content="article">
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
  return new Response(dressDocument(html.replace("<!--head-->", () => head), { path: "/lab/12-ai-abilities", on: "lab" }), {
    headers: { "Content-Type": "text/html; charset=utf-8" },
  });
}

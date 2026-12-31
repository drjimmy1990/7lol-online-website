import { readFileSync } from "node:fs";
import { join } from "node:path";
import { GTM_ID } from "@/lib/analytics";
import { SITE_URL, absoluteUrl } from "@/lib/seo/config";
import { dressDocument } from "@/components/products/dress-document";

export const dynamic = "force-static";

/**
 * The shoebox film's page in «الشروحات»: the ten projects in the film's order, then the GitHub guide. A finished
 * document with its own type and colours, like /tree. The section's list, the sitemap and the feed read the post
 * with the same slug (its text is the plain version of this page). Its files live in public/shoebox/, and it is made
 * in the studio repo: board-shoebox-company/out/lab/make_lab_page.py writes page.html and those files, so edit it there.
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
  const html = readFileSync(join(process.cwd(), "src/app/lab/shoebox-company-github-projects/page.html"), "utf8");
  const title = /<title>([^<]+)</.exec(html)?.[1] ?? "";
  const description = /name="description" content="([^"]+)"/.exec(html)?.[1] ?? "";
  const url = absoluteUrl("/lab/shoebox-company-github-projects");
  const image = `${SITE_URL}/og/shoebox.jpg`;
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
  return new Response(dressDocument(html.replace("<!--head-->", () => head), {
    path: "/lab/shoebox-company-github-projects",
    on: "lab",
    card: { key: "encyclopedia", place: "shoebox-end", before: "</main>", lead: "عايز الـ AI بتاعك <em>يشتغل بإيده؟</em>" },
  }), {
    headers: { "Content-Type": "text/html; charset=utf-8" },
  });
}

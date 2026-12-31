import { readFileSync } from "node:fs";
import { join } from "node:path";
import { SITE_URL, absoluteUrl } from "@/lib/seo/config";
import { dressDocument } from "@/components/products/dress-document";

export const dynamic = "force-static";

/**
 * «بدّل اللينك»: one field that turns a link into its ready versions, then the ten of the film with their limits. A finished
 * document like /tree. It is made in the studio repo (board-link-swap/qa/page/make.py, put here by qa/port_page.mjs), so edit it there.
 * No Google Tag Manager here, on purpose: the page promises that the link is not sent to us, and outbound-click tracking would send it.
 */
export function GET() {
  const html = readFileSync(join(process.cwd(), "src/app/badel/badel.html"), "utf8");
  const title = /<title>([^<]+)</.exec(html)?.[1] ?? "";
  const description = /name="description" content="([^"]+)"/.exec(html)?.[1] ?? "";
  const url = absoluteUrl("/badel");
  const image = `${SITE_URL}/og/badel.jpg`;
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
<meta name="twitter:card" content="summary_large_image">`;
  // a function, so a "$" in the text is never read as a pattern
  return new Response(dressDocument(html.replace("<!--head-->", () => head), {
    path: "/badel",
    on: "lab",
    card: { key: "encyclopedia", place: "badel-end", before: "</main>", lead: "عايز الـ AI بتاعك <em>يفتح اللينكات بنفسه؟</em>" },
  }), {
    headers: { "Content-Type": "text/html; charset=utf-8" },
  });
}

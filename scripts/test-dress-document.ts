// The site's header, its row of links, footer and card must still find their place in the studio's documents after a
// new export, and every page must end up with the same menu.
// Run: npx tsx scripts/test-dress-document.ts
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { HEADER_CTA, NAV_ITEMS, type NavKey, siteFooterHTML, siteHeaderHTML } from "../src/components/site-nav";
import { OWN_HEADER, dressDocument } from "../src/components/products/dress-document";
import { shopLink } from "../src/components/products/product-html";
import { BUY_OFFICE_HREF, product } from "../src/data/products";

const count = (s: string, part: string) => s.split(part).length - 1;
const docs: { file: string; path: string; on: NavKey; label?: string; row: string[] }[] = [
  { file: "src/app/office/office.html", path: "/office", on: "office", label: "المكتب", row: ["#does", "#pay", "/office/manual", "#prices"] },
  { file: "src/app/guide/guide.html", path: "/guide", on: "guide", label: "الدليل", row: ["/tree", "#inside", "#pay"] },
  { file: "src/app/agents/agents.html", path: "/agents", on: "encyclopedia", label: "الموسوعة", row: ["#inside", "#free", "#which", "#pay"] },
  { file: "src/app/tree/tree.html", path: "/tree", on: "guide", row: ["#top", "#pay", "#guide"] },
  { file: "src/app/badel/badel.html", path: "/badel", on: "lab", row: ["#top", "#ten"] },
  { file: "src/app/kod/kod.html", path: "/kod", on: "lab", row: ["#tools", "#free"] },
  { file: "src/app/lab/night-shift-github-projects/page.html", path: "/lab/night-shift-github-projects", on: "lab", row: ["#ten", "#sheet"] },
  { file: "src/app/lab/shoebox-company-github-projects/page.html", path: "/lab/shoebox-company-github-projects", on: "lab", row: [] },
  { file: "src/app/lab/mcp-12-weapons/page.html", path: "/lab/mcp-12-weapons", on: "lab", row: ["#weapons", "#rule"] },
  { file: "src/app/lab/12-ai-abilities/page.html", path: "/lab/12-ai-abilities", on: "lab", row: ["#all", "#start", "#key"] },
  { file: "src/app/lab/app-from-10-free-projects/page.html", path: "/lab/app-from-10-free-projects", on: "lab", row: ["#ten", "#start", "#paid"] },
];
// a new film page must be added above
for (const slug of readdirSync("src/app/lab")) assert.ok(docs.some((d) => d.path === `/lab/${slug}`), `src/app/lab/${slug} is in this test's list`);

for (const { file, path, on, label, row } of docs) {
  const html = readFileSync(file, "utf8");
  assert.ok(OWN_HEADER.test(html), `${file}: its own header is written as expected`);
  assert.ok(html.includes("</head>") && /<body[^>]*>/.test(html) && html.includes("</body>"), `${file}: has a head and a body`);
  assert.equal(count(html, "<footer"), 1, `${file}: has one footer of its own`);
  const out = dressDocument(html, { path, on, label });
  assert.ok(!OWN_HEADER.test(out), `${file}: its own header is gone`);
  assert.ok(out.includes(siteHeaderHTML({ on, line: path })), `${file}: the site's header is in`);
  assert.equal(count(out, '<header class="hdr'), 1, `${file}: one header`);
  assert.equal(count(out, 'class="pz pz-shelf"'), 1, `${file}: the products' shelf is in, once`);
  assert.ok(out.indexOf('class="pz pz-shelf"') < out.indexOf('<header class="hdr'), `${file}: the shelf is the first thing on the page`);
  for (const k of ["office", "guide", "encyclopedia", "bundle"]) assert.equal(count(out, `/products/shelf-${k}.webp" width="264" height="120" alt="" decoding`), 1, `${file}: ${k} is on the shelf`);
  assert.equal(count(out, '<div class="site-ftr">'), 1, `${file}: the site's footer links are in, once`);
  assert.ok(!out.includes('href="#call"'), `${file}: no link to the call sheet, which it does not have`);
  assert.ok(out.includes("initMenu({on:function") && !/\bexport function\b/.test(out), `${file}: the menu's script is a plain one`);
  // the row of the page's own links: as expected, and every part it names is on the page
  const nav = /<nav class="sub-nav"[^>]*>([\s\S]*?)<\/nav>/.exec(out)?.[1] ?? "";
  const hrefs = [...nav.matchAll(/href="([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(hrefs, row, `${file}: the page's own links`);
  for (const h of hrefs) if (h.startsWith("#")) assert.ok(new RegExp(`\\bid="${h.slice(1)}"`).test(html), `${file}: has a part called ${h}`);
}

// the button in the first screen: its link and its price are the ones of the page's own price part, and its place is still there
for (const [file, route, id] of [["guide/guide.html", "guide", "wGFAFKffRC"], ["tree/tree.html", "tree", "wGFAFKffRC"], ["agents/agents.html", "agents", "EWBXzfdjhG"], ["office/office.html", "office", "rFndGzgRQA"]]) {
  const html = readFileSync(`src/app/${file}`, "utf8"), b = shopLink(html, /اشتريه بـ ([\d,]+) جنيه/);
  assert.ok(b?.href.endsWith(`/l/${id}`) && /\d/.test(b.label), `${file}: the buy button has its link and its price`);
  const before = /before: '([^']+)'/.exec(/\bbuy: \{[\s\S]{0,400}/.exec(readFileSync(`src/app/${route}/route.ts`, "utf8"))?.[0] ?? "")?.[1] ?? "";
  assert.ok(before && count(html, before) === 1, `${file}: the button's place is on the page, once`);
}
assert.equal(count(siteHeaderHTML({ on: "office", line: "/office" }), "/guide?from=line"), 1, "the office has the guide's line");
assert.equal(count(siteHeaderHTML({ on: "guide", line: "/guide" }), "?from=line"), 0, "the guide has none");

// a document's own styles must not reach into the site's header, menu and footer: no class name of theirs is used in
// both, except .brand, which site-chrome.css writes with more weight (.hdr .brand)
const ours = new Set([...readFileSync("src/components/site-chrome.css", "utf8").replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/\.([a-z][\w-]*)(?=[^{}]*\{)/g)].map((m) => m[1]));
for (const name of ["brand", "ask"]) ours.delete(name);
assert.ok(ours.has("is-open") && ours.has("sub-nav"), "the header's class names are read");
for (const { file } of docs) {
  const html = readFileSync(file, "utf8");
  const sheets = [...html.matchAll(/<link rel="stylesheet" href="(\/[^"?]+)/g)].map((m) => readFileSync(`public${m[1]}`, "utf8"));
  const css = [...sheets, ...[...html.matchAll(/<style>([\s\S]*?)<\/style>/g)].map((m) => m[1])].join("\n").replace(/\/\*[\s\S]*?\*\//g, "");
  assert.ok(css.length > 500, `${file}: its styles are read`);
  const theirs = new Set([...css.matchAll(/([^{}]*)\{/g)].flatMap((m) => [...m[1].matchAll(/\.([a-z][\w-]*)/g)].map((c) => c[1])));
  assert.deepEqual([...ours].filter((n) => theirs.has(n)), [], `${file}: class names used by both`);
}

// one menu: four pages of the site, and a button for a project of the visitor's own
assert.deepEqual(NAV_ITEMS.map((i) => i.href), ["/office", "/guide", "/agents", "/lab", "/work"]);
assert.ok(HEADER_CTA.href.startsWith("/start"), "the header's button starts a project");
assert.ok(siteHeaderHTML().includes('class="pz pz-shelf"'), "the home page has the shelf too");
for (const k of ["office", "guide", "encyclopedia", "bundle"]) assert.ok(existsSync(`public/products/shelf-${k}.webp`), `the shelf's picture of ${k} is there`);
assert.ok(existsSync("src/app/(site)/work/page.tsx"), "«شغلنا» has its page");
for (const i of NAV_ITEMS) assert.ok(siteFooterHTML(2026).includes(`href="${i.href}"`), `the footer has ${i.href}`);

const office = readFileSync("src/app/office/office.html", "utf8");
const before = '<section class="prices';
assert.ok(office.includes(before), "the office page still has the section the guide's card goes before");
// the office page is the office only: the ten projects and the hand-install guide live in their own topic
for (const gone of ["شنطة", "Agent Driven", 'id="crew"', 'id="how"', 'id="kit"']) assert.ok(!office.includes(gone), `the office page no longer has: ${gone}`);
assert.ok(office.includes("/lab/ai-company-from-10-github-projects"), "the office page keeps a door to the ten projects' topic");
assert.ok(office.includes("برنامج <em>لوحده.</em>"), "the office page says the office is a program of its own");
// the office is on sale: one price with a button to its shop page, and no page still says that orders are paused
const SHOP = "https://dr-jimmy.nzmly.com/l/rFndGzgRQA";
assert.equal(product("office").state, "available");
assert.equal(BUY_OFFICE_HREF, "/office#prices");
const offer = office.slice(office.indexOf(before), office.indexOf('<section class="pay'));
assert.ok(offer.includes(`href="${SHOP}"`) && offer.includes("5,999") && offer.includes("11,999"), "the price and the shop's button are together");
assert.equal(count(office, SHOP), 1, "one button leads to the shop, beside the price and what the office needs");
// links already out there: /office#pay and #book (the site's own, until 2026-12-27), and the films' #book
for (const id of ["prices", "pay", "book"]) assert.ok(new RegExp(`\\bid="${id}"`).test(office), `the office page still has #${id}`);
assert.ok(readFileSync("src/app/lab/night-shift-github-projects/page.html", "utf8").includes('id="book"'), "the film's page still has its #book");
const manual = readFileSync("src/app/office/manual/manual.html", "utf8");
const pages = manual.split('<article id="ar-').length - 1;
assert.ok(office.includes(`${pages} صفحة`), `the office page says how many pages its manual has (${pages})`);
for (const { file } of docs) {
  const html = readFileSync(file, "utf8");
  for (const old of ["متوقف", "احجز", "67 صفحة", "٦٧", "وناقصها المدير"]) assert.ok(!html.includes(old), `${file}: still says ${old}`);
  for (const [, id] of html.matchAll(/href="\/office\/manual#([\w-]+)"/g)) assert.ok(manual.includes(`id="ar-${id}"`), `${file}: the manual has a page called ${id}`);
}
assert.ok(!/\d{10,}/.test(office), "no phone number is written on the office page");
const dressed = dressDocument(office, { path: "/office", on: "office", card: { key: "guide", place: "office", before } });
assert.ok(dressed.indexOf('class="pz pz-card"') > 0 && dressed.indexOf('class="pz pz-card"') < dressed.indexOf(before), "the card sits before that section");
assert.ok(dressed.includes("/guide?from=office"), "the card links to the guide and says where it came from");
// the shelf: the page's own product leads to its price, the others to their pages; and each sales page shows the other products in a strip
const SALES: { file: string; path: string; on: NavKey; own: string; others: string[]; at: string; skip: "office" | "guide" | "encyclopedia" }[] = [
  { file: "src/app/office/office.html", path: "/office", on: "office", own: "/office#prices", others: ["/guide", "/agents"], at: '<section class="pay', skip: "office" },
  { file: "src/app/guide/guide.html", path: "/guide", on: "guide", own: "/guide#pay", others: ["/office", "/agents"], at: '<section class="who', skip: "guide" },
  { file: "src/app/agents/agents.html", path: "/agents", on: "encyclopedia", own: "/agents#pay", others: ["/office", "/guide"], at: '<section class="en-dead', skip: "encyclopedia" },
  { file: "src/app/tree/tree.html", path: "/tree", on: "guide", own: "", others: ["/office", "/guide", "/agents"], at: '<section class="guide', skip: "guide" },
];
for (const { file, path, on, own, others, at, skip } of SALES) {
  const html = readFileSync(file, "utf8");
  assert.equal(count(html, at), 1, `${file}: has the section the strip goes before, once`);
  if (own) assert.ok(html.includes(`id="${own.split("#")[1]}"`), `${file}: has its part with the price`);
  const out = dressDocument(html, { path, on, strip: { place: "x", before: at, skip } });
  const strip = out.indexOf('class="pz pz-strip"');
  assert.ok(strip > 0 && strip < out.indexOf(at), `${file}: the strip sits before that section`);
  if (own) assert.ok(out.includes(`<a class="pz-t" href="${own}" aria-current="true">`), `${file}: its own tile leads to the price`);
  for (const o of others) assert.ok(out.includes(`<a class="pz-t" href="${o}?from=shelf">`), `${file}: ${o} is on the shelf`);
  assert.ok(out.includes('href="/agents?from=shelf-both#pay"'), `${file}: the two together are on the shelf`);
  const route = readFileSync(file.replace(/[^/]+$/, "route.ts"), "utf8");
  assert.ok(route.includes(`before: '${at}'`), `${file}: its route puts the strip there`);
}

// every class the shelf, the card and the strip use starts with `pz`, so a document's own styles never reach them (`three` did, in the office)
const bits = dressDocument("<body></body><!--x-->", { path: "/", on: "lab", card: { key: "guide", place: "x", before: "<!--x-->" }, strip: { place: "x", before: "<!--x-->", skip: "office" } });
const pieces = [/<nav class="pz pz-shelf"[\s\S]*?<\/nav>/, /<aside class="pz pz-card"[\s\S]*?<\/aside>/, /<aside class="pz pz-strip"[\s\S]*?<\/aside>/].map((r) => r.exec(bits)?.[0] ?? "");
for (const piece of pieces) {
  assert.ok(piece.length > 200, "the piece is read");
  for (const [, list] of piece.matchAll(/class="([^"]+)"/g)) {
    const names = list.split(/\s+/);
    assert.ok(names.some((n) => n.startsWith("pz")) && !names.includes("three"), `a class of ours: ${list}`);
  }
}

// the manual is a document of its own: its route adds the shelf over it
const manualRoute = readFileSync("src/app/office/manual/route.ts", "utf8");
assert.ok(manualRoute.includes('productShelfHTML("/office/manual")') && count(manual, "<body>") === 1 && count(manual, "<!--head-->") === 1, "the manual has the shelf");

console.log("dress-document: ok");

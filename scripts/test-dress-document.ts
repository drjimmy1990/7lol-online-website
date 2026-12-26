// The site's logo, line and card must still find their place in the studio's documents after a new export.
// Run: npx tsx scripts/test-dress-document.ts
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { OWN_BRAND, dressDocument } from "../src/components/products/dress-document";

const docs = [
  "src/app/office/office.html",
  "src/app/guide/guide.html",
  "src/app/tree/tree.html",
  "src/app/lab/night-shift-github-projects/page.html",
  "src/app/lab/shoebox-company-github-projects/page.html",
];
for (const file of docs) {
  const html = readFileSync(file, "utf8");
  assert.ok(html.includes(OWN_BRAND), `${file}: the brand link is written as expected`);
  assert.ok(html.includes("</head>") && /<body[^>]*>/.test(html), `${file}: has a head and a body`);
  const out = dressDocument(html, { path: "/x" });
  assert.ok(out.includes('class="pz-mark"') && !out.includes(OWN_BRAND), `${file}: the site's logo is in`);
  assert.equal(out.split('class="pz pz-promo"').length, 2, `${file}: the line is in, once`);
}

const office = readFileSync("src/app/office/office.html", "utf8");
const before = '<section class="crew" id="crew">';
assert.ok(office.includes(before), "the office page still has the section the guide's card goes before");
const dressed = dressDocument(office, { path: "/office", headerOverHero: true, card: { key: "guide", place: "office", before } });
assert.ok(dressed.indexOf('class="pz pz-card"') > 0 && dressed.indexOf('class="pz pz-card"') < dressed.indexOf(before), "the card sits before that section");
assert.ok(dressed.includes("/guide?from=office"), "the card links to the guide and says where it came from");
assert.ok(dressDocument(readFileSync("src/app/guide/guide.html", "utf8"), { path: "/guide" }).includes("/office?from=line"), "on the guide's page the line shows the office");

console.log("dress-document: ok");

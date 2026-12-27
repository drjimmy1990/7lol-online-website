// The cut that makes room for the product card in the middle of a topic. Run: npx tsx scripts/test-split-body.ts
import assert from "node:assert/strict";
import { earlyCard } from "../src/data/products";
import { splitBefore, splitBody } from "../src/lib/cms/split-body";

const para = "كلام ".repeat(120);
const body = ["مقدمة " + para, "## الأول", para, "## التاني", para, "## التالت", para, "## الرابع", para].join("\n\n");

// a long topic is cut just before a heading, and nothing is lost
const [a, b] = splitBody(body);
assert.ok(b.startsWith("## "), "the second half starts at a heading");
assert.equal((a + "\n\n" + b).replace(/\s+/g, " "), body.replace(/\s+/g, " "), "both halves together are the topic");
assert.ok(a.length > body.length * 0.2 && a.length < body.length * 0.75, "the cut is near the middle");

// a short topic is left whole
assert.deepEqual(splitBody("## واحد\n\nقصير\n\n## اتنين\n\nقصير"), ["## واحد\n\nقصير\n\n## اتنين\n\nقصير", ""]);

// fewer than three headings: left whole
const two = ["مقدمة " + para, "## الأول", para, para, "## التاني", para].join("\n\n");
assert.equal(splitBody(two)[1], "");

// a heading inside a code block is never the cut
const code = ["مقدمة " + para, "## الأول", para, "```md", "## مش عنوان", para, "```", "## التاني", para, "## التالت", para, "## الرابع", para].join("\n\n");
const [, c2] = splitBody(code);
assert.ok(!c2.startsWith("## مش عنوان"), "the cut is outside the code block");
assert.equal((splitBody(code)[0].match(/```/g) ?? []).length % 2, 0, "the first half closes every code block it opens");

// a card near the top: the cut is just before the named heading, and nothing is lost
const [t, n] = splitBefore(body, "التاني");
assert.ok(n.startsWith("## التاني\n") && t.includes("## الأول") && !t.includes("## التاني"), "cut before the named heading");
assert.equal((t + "\n\n" + n).replace(/\s+/g, " "), body.replace(/\s+/g, " "), "both parts together are the topic");
// the heading is not there, or only inside a code block: the whole text stays under the card
assert.deepEqual(splitBefore(body, "مش موجود"), ["", body]);
assert.deepEqual(splitBefore(code, "مش عنوان"), ["", code]);

// only the page of «فريق» has it, and the names every object has are not topics
assert.equal(earlyCard("ai-agent-team-github-projects")?.key, "office");
assert.equal(earlyCard("ai-company-from-10-github-projects"), null);
assert.equal(earlyCard("constructor"), null);

console.log("split-body: ok");

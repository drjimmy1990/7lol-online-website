// What /api/thumb agrees to read. Run: npx tsx scripts/test-thumb-source.ts
import assert from "node:assert/strict";
import { thumbSource, thumbUrl } from "../src/lib/thumb";

assert.deepEqual(thumbSource("/og/night.jpg"), { kind: "og", file: "night.jpg" });
assert.deepEqual(thumbSource("/api/uploads/2026/12/cover-c416b3ea.webp"), { kind: "upload", segments: ["2026", "12", "cover-c416b3ea.webp"] });

// nothing outside those two folders, and no way up out of them
for (const bad of [
  "", "/", "/og/", "/og/../.env", "/og/a/b.jpg", "/og/night.jpg?x=1", "/og/night.svg", "/og/%2e%2e/secret.jpg",
  "/api/uploads/../../.env", "/api/uploads/2026/../../../etc/passwd", "/api/uploads/.hidden.png", "/api/uploads/a/./b.png",
  "/api/uploads/2026/12/", "/office/img/office-day.webp", "https://example.com/a.jpg", "//example.com/og/a.jpg", "/og/night.jpg\n",
]) assert.equal(thumbSource(bad), null, `refused: ${JSON.stringify(bad)}`);

assert.equal(thumbUrl("/og/night.jpg", 640), "/api/thumb?src=%2Fog%2Fnight.jpg&w=640");
assert.equal(thumbUrl("https://example.com/a.jpg", 640), "https://example.com/a.jpg", "a picture that is not ours keeps its address");

console.log("thumb-source: ok");

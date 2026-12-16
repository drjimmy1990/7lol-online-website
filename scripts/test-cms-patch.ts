// npx tsx scripts/test-cms-patch.ts
// A PATCH changes only the fields it was sent. Zod's .partial() keeps every .default(), so the admin's
// Publish button, which sends { status }, used to reset the category, read time and key takeaways.
import assert from "node:assert/strict";
import { postInputSchema, postPatchSchema, solutionPatchSchema } from "../src/lib/cms/validators";

// the Publish / Unpublish button
assert.deepEqual(postPatchSchema.parse({ status: "published" }), { status: "published" });
assert.deepEqual(postPatchSchema.parse({ status: "draft" }), { status: "draft" });
assert.deepEqual(postPatchSchema.parse({}), {});
assert.deepEqual(solutionPatchSchema.parse({ sortOrder: 3 }), { sortOrder: 3 });

// what is sent still goes through, and is still checked
assert.deepEqual(postPatchSchema.parse({ keyTakeawaysAr: [], videoUrl: null }), { keyTakeawaysAr: [], videoUrl: null });
assert.deepEqual(postPatchSchema.parse({ readTimeAr: " 7 دقائق قراءة " }), { readTimeAr: "7 دقائق قراءة" });
assert.equal(postPatchSchema.safeParse({ category: "nope" }).success, false);
assert.equal(postPatchSchema.safeParse({ coverImageUrl: "javascript:alert(1)" }).success, false);
assert.equal(postPatchSchema.safeParse({ slug: "Bad Slug" }).success, false);

// a new post still gets its defaults
const created = postInputSchema.parse({
  slug: "a-new-post",
  titleAr: "عنوان جديد",
  titleEn: "A new title",
  descriptionAr: "وصف كفاية للاختبار",
  descriptionEn: "Long enough for the test",
  bodyAr: "نص المقال هنا",
  bodyEn: "The body goes here",
});
assert.equal(created.category, "ai-bots");
assert.equal(created.readTimeAr, "5 دقائق قراءة");
assert.deepEqual(created.keyTakeawaysAr, []);
assert.equal(created.status, "published");

console.log("cms patch: all checks passed");

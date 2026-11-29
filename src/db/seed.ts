import { getDb, isPostgresConfigured } from "./index";
import { posts, solutions } from "./schema";
import { buildSeedPosts, buildSeedSolutions } from "../lib/cms/seed-data";

async function main() {
  const refresh = process.argv.includes("--refresh");

  if (!isPostgresConfigured()) {
    console.error("DATABASE_URL is not set. Add DATABASE_URL to .env before running db:seed.");
    process.exit(1);
  }
  const db = getDb();
  if (!db) process.exit(1);

  const seedPosts = buildSeedPosts();
  for (const p of seedPosts) {
    const values = {
      slug: p.slug,
      category: p.category,
      track: p.track,
      titleAr: p.titleAr,
      titleEn: p.titleEn,
      descriptionAr: p.descriptionAr,
      descriptionEn: p.descriptionEn,
      bodyAr: p.bodyAr,
      bodyEn: p.bodyEn,
      coverImageUrl: p.coverImageUrl,
      videoUrl: p.videoUrl,
      diagramKind: p.diagramKind,
      readTimeAr: p.readTimeAr,
      readTimeEn: p.readTimeEn,
      authorAr: p.authorAr,
      authorEn: p.authorEn,
      keyTakeawaysAr: p.keyTakeawaysAr,
      keyTakeawaysEn: p.keyTakeawaysEn,
      status: p.status,
      publishedAt: new Date(p.publishedAt),
    };

    if (refresh) {
      await db
        .insert(posts)
        .values(values)
        .onConflictDoUpdate({
          target: posts.slug,
          set: {
            category: values.category,
            track: values.track,
            titleAr: values.titleAr,
            titleEn: values.titleEn,
            descriptionAr: values.descriptionAr,
            descriptionEn: values.descriptionEn,
            bodyAr: values.bodyAr,
            bodyEn: values.bodyEn,
            coverImageUrl: values.coverImageUrl,
            readTimeAr: values.readTimeAr,
            readTimeEn: values.readTimeEn,
            keyTakeawaysAr: values.keyTakeawaysAr,
            keyTakeawaysEn: values.keyTakeawaysEn,
            updatedAt: new Date(),
          },
        });
    } else {
      await db.insert(posts).values(values).onConflictDoNothing({ target: posts.slug });
    }
  }

  const seedSolutions = buildSeedSolutions();
  for (const s of seedSolutions) {
    const values = {
      slug: s.slug,
      pillar: s.pillar,
      badgeAr: s.badgeAr,
      badgeEn: s.badgeEn,
      titleAr: s.titleAr,
      titleEn: s.titleEn,
      summaryAr: s.summaryAr,
      summaryEn: s.summaryEn,
      architectureAr: s.architectureAr,
      architectureEn: s.architectureEn,
      coverImageUrl: s.coverImageUrl,
      galleryUrls: s.galleryUrls,
      outcomesAr: s.outcomesAr,
      outcomesEn: s.outcomesEn,
      stack: s.stack,
      metrics: s.metrics,
      previewUrl: s.previewUrl,
      previewType: s.previewType,
      status: s.status,
      sortOrder: s.sortOrder,
    };

    if (refresh) {
      await db
        .insert(solutions)
        .values(values)
        .onConflictDoUpdate({
          target: solutions.slug,
          set: {
            pillar: values.pillar,
            badgeAr: values.badgeAr,
            badgeEn: values.badgeEn,
            titleAr: values.titleAr,
            titleEn: values.titleEn,
            summaryAr: values.summaryAr,
            summaryEn: values.summaryEn,
            architectureAr: values.architectureAr,
            architectureEn: values.architectureEn,
            coverImageUrl: values.coverImageUrl,
            outcomesAr: values.outcomesAr,
            outcomesEn: values.outcomesEn,
            stack: values.stack,
            metrics: values.metrics,
            sortOrder: values.sortOrder,
            updatedAt: new Date(),
          },
        });
    } else {
      await db.insert(solutions).values(values).onConflictDoNothing({ target: solutions.slug });
    }
  }

  console.log(
    `${refresh ? "Refreshed" : "Seeded"} ${seedPosts.length} posts and ${seedSolutions.length} solutions cleanly.`,
  );
  process.exit(0);
}

main().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});

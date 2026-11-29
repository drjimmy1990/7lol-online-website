import { sql } from "drizzle-orm";
import { getDb, isPostgresConfigured } from "./index";
import { posts, solutions } from "./schema";
import { buildSeedPosts, buildSeedSolutions } from "../lib/cms/seed-data";

let bootstrapPromise: Promise<void> | null = null;

/**
 * Ensures PostgreSQL schema tables exist and seeds the initial bilingual guides & solutions
 * once on a brand-new database so `docker compose up -d --build` works in one command.
 */
export async function ensureDbBootstrapped(): Promise<void> {
  if (!isPostgresConfigured()) return;
  if (bootstrapPromise) return bootstrapPromise;

  bootstrapPromise = (async () => {
    const db = getDb();
    if (!db) return;

    await db.execute(sql`CREATE EXTENSION IF NOT EXISTS pgcrypto`);

    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS posts (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        slug varchar(140) NOT NULL UNIQUE,
        category varchar(40) NOT NULL DEFAULT 'ai-bots',
        track varchar(32) NOT NULL DEFAULT 'business',
        title_ar text NOT NULL,
        title_en text NOT NULL,
        description_ar text NOT NULL,
        description_en text NOT NULL,
        body_ar text NOT NULL,
        body_en text NOT NULL,
        cover_image_url text,
        video_url text,
        diagram_kind varchar(48) NOT NULL DEFAULT 'whatsapp-flow',
        read_time_ar varchar(48) NOT NULL DEFAULT '5 دقائق قراءة',
        read_time_en varchar(48) NOT NULL DEFAULT '5 min read',
        author_ar varchar(100) NOT NULL DEFAULT 'فريق هندسة حلول أونلاين',
        author_en varchar(100) NOT NULL DEFAULT '7lol.online Engineering',
        key_takeaways_ar jsonb NOT NULL DEFAULT '[]'::jsonb,
        key_takeaways_en jsonb NOT NULL DEFAULT '[]'::jsonb,
        status varchar(24) NOT NULL DEFAULT 'published',
        published_at timestamptz NOT NULL DEFAULT now(),
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now()
      )
    `);
    await db.execute(sql`CREATE INDEX IF NOT EXISTS posts_status_published_idx ON posts (status, published_at)`);
    await db.execute(sql`CREATE INDEX IF NOT EXISTS posts_category_idx ON posts (category)`);

    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS solutions (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        slug varchar(140) NOT NULL UNIQUE,
        pillar varchar(32) NOT NULL DEFAULT 'systems',
        badge_ar varchar(100) NOT NULL,
        badge_en varchar(100) NOT NULL,
        title_ar text NOT NULL,
        title_en text NOT NULL,
        summary_ar text NOT NULL,
        summary_en text NOT NULL,
        architecture_ar text NOT NULL,
        architecture_en text NOT NULL,
        cover_image_url text,
        gallery_urls jsonb NOT NULL DEFAULT '[]'::jsonb,
        outcomes_ar jsonb NOT NULL DEFAULT '[]'::jsonb,
        outcomes_en jsonb NOT NULL DEFAULT '[]'::jsonb,
        stack jsonb NOT NULL DEFAULT '[]'::jsonb,
        metrics jsonb NOT NULL DEFAULT '[]'::jsonb,
        preview_url text,
        preview_type varchar(24) NOT NULL DEFAULT 'web',
        status varchar(24) NOT NULL DEFAULT 'published',
        sort_order integer NOT NULL DEFAULT 0,
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now()
      )
    `);
    await db.execute(sql`CREATE INDEX IF NOT EXISTS solutions_pillar_idx ON solutions (pillar)`);
    await db.execute(sql`CREATE INDEX IF NOT EXISTS solutions_status_order_idx ON solutions (status, sort_order)`);

    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS media_assets (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        filename varchar(255) NOT NULL,
        original_name varchar(255) NOT NULL,
        url text NOT NULL,
        mime_type varchar(80) NOT NULL,
        bytes integer NOT NULL,
        width integer,
        height integer,
        alt_ar text NOT NULL DEFAULT '',
        alt_en text NOT NULL DEFAULT '',
        created_at timestamptz NOT NULL DEFAULT now()
      )
    `);
    await db.execute(sql`CREATE INDEX IF NOT EXISTS media_created_idx ON media_assets (created_at)`);

    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS leads (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        track varchar(80) NOT NULL,
        sector varchar(80) NOT NULL,
        features jsonb NOT NULL DEFAULT '[]'::jsonb,
        timeline varchar(80) NOT NULL,
        name varchar(160) NOT NULL,
        contact varchar(200) NOT NULL,
        notes text NOT NULL DEFAULT '',
        locale varchar(8) NOT NULL DEFAULT 'ar',
        status varchar(24) NOT NULL DEFAULT 'new',
        created_at timestamptz NOT NULL DEFAULT now()
      )
    `);
    await db.execute(sql`CREATE INDEX IF NOT EXISTS leads_status_created_idx ON leads (status, created_at)`);

    // Auto-seed initial bilingual guides & solutions ONLY when tables are empty
    const existingPost = await db.select({ id: posts.id }).from(posts).limit(1);
    if (existingPost.length === 0) {
      for (const p of buildSeedPosts()) {
        await db
          .insert(posts)
          .values({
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
          })
          .onConflictDoNothing({ target: posts.slug });
      }
    }

    const existingSol = await db.select({ id: solutions.id }).from(solutions).limit(1);
    if (existingSol.length === 0) {
      for (const s of buildSeedSolutions()) {
        await db
          .insert(solutions)
          .values({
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
          })
          .onConflictDoNothing({ target: solutions.slug });
      }
    }
  })().catch((err) => {
    bootstrapPromise = null;
    throw err;
  });

  return bootstrapPromise;
}

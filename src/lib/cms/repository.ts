import crypto from "crypto";
import fs from "fs/promises";
import path from "path";
import { asc, desc, eq, sql } from "drizzle-orm";
import { getDb, isPostgresConfigured } from "@/db";
import { ensureDbBootstrapped } from "@/db/bootstrap";
import { leads, mediaAssets, posts, solutions } from "@/db/schema";
import { buildSeedPosts, buildSeedSolutions } from "./seed-data";
import type {
  CmsLead,
  CmsMediaAsset,
  CmsPost,
  CmsSolution,
  LeadStatus,
  PostCategory,
  PostTrack,
  PublishStatus,
} from "./types";

interface LocalStoreData {
  posts: CmsPost[];
  solutions: CmsSolution[];
  media: CmsMediaAsset[];
  leads: CmsLead[];
}

const LOCAL_STORE_PATH = path.join(process.cwd(), "data", "cms-store.json");

async function readLocalStore(): Promise<LocalStoreData> {
  try {
    const raw = await fs.readFile(LOCAL_STORE_PATH, "utf8");
    const parsed = JSON.parse(raw) as Partial<LocalStoreData>;
    return {
      posts: Array.isArray(parsed.posts) ? parsed.posts : buildSeedPosts(),
      solutions: Array.isArray(parsed.solutions) ? parsed.solutions : buildSeedSolutions(),
      media: Array.isArray(parsed.media) ? parsed.media : [],
      leads: Array.isArray(parsed.leads) ? parsed.leads : [],
    };
  } catch {
    return {
      posts: buildSeedPosts(),
      solutions: buildSeedSolutions(),
      media: [],
      leads: [],
    };
  }
}

async function writeLocalStore(data: LocalStoreData): Promise<void> {
  await fs.mkdir(path.dirname(LOCAL_STORE_PATH), { recursive: true });
  await fs.writeFile(LOCAL_STORE_PATH, JSON.stringify(data, null, 2), "utf8");
}

function mapPgPost(row: typeof posts.$inferSelect): CmsPost {
  return {
    id: row.id,
    slug: row.slug,
    category: row.category as PostCategory,
    track: row.track as PostTrack,
    titleAr: row.titleAr,
    titleEn: row.titleEn,
    descriptionAr: row.descriptionAr,
    descriptionEn: row.descriptionEn,
    bodyAr: row.bodyAr,
    bodyEn: row.bodyEn,
    coverImageUrl: row.coverImageUrl,
    videoUrl: row.videoUrl,
    diagramKind: row.diagramKind as CmsPost["diagramKind"],
    readTimeAr: row.readTimeAr,
    readTimeEn: row.readTimeEn,
    authorAr: row.authorAr,
    authorEn: row.authorEn,
    keyTakeawaysAr: row.keyTakeawaysAr ?? [],
    keyTakeawaysEn: row.keyTakeawaysEn ?? [],
    status: row.status as PublishStatus,
    publishedAt: row.publishedAt.toISOString(),
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function mapPgSolution(row: typeof solutions.$inferSelect): CmsSolution {
  return {
    id: row.id,
    slug: row.slug,
    pillar: row.pillar as CmsSolution["pillar"],
    badgeAr: row.badgeAr,
    badgeEn: row.badgeEn,
    titleAr: row.titleAr,
    titleEn: row.titleEn,
    summaryAr: row.summaryAr,
    summaryEn: row.summaryEn,
    architectureAr: row.architectureAr,
    architectureEn: row.architectureEn,
    coverImageUrl: row.coverImageUrl,
    galleryUrls: row.galleryUrls ?? [],
    outcomesAr: row.outcomesAr ?? [],
    outcomesEn: row.outcomesEn ?? [],
    stack: row.stack ?? [],
    metrics: row.metrics ?? [],
    previewUrl: row.previewUrl,
    previewType: row.previewType as CmsSolution["previewType"],
    status: row.status as PublishStatus,
    sortOrder: row.sortOrder,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function mapPgMedia(row: typeof mediaAssets.$inferSelect): CmsMediaAsset {
  return {
    id: row.id,
    filename: row.filename,
    originalName: row.originalName,
    url: row.url,
    mimeType: row.mimeType,
    bytes: row.bytes,
    width: row.width,
    height: row.height,
    altAr: row.altAr,
    altEn: row.altEn,
    createdAt: row.createdAt.toISOString(),
  };
}

function mapPgLead(row: typeof leads.$inferSelect): CmsLead {
  return {
    id: row.id,
    track: row.track,
    sector: row.sector,
    features: row.features ?? [],
    timeline: row.timeline,
    name: row.name,
    contact: row.contact,
    notes: row.notes,
    locale: (row.locale === "en" ? "en" : "ar"),
    status: row.status as LeadStatus,
    createdAt: row.createdAt.toISOString(),
  };
}

export function getActiveStorageDriver(): "postgresql" | "local-json" {
  return isPostgresConfigured() ? "postgresql" : "local-json";
}

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function isUuid(value: string): boolean {
  return UUID_REGEX.test(value);
}

async function getReadyDb() {
  const db = getDb();
  if (!db) return null;
  await ensureDbBootstrapped();
  return db;
}

/* ─────────────────────────────── POSTS ─────────────────────────────── */

export async function listPosts(options?: { includeDrafts?: boolean }): Promise<CmsPost[]> {
  const includeDrafts = options?.includeDrafts ?? false;
  try {
    const db = await getReadyDb();
    if (db) {
      const rows = includeDrafts
        ? await db.select().from(posts).orderBy(desc(posts.publishedAt))
        : await db
            .select()
            .from(posts)
            .where(eq(posts.status, "published"))
            .orderBy(desc(posts.publishedAt));
      return rows.map(mapPgPost);
    }
  } catch (err) {
    console.warn("[CMS] PostgreSQL query failed, falling back to local store:", err);
  }
  const store = await readLocalStore();
  const filtered = includeDrafts
    ? store.posts
    : store.posts.filter((p) => p.status === "published");
  return [...filtered].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
}

export async function getPostBySlug(slug: string, includeDrafts = false): Promise<CmsPost | null> {
  try {
    const db = await getReadyDb();
    if (db) {
      const rows = await db.select().from(posts).where(eq(posts.slug, slug)).limit(1);
      const row = rows[0];
      if (!row) return null;
      if (!includeDrafts && row.status !== "published") return null;
      return mapPgPost(row);
    }
  } catch (err) {
    console.warn("[CMS] PostgreSQL getPostBySlug fallback:", err);
  }
  const store = await readLocalStore();
  const found = store.posts.find((p) => p.slug === slug);
  if (!found) return null;
  if (!includeDrafts && found.status !== "published") return null;
  return found;
}

export async function createPost(
  input: Omit<CmsPost, "id" | "createdAt" | "updatedAt" | "publishedAt"> & {
    publishedAt?: string;
  },
): Promise<CmsPost> {
  const now = new Date();
  const publishedDate = input.publishedAt ? new Date(input.publishedAt) : now;
  const db = await getReadyDb();
  if (db) {
    const [inserted] = await db
      .insert(posts)
      .values({
        slug: input.slug,
        category: input.category,
        track: input.track,
        titleAr: input.titleAr,
        titleEn: input.titleEn,
        descriptionAr: input.descriptionAr,
        descriptionEn: input.descriptionEn,
        bodyAr: input.bodyAr,
        bodyEn: input.bodyEn,
        coverImageUrl: input.coverImageUrl ?? null,
        videoUrl: input.videoUrl ?? null,
        diagramKind: input.diagramKind,
        readTimeAr: input.readTimeAr,
        readTimeEn: input.readTimeEn,
        authorAr: input.authorAr,
        authorEn: input.authorEn,
        keyTakeawaysAr: input.keyTakeawaysAr,
        keyTakeawaysEn: input.keyTakeawaysEn,
        status: input.status,
        publishedAt: publishedDate,
      })
      .returning();
    return mapPgPost(inserted);
  }

  const store = await readLocalStore();
  if (store.posts.some((p) => p.slug === input.slug)) {
    throw new Error(`A post with slug "${input.slug}" already exists.`);
  }
  const created: CmsPost = {
    ...input,
    id: crypto.randomUUID(),
    coverImageUrl: input.coverImageUrl ?? null,
    videoUrl: input.videoUrl ?? null,
    publishedAt: publishedDate.toISOString(),
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
  };
  store.posts.unshift(created);
  await writeLocalStore(store);
  return created;
}

export async function getPostByIdOrSlug(
  idOrSlug: string,
  includeDrafts = true,
): Promise<CmsPost | null> {
  const db = await getReadyDb();
  if (db) {
    try {
      const cond = isUuid(idOrSlug) ? eq(posts.id, idOrSlug) : eq(posts.slug, idOrSlug);
      const rows = await db.select().from(posts).where(cond).limit(1);
      const row = rows[0];
      if (!row) return null;
      if (!includeDrafts && row.status !== "published") return null;
      return mapPgPost(row);
    } catch (err) {
      console.warn("[CMS] PostgreSQL getPostByIdOrSlug fallback:", err);
    }
  }
  const store = await readLocalStore();
  const found = store.posts.find((p) => p.id === idOrSlug || p.slug === idOrSlug);
  if (!found) return null;
  if (!includeDrafts && found.status !== "published") return null;
  return found;
}

export async function updatePost(
  idOrSlug: string,
  patch: Partial<Omit<CmsPost, "id" | "createdAt" | "updatedAt">>,
): Promise<CmsPost | null> {
  const now = new Date();
  const db = await getReadyDb();
  if (db) {
    const cond = isUuid(idOrSlug) ? eq(posts.id, idOrSlug) : eq(posts.slug, idOrSlug);
    const [updated] = await db
      .update(posts)
      .set({
        ...(patch.slug !== undefined ? { slug: patch.slug } : {}),
        ...(patch.category !== undefined ? { category: patch.category } : {}),
        ...(patch.track !== undefined ? { track: patch.track } : {}),
        ...(patch.titleAr !== undefined ? { titleAr: patch.titleAr } : {}),
        ...(patch.titleEn !== undefined ? { titleEn: patch.titleEn } : {}),
        ...(patch.descriptionAr !== undefined ? { descriptionAr: patch.descriptionAr } : {}),
        ...(patch.descriptionEn !== undefined ? { descriptionEn: patch.descriptionEn } : {}),
        ...(patch.bodyAr !== undefined ? { bodyAr: patch.bodyAr } : {}),
        ...(patch.bodyEn !== undefined ? { bodyEn: patch.bodyEn } : {}),
        ...(patch.coverImageUrl !== undefined ? { coverImageUrl: patch.coverImageUrl } : {}),
        ...(patch.videoUrl !== undefined ? { videoUrl: patch.videoUrl } : {}),
        ...(patch.diagramKind !== undefined ? { diagramKind: patch.diagramKind } : {}),
        ...(patch.readTimeAr !== undefined ? { readTimeAr: patch.readTimeAr } : {}),
        ...(patch.readTimeEn !== undefined ? { readTimeEn: patch.readTimeEn } : {}),
        ...(patch.authorAr !== undefined ? { authorAr: patch.authorAr } : {}),
        ...(patch.authorEn !== undefined ? { authorEn: patch.authorEn } : {}),
        ...(patch.keyTakeawaysAr !== undefined ? { keyTakeawaysAr: patch.keyTakeawaysAr } : {}),
        ...(patch.keyTakeawaysEn !== undefined ? { keyTakeawaysEn: patch.keyTakeawaysEn } : {}),
        ...(patch.status !== undefined ? { status: patch.status } : {}),
        ...(patch.publishedAt !== undefined ? { publishedAt: new Date(patch.publishedAt) } : {}),
        updatedAt: now,
      })
      .where(cond)
      .returning();
    return updated ? mapPgPost(updated) : null;
  }

  const store = await readLocalStore();
  const idx = store.posts.findIndex((p) => p.id === idOrSlug || p.slug === idOrSlug);
  if (idx === -1) return null;
  const next: CmsPost = {
    ...store.posts[idx],
    ...patch,
    updatedAt: now.toISOString(),
  };
  store.posts[idx] = next;
  await writeLocalStore(store);
  return next;
}

export async function upsertPostBySlug(
  input: Omit<CmsPost, "id" | "createdAt" | "updatedAt" | "publishedAt"> & {
    publishedAt?: string;
  },
): Promise<{ post: CmsPost; created: boolean }> {
  const existing = await getPostByIdOrSlug(input.slug, true);
  if (existing) {
    const updated = await updatePost(existing.id, input);
    if (!updated) throw new Error("Failed to update existing post");
    return { post: updated, created: false };
  }
  const created = await createPost(input);
  return { post: created, created: true };
}

export async function deletePost(idOrSlug: string): Promise<CmsPost | null> {
  const db = await getReadyDb();
  if (db) {
    const cond = isUuid(idOrSlug) ? eq(posts.id, idOrSlug) : eq(posts.slug, idOrSlug);
    const [deleted] = await db.delete(posts).where(cond).returning();
    return deleted ? mapPgPost(deleted) : null;
  }
  const store = await readLocalStore();
  const target = store.posts.find((p) => p.id === idOrSlug || p.slug === idOrSlug) ?? null;
  if (!target) return null;
  store.posts = store.posts.filter((p) => p.id !== target.id);
  await writeLocalStore(store);
  return target;
}

/* ──────────────────────────── SOLUTIONS ────────────────────────────── */

export async function listSolutions(options?: { includeDrafts?: boolean }): Promise<CmsSolution[]> {
  const includeDrafts = options?.includeDrafts ?? false;
  const db = await getReadyDb();
  if (db) {
    try {
      const rows = includeDrafts
        ? await db.select().from(solutions).orderBy(asc(solutions.sortOrder), desc(solutions.createdAt))
        : await db
            .select()
            .from(solutions)
            .where(eq(solutions.status, "published"))
            .orderBy(asc(solutions.sortOrder), desc(solutions.createdAt));
      return rows.map(mapPgSolution);
    } catch (err) {
      console.warn("[CMS] PostgreSQL listSolutions fallback:", err);
    }
  }
  const store = await readLocalStore();
  const filtered = includeDrafts
    ? store.solutions
    : store.solutions.filter((s) => s.status === "published");
  return [...filtered].sort((a, b) => a.sortOrder - b.sortOrder);
}

export async function getSolutionBySlug(
  slug: string,
  includeDrafts = false,
): Promise<CmsSolution | null> {
  const db = await getReadyDb();
  if (db) {
    try {
      const rows = await db
        .select()
        .from(solutions)
        .where(eq(solutions.slug, slug))
        .limit(1);
      const row = rows[0];
      if (!row) return null;
      if (!includeDrafts && row.status !== "published") return null;
      return mapPgSolution(row);
    } catch (err) {
      console.warn("[CMS] PostgreSQL getSolutionBySlug fallback:", err);
    }
  }
  const store = await readLocalStore();
  const found = store.solutions.find((s) => s.slug === slug);
  if (!found) return null;
  if (!includeDrafts && found.status !== "published") return null;
  return found;
}

export async function createSolution(
  input: Omit<CmsSolution, "id" | "createdAt" | "updatedAt">,
): Promise<CmsSolution> {
  const now = new Date();
  const db = await getReadyDb();
  if (db) {
    const [inserted] = await db
      .insert(solutions)
      .values({
        slug: input.slug,
        pillar: input.pillar,
        badgeAr: input.badgeAr,
        badgeEn: input.badgeEn,
        titleAr: input.titleAr,
        titleEn: input.titleEn,
        summaryAr: input.summaryAr,
        summaryEn: input.summaryEn,
        architectureAr: input.architectureAr,
        architectureEn: input.architectureEn,
        coverImageUrl: input.coverImageUrl ?? null,
        galleryUrls: input.galleryUrls,
        outcomesAr: input.outcomesAr,
        outcomesEn: input.outcomesEn,
        stack: input.stack,
        metrics: input.metrics,
        previewUrl: input.previewUrl ?? null,
        previewType: input.previewType,
        status: input.status,
        sortOrder: input.sortOrder,
      })
      .returning();
    return mapPgSolution(inserted);
  }
  const store = await readLocalStore();
  if (store.solutions.some((s) => s.slug === input.slug)) {
    throw new Error(`A solution with slug "${input.slug}" already exists.`);
  }
  const created: CmsSolution = {
    ...input,
    id: crypto.randomUUID(),
    coverImageUrl: input.coverImageUrl ?? null,
    previewUrl: input.previewUrl ?? null,
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
  };
  store.solutions.push(created);
  await writeLocalStore(store);
  return created;
}

export async function getSolutionByIdOrSlug(
  idOrSlug: string,
  includeDrafts = true,
): Promise<CmsSolution | null> {
  const db = await getReadyDb();
  if (db) {
    try {
      const cond = isUuid(idOrSlug) ? eq(solutions.id, idOrSlug) : eq(solutions.slug, idOrSlug);
      const rows = await db.select().from(solutions).where(cond).limit(1);
      const row = rows[0];
      if (!row) return null;
      if (!includeDrafts && row.status !== "published") return null;
      return mapPgSolution(row);
    } catch (err) {
      console.warn("[CMS] PostgreSQL getSolutionByIdOrSlug fallback:", err);
    }
  }
  const store = await readLocalStore();
  const found = store.solutions.find((s) => s.id === idOrSlug || s.slug === idOrSlug);
  if (!found) return null;
  if (!includeDrafts && found.status !== "published") return null;
  return found;
}

export async function updateSolution(
  idOrSlug: string,
  patch: Partial<Omit<CmsSolution, "id" | "createdAt" | "updatedAt">>,
): Promise<CmsSolution | null> {
  const now = new Date();
  const db = await getReadyDb();
  if (db) {
    const cond = isUuid(idOrSlug) ? eq(solutions.id, idOrSlug) : eq(solutions.slug, idOrSlug);
    const [updated] = await db
      .update(solutions)
      .set({ ...patch, updatedAt: now })
      .where(cond)
      .returning();
    return updated ? mapPgSolution(updated) : null;
  }
  const store = await readLocalStore();
  const idx = store.solutions.findIndex((s) => s.id === idOrSlug || s.slug === idOrSlug);
  if (idx === -1) return null;
  const next: CmsSolution = { ...store.solutions[idx], ...patch, updatedAt: now.toISOString() };
  store.solutions[idx] = next;
  await writeLocalStore(store);
  return next;
}

export async function upsertSolutionBySlug(
  input: Omit<CmsSolution, "id" | "createdAt" | "updatedAt">,
): Promise<{ solution: CmsSolution; created: boolean }> {
  const existing = await getSolutionByIdOrSlug(input.slug, true);
  if (existing) {
    const updated = await updateSolution(existing.id, input);
    if (!updated) throw new Error("Failed to update existing solution");
    return { solution: updated, created: false };
  }
  const created = await createSolution(input);
  return { solution: created, created: true };
}

export async function deleteSolution(idOrSlug: string): Promise<CmsSolution | null> {
  const db = await getReadyDb();
  if (db) {
    const cond = isUuid(idOrSlug) ? eq(solutions.id, idOrSlug) : eq(solutions.slug, idOrSlug);
    const [deleted] = await db.delete(solutions).where(cond).returning();
    return deleted ? mapPgSolution(deleted) : null;
  }
  const store = await readLocalStore();
  const target = store.solutions.find((s) => s.id === idOrSlug || s.slug === idOrSlug) ?? null;
  if (!target) return null;
  store.solutions = store.solutions.filter((s) => s.id !== target.id);
  await writeLocalStore(store);
  return target;
}

/* ────────────────────────────── MEDIA ──────────────────────────────── */

export async function listMedia(): Promise<CmsMediaAsset[]> {
  const db = await getReadyDb();
  if (db) {
    try {
      const rows = await db.select().from(mediaAssets).orderBy(desc(mediaAssets.createdAt));
      return rows.map(mapPgMedia);
    } catch (err) {
      console.warn("[CMS] PostgreSQL listMedia fallback:", err);
    }
  }
  const store = await readLocalStore();
  return [...store.media].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function recordMediaAsset(
  input: Omit<CmsMediaAsset, "id" | "createdAt">,
): Promise<CmsMediaAsset> {
  const now = new Date();
  const db = await getReadyDb();
  if (db) {
    const [inserted] = await db.insert(mediaAssets).values(input).returning();
    return mapPgMedia(inserted);
  }
  const store = await readLocalStore();
  const created: CmsMediaAsset = {
    ...input,
    id: crypto.randomUUID(),
    createdAt: now.toISOString(),
  };
  store.media.unshift(created);
  await writeLocalStore(store);
  return created;
}

export async function deleteMediaAsset(id: string): Promise<CmsMediaAsset | null> {
  const db = await getReadyDb();
  if (db) {
    const [deleted] = await db
      .delete(mediaAssets)
      .where(eq(mediaAssets.id, id))
      .returning();
    return deleted ? mapPgMedia(deleted) : null;
  }
  const store = await readLocalStore();
  const target = store.media.find((m) => m.id === id) ?? null;
  if (!target) return null;
  store.media = store.media.filter((m) => m.id !== id);
  await writeLocalStore(store);
  return target;
}

/* ────────────────────────────── LEADS ──────────────────────────────── */

export async function listLeads(): Promise<CmsLead[]> {
  const db = await getReadyDb();
  if (db) {
    try {
      const rows = await db.select().from(leads).orderBy(desc(leads.createdAt));
      return rows.map(mapPgLead);
    } catch (err) {
      console.warn("[CMS] PostgreSQL listLeads fallback:", err);
    }
  }
  const store = await readLocalStore();
  return [...store.leads].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function createLead(
  input: Omit<CmsLead, "id" | "status" | "createdAt">,
): Promise<CmsLead> {
  const now = new Date();
  const db = await getReadyDb();
  if (db) {
    const [inserted] = await db
      .insert(leads)
      .values({ ...input, status: "new" })
      .returning();
    return mapPgLead(inserted);
  }
  const store = await readLocalStore();
  const created: CmsLead = {
    ...input,
    id: crypto.randomUUID(),
    status: "new",
    createdAt: now.toISOString(),
  };
  store.leads.unshift(created);
  await writeLocalStore(store);
  return created;
}

/** Adds a paragraph to a lead's notes (the assistant's summary after the call). */
export async function appendLeadNotes(id: string, text: string): Promise<void> {
  const db = await getReadyDb();
  if (db) {
    await db
      .update(leads)
      .set({ notes: sql`CASE WHEN ${leads.notes} = '' THEN ${text} ELSE ${leads.notes} || ${"\n\n"} || ${text} END` })
      .where(eq(leads.id, id));
    return;
  }
  const store = await readLocalStore();
  const lead = store.leads.find((l) => l.id === id);
  if (!lead) return;
  lead.notes = lead.notes ? `${lead.notes}\n\n${text}` : text;
  await writeLocalStore(store);
}

export async function updateLeadStatus(id: string, status: LeadStatus): Promise<CmsLead | null> {
  const db = await getReadyDb();
  if (db) {
    const [updated] = await db
      .update(leads)
      .set({ status })
      .where(eq(leads.id, id))
      .returning();
    return updated ? mapPgLead(updated) : null;
  }
  const store = await readLocalStore();
  const idx = store.leads.findIndex((l) => l.id === id);
  if (idx === -1) return null;
  store.leads[idx] = { ...store.leads[idx], status };
  await writeLocalStore(store);
  return store.leads[idx];
}

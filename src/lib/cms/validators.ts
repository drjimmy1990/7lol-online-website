import { z } from "zod";

export const slugRegex = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

// A link the site puts in src or href: a path on this site ("/…", but not "//" or "/\") or an
// http(s) address. Anything else (javascript:, data:) is refused.
const linkSchema = z
  .string()
  .trim()
  .max(2000)
  .refine((v) => v === "" || /^\/(?![/\\])/.test(v) || /^https?:\/\//i.test(v), {
    message: "Use a path starting with / or an http(s) link",
  });

type WithoutDefault<T> = T extends z.ZodDefault<infer Inner> ? Inner : T;

// The schema of a PATCH: every field optional and none filled in. `.partial()` alone keeps each
// `.default()`, so a field that wasn't sent would be reset to its default.
function patchOf<Shape extends z.ZodRawShape>(schema: z.ZodObject<Shape>) {
  const shape = Object.fromEntries(
    Object.entries(schema.shape).map(([key, field]) => [
      key,
      field instanceof z.ZodDefault ? field.unwrap() : field,
    ]),
  ) as { [Key in keyof Shape]: WithoutDefault<Shape[Key]> };
  return z.object(shape).partial();
}

export const postInputSchema = z.object({
  slug: z
    .string()
    .trim()
    .min(3, "Slug must be at least 3 characters")
    .max(120)
    .regex(slugRegex, "Slug must use lowercase letters, numbers, and hyphens only"),
  category: z.enum(["ai-bots", "systems", "web-mobile", "deep-tech"]).default("ai-bots"),
  track: z.enum(["business", "engineering"]).default("business"),
  titleAr: z.string().trim().min(3).max(200),
  titleEn: z.string().trim().min(3).max(200),
  descriptionAr: z.string().trim().min(10).max(500),
  descriptionEn: z.string().trim().min(10).max(500),
  bodyAr: z.string().trim().min(10),
  bodyEn: z.string().trim().min(10),
  coverImageUrl: linkSchema.nullable().optional(),
  videoUrl: linkSchema.nullable().optional(),
  diagramKind: z
    .enum([
      "whatsapp-flow",
      "system-architecture",
      "mobile-sync",
      "rag-pipeline",
      "rbac-shield",
      "n8n-webhooks",
    ])
    .default("whatsapp-flow"),
  readTimeAr: z.string().trim().min(2).max(40).default("5 دقائق قراءة"),
  readTimeEn: z.string().trim().min(2).max(40).default("5 min read"),
  authorAr: z.string().trim().min(2).max(80).default("فريق هندسة حلول أونلاين"),
  authorEn: z.string().trim().min(2).max(80).default("7lol.online Engineering"),
  keyTakeawaysAr: z.array(z.string().trim().min(1)).default([]),
  keyTakeawaysEn: z.array(z.string().trim().min(1)).default([]),
  status: z.enum(["draft", "published"]).default("published"),
  publishedAt: z.string().datetime().optional(),
});

export const postPatchSchema = patchOf(postInputSchema);

export const solutionInputSchema = z.object({
  slug: z
    .string()
    .trim()
    .min(3)
    .max(120)
    .regex(slugRegex, "Slug must use lowercase letters, numbers, and hyphens only"),
  pillar: z.enum(["websites", "mobile", "systems", "bots", "deeptech"]).default("systems"),
  badgeAr: z.string().trim().min(2).max(80),
  badgeEn: z.string().trim().min(2).max(80),
  titleAr: z.string().trim().min(3).max(200),
  titleEn: z.string().trim().min(3).max(200),
  summaryAr: z.string().trim().min(10).max(600),
  summaryEn: z.string().trim().min(10).max(600),
  architectureAr: z.string().trim().min(10).max(600),
  architectureEn: z.string().trim().min(10).max(600),
  coverImageUrl: z.string().trim().nullable().optional(),
  galleryUrls: z.array(z.string().trim()).default([]),
  outcomesAr: z.array(z.string().trim().min(1)).default([]),
  outcomesEn: z.array(z.string().trim().min(1)).default([]),
  stack: z.array(z.string().trim().min(1)).default([]),
  metrics: z
    .array(
      z.object({
        labelAr: z.string().trim().min(1),
        labelEn: z.string().trim().min(1),
        value: z.string().trim().min(1),
      }),
    )
    .default([]),
  previewUrl: z.string().trim().nullable().optional(),
  previewType: z.enum(["web", "mobile", "bot", "ai"]).default("web"),
  status: z.enum(["draft", "published"]).default("published"),
  sortOrder: z.number().int().default(0),
});

export const solutionPatchSchema = patchOf(solutionInputSchema);

export const leadCreateSchema = z.object({
  track: z.string().trim().min(1).max(80),
  sector: z.string().trim().min(1).max(80),
  features: z.array(z.string().trim().max(120)).max(30).default([]),
  timeline: z.string().trim().min(1).max(80),
  name: z.string().trim().min(2).max(120),
  contact: z.string().trim().min(3).max(160),
  notes: z.string().trim().max(2000).default(""),
  locale: z.enum(["ar", "en"]).default("ar"),
});

export const leadPatchSchema = z.object({
  status: z.enum(["new", "contacted", "qualified", "archived"]),
});

export const loginSchema = z.object({
  password: z.string().min(1).max(256),
});

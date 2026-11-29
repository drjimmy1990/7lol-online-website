import type { MetadataRoute } from "next";
import { listPosts, listSolutions } from "@/lib/cms/repository";
import { absoluteUrl, localeHref } from "@/lib/seo/config";

export const revalidate = 300;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [posts, solutions] = await Promise.all([listPosts(), listSolutions()]);
  const now = new Date();

  const staticRoutes: {
    arPath: string;
    priority: number;
    changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"];
  }[] = [
    { arPath: "/", priority: 1.0, changeFrequency: "weekly" },
    { arPath: "/solutions", priority: 0.9, changeFrequency: "weekly" },
    { arPath: "/guides", priority: 0.9, changeFrequency: "daily" },
    { arPath: "/start", priority: 0.8, changeFrequency: "monthly" },
    { arPath: "/about", priority: 0.7, changeFrequency: "monthly" },
    { arPath: "/privacy", priority: 0.3, changeFrequency: "yearly" },
    { arPath: "/terms", priority: 0.3, changeFrequency: "yearly" },
  ];

  const entries: MetadataRoute.Sitemap = [];

  for (const r of staticRoutes) {
    const arUrl = absoluteUrl(localeHref(r.arPath, "ar"));
    const enUrl = absoluteUrl(localeHref(r.arPath, "en"));
    const alternates = { languages: { ar: arUrl, en: enUrl } };

    entries.push(
      {
        url: arUrl,
        lastModified: now,
        changeFrequency: r.changeFrequency,
        priority: r.priority,
        alternates,
      },
      {
        url: enUrl,
        lastModified: now,
        changeFrequency: r.changeFrequency,
        priority: Number(Math.max(0.2, r.priority - 0.05).toFixed(2)),
        alternates,
      },
    );
  }

  for (const sol of solutions) {
    const arPath = `/solutions/${sol.slug}`;
    const arUrl = absoluteUrl(localeHref(arPath, "ar"));
    const enUrl = absoluteUrl(localeHref(arPath, "en"));
    const lastMod = new Date(sol.updatedAt);
    const alternates = { languages: { ar: arUrl, en: enUrl } };

    entries.push(
      {
        url: arUrl,
        lastModified: lastMod,
        changeFrequency: "monthly",
        priority: 0.85,
        alternates,
      },
      {
        url: enUrl,
        lastModified: lastMod,
        changeFrequency: "monthly",
        priority: 0.8,
        alternates,
      },
    );
  }

  for (const post of posts) {
    const arPath = `/guides/${post.slug}`;
    const arUrl = absoluteUrl(localeHref(arPath, "ar"));
    const enUrl = absoluteUrl(localeHref(arPath, "en"));
    const lastMod = new Date(post.updatedAt);
    const alternates = { languages: { ar: arUrl, en: enUrl } };

    entries.push(
      {
        url: arUrl,
        lastModified: lastMod,
        changeFrequency: "weekly",
        priority: 0.85,
        alternates,
      },
      {
        url: enUrl,
        lastModified: lastMod,
        changeFrequency: "weekly",
        priority: 0.8,
        alternates,
      },
    );
  }

  return entries;
}

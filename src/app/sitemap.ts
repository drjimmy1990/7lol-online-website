import type { MetadataRoute } from "next";
import { listPosts } from "@/lib/cms/repository";
import { withFilmPages } from "@/lib/film-pages";
import { PROJECT_PAGE_SLUGS, projectPath } from "@/data/projects";
import { absoluteUrl } from "@/lib/seo/config";

export const revalidate = 300;

type Freq = MetadataRoute.Sitemap[number]["changeFrequency"];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const posts = withFilmPages(await listPosts());
  const now = new Date();

  const staticRoutes: { path: string; priority: number; changeFrequency: Freq }[] = [
    { path: "/", priority: 1.0, changeFrequency: "weekly" },
    { path: "/work", priority: 0.9, changeFrequency: "monthly" },
    ...PROJECT_PAGE_SLUGS.map((slug) => ({
      path: projectPath(slug),
      priority: 0.9,
      changeFrequency: "monthly" as Freq,
    })),
    { path: "/office", priority: 0.9, changeFrequency: "weekly" },
    { path: "/office/manual", priority: 0.8, changeFrequency: "monthly" },
    { path: "/guide", priority: 0.9, changeFrequency: "weekly" },
    { path: "/agents", priority: 0.9, changeFrequency: "weekly" },
    { path: "/tree", priority: 0.7, changeFrequency: "monthly" },
    { path: "/badel", priority: 0.7, changeFrequency: "monthly" },
    { path: "/kod", priority: 0.7, changeFrequency: "monthly" },
    { path: "/lab", priority: 0.8, changeFrequency: "weekly" },
    { path: "/lab/shoebox-company-github-projects", priority: 0.7, changeFrequency: "monthly" },
    { path: "/start", priority: 0.8, changeFrequency: "monthly" },
    { path: "/about", priority: 0.7, changeFrequency: "monthly" },
    { path: "/privacy", priority: 0.3, changeFrequency: "yearly" },
    { path: "/terms", priority: 0.3, changeFrequency: "yearly" },
  ];

  return [
    ...staticRoutes.map((r) => ({
      url: absoluteUrl(r.path),
      lastModified: now,
      changeFrequency: r.changeFrequency,
      priority: r.priority,
    })),
    ...posts.map((post) => ({
      url: absoluteUrl(`/lab/${post.slug}`),
      lastModified: new Date(post.updatedAt),
      changeFrequency: "monthly" as Freq,
      priority: 0.7,
    })),
  ];
}

import { listPosts } from "@/lib/cms/repository";
import { withFilmPages } from "@/lib/film-pages";
import { POST_CATEGORY_LABELS } from "@/lib/cms/types";
import { SITE_URL, absoluteUrl } from "@/lib/seo/config";

export const revalidate = 300;

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export async function GET() {
  const posts = withFilmPages(await listPosts());
  const lastBuildDate = posts[0]?.updatedAt
    ? new Date(posts[0].updatedAt).toUTCString()
    : new Date().toUTCString();

  const itemsXml = posts
    .map((post) => {
      const link = absoluteUrl(`/lab/${post.slug}`);
      const pubDate = new Date(post.publishedAt).toUTCString();
      const category = POST_CATEGORY_LABELS[post.category]?.en ?? post.category;
      const enclosure = post.coverImageUrl
        ? `\n      <enclosure url="${escapeXml(absoluteUrl(post.coverImageUrl))}" type="${/\.jpe?g$/i.test(post.coverImageUrl) ? "image/jpeg" : "image/webp"}" length="0" />`
        : "";

      return `    <item>
      <title>${escapeXml(post.titleAr)} — ${escapeXml(post.titleEn)}</title>
      <link>${escapeXml(link)}</link>
      <guid isPermaLink="true">${escapeXml(link)}</guid>
      <pubDate>${pubDate}</pubDate>
      <category>${escapeXml(category)}</category>
      <description>${escapeXml(post.descriptionAr)} | ${escapeXml(post.descriptionEn)}</description>${enclosure}
    </item>`;
    })
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>7lol.online — حلول أونلاين | الشروحات</title>
    <link>${escapeXml(SITE_URL)}/lab</link>
    <atom:link href="${escapeXml(SITE_URL)}/feed.xml" rel="self" type="application/rss+xml" />
    <description>Practical engineering playbooks on websites, mobile apps, custom business systems, WhatsApp AI bots, and RAG architectures.</description>
    <language>ar</language>
    <lastBuildDate>${lastBuildDate}</lastBuildDate>
${itemsXml}
  </channel>
</rss>
`;

  return new Response(xml, {
    status: 200,
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
    },
  });
}

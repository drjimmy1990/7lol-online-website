import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getPostBySlug, listPosts } from "@/lib/cms/repository";
import { GuideArticleView } from "@/components/guides/guide-article-view";
import { JsonLd } from "@/components/seo/json-ld";
import { buildPageMetadata } from "@/lib/seo/config";
import { buildGuideArticleJsonLd } from "@/lib/seo/json-ld";

export const revalidate = 300;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const article = await getPostBySlug(slug);
  if (!article) return { title: "الشرح غير موجود", robots: { index: false, follow: false } };

  return buildPageMetadata({
    locale: "ar",
    arPath: `/guides/${article.slug}`,
    title: article.titleAr,
    description: article.descriptionAr,
    image: article.coverImageUrl || `/api/og/guide?slug=${encodeURIComponent(article.slug)}`,
    type: "article",
    publishedTime: article.publishedAt,
    modifiedTime: article.updatedAt,
    authors: [article.authorAr],
  });
}

export default async function GuideDetailPageAr({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [article, allPosts] = await Promise.all([getPostBySlug(slug), listPosts()]);
  if (!article) notFound();
  const related = allPosts.filter((p) => p.slug !== article.slug).slice(0, 3);
  return (
    <>
      <JsonLd data={buildGuideArticleJsonLd(article, "ar")} />
      <GuideArticleView article={article} related={related} />
    </>
  );
}

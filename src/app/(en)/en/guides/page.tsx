import type { Metadata } from "next";
import { GuidesListingSection } from "@/components/ui/blog-listing";
import { JsonLd } from "@/components/seo/json-ld";
import { listPosts } from "@/lib/cms/repository";
import { buildPageMetadata } from "@/lib/seo/config";
import { buildGuidesHubJsonLd } from "@/lib/seo/json-ld";

export const revalidate = 300;

export const metadata: Metadata = buildPageMetadata({
  locale: "en",
  arPath: "/guides",
  title: "Engineering Guides & Blueprints",
  description:
    "Practical architecture blueprints on WhatsApp AI bots, custom ERP/POS systems, mobile sync, RBAC security, n8n webhooks, and production RAG.",
});

export default async function GuidesPageEn() {
  const posts = await listPosts();
  return (
    <>
      <JsonLd data={buildGuidesHubJsonLd(posts, "en")} />
      <GuidesListingSection posts={posts} showControls headingAs="h1" />
    </>
  );
}

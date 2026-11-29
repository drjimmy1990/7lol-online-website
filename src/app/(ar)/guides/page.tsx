import type { Metadata } from "next";
import { GuidesListingSection } from "@/components/ui/blog-listing";
import { JsonLd } from "@/components/seo/json-ld";
import { listPosts } from "@/lib/cms/repository";
import { buildPageMetadata } from "@/lib/seo/config";
import { buildGuidesHubJsonLd } from "@/lib/seo/json-ld";

export const revalidate = 300;

export const metadata: Metadata = buildPageMetadata({
  locale: "ar",
  arPath: "/guides",
  title: "الشروحات والأدلة الهندسية",
  description:
    "شروحات عملية ومعمارية لبناء بوتات واتساب، أنظمة إدارة الأعمال، تطبيقات الموبايل، وأنظمة RAG والذكاء الاصطناعي الإنتاجية.",
});

export default async function GuidesPageAr() {
  const posts = await listPosts();
  return (
    <>
      <JsonLd data={buildGuidesHubJsonLd(posts, "ar")} />
      <GuidesListingSection posts={posts} showControls headingAs="h1" />
    </>
  );
}

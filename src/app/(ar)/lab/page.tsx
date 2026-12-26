import type { Metadata } from "next";
import { GuidesListingSection } from "@/components/ui/blog-listing";
import { JsonLd } from "@/components/seo/json-ld";
import { listPosts } from "@/lib/cms/repository";
import { withFilmPages } from "@/lib/film-pages";
import { buildPageMetadata } from "@/lib/seo/config";
import { buildGuidesHubJsonLd } from "@/lib/seo/json-ld";

export const revalidate = 300;

export const metadata: Metadata = buildPageMetadata({
  locale: "ar",
  arPath: "/lab",
  title: "الشروحات: مقالات بالعربي من شغل حقيقي",
  description:
    "بنشرح اللي بنبنيه، بالعربي ومن شغل حقيقي: سيستمات على المقاس، مواقع وتطبيقات، وذكاء اصطناعي وأتمتة في الإنتاج.",
  image: "/og/lab.jpg",
});

export default async function LabPage() {
  const posts = withFilmPages(await listPosts());
  return (
    <>
      <JsonLd data={buildGuidesHubJsonLd(posts, "ar")} />
      <GuidesListingSection posts={posts} showControls headingAs="h1" />
    </>
  );
}

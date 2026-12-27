import type { Metadata } from "next";
import { JourneyPage } from "@/components/journey/journey-page";
import { journeyMarkup } from "@/components/journey/journey-markup";
import { panelsHTML, workItems } from "@/components/journey/work-panels";
import { FEATURED_PROJECTS } from "@/data/projects";
import { listPosts } from "@/lib/cms/repository";
import { LAB_SITE_MAP, pickLabCards } from "@/lib/lab";
import { whatsappHref } from "@/lib/contact";
import { buildPageMetadata } from "@/lib/seo/config";

export const revalidate = 300;

export const metadata: Metadata = buildPageMetadata({
  locale: "ar",
  arPath: "/work",
  title: "شغلنا: سيستمات ومواقع وأتمتة على المقاس",
  description:
    "مشاريع اتبنت على مقاس أصحابها: صالون بيحجز لوحده، ومنصة قانونية بتفهم الأنظمة، ومساعد مبيعات بيفهم العميل. المشكلة، واللي بنيناه، والعدّة اللي بنشتغل بيها.",
});

export default async function Page() {
  const posts = await listPosts();
  const html = journeyMarkup({
    whatsappHref: whatsappHref(),
    year: new Date().getFullYear(),
    panels: panelsHTML(workItems(FEATURED_PROJECTS)),
  });
  return <JourneyPage html={html} data={{ work: FEATURED_PROJECTS, lab: pickLabCards(posts), labSite: LAB_SITE_MAP }} />;
}

import type { Metadata } from "next";
import { HomeJourney } from "@/components/home/home-journey";
import { homeMarkup } from "@/components/home/home-markup";
import { panelsHTML, workItems } from "@/components/home/work-panels";
import { FEATURED_PROJECTS } from "@/data/projects";
import { listPosts } from "@/lib/cms/repository";
import { pickLabCards, pickLabVideo } from "@/lib/lab";
import { whatsappHref } from "@/lib/contact";
import { buildPageMetadata } from "@/lib/seo/config";

export const revalidate = 300;

export const metadata: Metadata = buildPageMetadata({
  locale: "ar",
  arPath: "/",
  title: "حلول أونلاين — بوتات ومواقع وسيستمات وذكاء اصطناعي",
  description:
    "الرسايل والحجوزات والتحويلات والشيتات… بنبنيلك السيستم اللي يرتّبهم ويخلّص الشغل لوحده: بوتات، مواقع، سيستمات على المقاس، وذكاء اصطناعي.",
  absoluteTitle: true,
});

export default async function HomePage() {
  const posts = await listPosts();
  const html = homeMarkup({
    whatsappHref: whatsappHref(),
    year: new Date().getFullYear(),
    panels: panelsHTML(workItems(FEATURED_PROJECTS)),
  });
  return (
    <HomeJourney
      html={html}
      data={{ work: FEATURED_PROJECTS, lab: pickLabCards(posts), labVideo: pickLabVideo(posts) }}
    />
  );
}

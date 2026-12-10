import type { Metadata } from "next";
import { HomeJourney } from "@/components/home/home-journey";
import { homeMarkup } from "@/components/home/home-markup";
import { FEATURED_PROJECTS } from "@/data/projects";
import { listPosts } from "@/lib/cms/repository";
import { pickLabCards, pickLabVideo } from "@/lib/lab";
import { whatsappHref } from "@/lib/contact";
import { buildPageMetadata } from "@/lib/seo/config";

export const revalidate = 300;

export const metadata: Metadata = buildPageMetadata({
  locale: "ar",
  arPath: "/",
  title: "حلول أونلاين — الفوضى دي ليها حل",
  description:
    "الرسايل والحجوزات والتحويلات والشيتات… بنبنيلك السيستم اللي يرتّبهم ويخلّص الشغل لوحده: بوتات، مواقع، سيستمات على المقاس، وذكاء اصطناعي.",
  absoluteTitle: true,
});

export default async function HomePage() {
  const posts = await listPosts();
  const html = homeMarkup({
    whatsappHref: whatsappHref(),
    year: new Date().getFullYear(),
  });
  return (
    <HomeJourney
      html={html}
      data={{ work: FEATURED_PROJECTS, lab: pickLabCards(posts), labVideo: pickLabVideo(posts) }}
    />
  );
}

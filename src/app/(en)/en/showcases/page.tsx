import type { Metadata } from "next";
import { ShowcasesHubView } from "@/components/showcases/showcases-hub-view";

export const metadata: Metadata = {
  title: "Interactive Design Showcases Lab | 7lol.online",
  description: "Explore and compare 3 full-scale scroll experiences for the flagship 7lol.online homepage.",
  robots: { index: false, follow: false, nocache: true },
};

export default function EnglishShowcasesHubPage() {
  return <ShowcasesHubView />;
}

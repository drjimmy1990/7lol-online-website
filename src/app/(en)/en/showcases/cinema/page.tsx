import type { Metadata } from "next";
import { EditorialCinemaShowcase } from "@/components/showcases/cinema-showcase";

export const metadata: Metadata = {
  title: "02 Editorial Cinema Showcase | 7lol.online",
  robots: { index: false, follow: false, nocache: true },
};

export default function EnglishCinemaShowcasePage() {
  return <EditorialCinemaShowcase />;
}

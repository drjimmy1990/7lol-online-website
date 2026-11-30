import type { Metadata } from "next";
import { InteractiveLabShowcase } from "@/components/showcases/lab-showcase";

export const metadata: Metadata = {
  title: "03 Interactive Systems Lab Showcase | 7lol.online",
  robots: { index: false, follow: false, nocache: true },
};

export default function EnglishLabShowcasePage() {
  return <InteractiveLabShowcase />;
}

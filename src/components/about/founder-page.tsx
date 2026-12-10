"use client";

import { useWorkPage } from "@/components/work/use-work-page";
import "@/components/work/work.css";
import "./founder.css";

const load = () => import("./founder");

export function FounderPage({ html }: { html: string }) {
  useWorkPage(load);
  return <div className="work-page" dangerouslySetInnerHTML={{ __html: html }} />;
}

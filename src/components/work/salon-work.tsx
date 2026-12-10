"use client";

import { useWorkPage } from "./use-work-page";
import "./work.css";
import "./salon.css";

const load = () => import("./salon");

export function SalonWork({ html }: { html: string }) {
  useWorkPage(load);
  return <div className="work-page" dangerouslySetInnerHTML={{ __html: html }} />;
}

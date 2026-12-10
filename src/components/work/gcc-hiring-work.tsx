"use client";

import { useWorkPage } from "./use-work-page";
import "./work.css";
import "./gcc-hiring.css";

const load = () => import("./gcc-hiring");

export function GccHiringWork({ html }: { html: string }) {
  useWorkPage(load);
  return <div className="work-page" dangerouslySetInnerHTML={{ __html: html }} />;
}

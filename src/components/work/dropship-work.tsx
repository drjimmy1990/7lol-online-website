"use client";

import { useWorkPage } from "./use-work-page";
import "./work.css";
import "./dropship.css";

const load = () => import("./dropship");

export function DropshipWork({ html }: { html: string }) {
  useWorkPage(load);
  return <div className="work-page" dangerouslySetInnerHTML={{ __html: html }} />;
}

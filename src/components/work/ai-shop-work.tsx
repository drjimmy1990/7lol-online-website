"use client";

import { useWorkPage } from "./use-work-page";
import "./work.css";
import "./ai-shop.css";

const load = () => import("./ai-shop");

export function AiShopWork({ html }: { html: string }) {
  useWorkPage(load);
  return <div className="work-page" dangerouslySetInnerHTML={{ __html: html }} />;
}

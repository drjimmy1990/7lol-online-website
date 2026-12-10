"use client";

import { useWorkPage } from "./use-work-page";
import "./work.css";
import "./legal.css";

const load = () => import("./legal");

export function LegalWork({ html }: { html: string }) {
  useWorkPage(load);
  return <div className="work-page" dangerouslySetInnerHTML={{ __html: html }} />;
}

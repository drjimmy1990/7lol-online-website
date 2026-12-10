"use client";

import { useEffect } from "react";
import type { Project } from "@/data/projects";
import type { LabCard, LAB_SITE_MAP } from "@/lib/lab";
import "./home.css";
import "../site-menu.css";

export interface JourneyData {
  work: Project[];
  lab: LabCard[];
  labSite: typeof LAB_SITE_MAP;
}

/**
 * The homepage. The markup arrives as server-rendered HTML; journey.js pins and animates it,
 * so React never re-renders these nodes.
 */
export function HomeJourney({ html, data }: { html: string; data: JourneyData }) {
  useEffect(() => {
    let destroy: (() => void) | undefined;
    let cancelled = false;
    import("./journey").then(({ initJourney }) => {
      if (!cancelled) destroy = initJourney(data);
    });
    return () => {
      cancelled = true;
      destroy?.();
    };
  }, [data]);

  return <div className="journey" dangerouslySetInnerHTML={{ __html: html }} />;
}

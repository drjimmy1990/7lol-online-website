"use client";

import { useEffect } from "react";
import "../site-chrome.css";
import "../products/products.css";

type PageModule = { setup: (W: unknown, ScrollTrigger: unknown) => () => void; FONT_TEXT: string };

/** Runs a project page's scene after hydration and tears it down on unmount. */
export function useWorkPage(load: () => Promise<PageModule>) {
  useEffect(() => {
    let destroy: (() => void) | undefined;
    let cancelled = false;
    Promise.all([import("./work-kit"), load()]).then(([kit, page]) => {
      if (!cancelled) destroy = kit.runWorkPage(page.setup, page.FONT_TEXT);
    });
    return () => {
      cancelled = true;
      destroy?.();
    };
  }, [load]);
}

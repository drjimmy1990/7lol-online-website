"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { GTM_ID, loadAnalytics, track } from "@/lib/analytics";

// Google's file is 190 KB on the wire and holds a slow phone for about half a second, twice. So it
// waits until the page has opened and settled, and then for a moment when the visitor isn't
// scrolling; someone who never stops gets it after LATEST_MS anyway.
const SETTLE_MS = 2500;
const STILL_MS = 1200;
const LATEST_MS = 20_000;

/** Loads the visit statistics on the public pages, never in the admin, and counts WhatsApp clicks. */
export function Analytics() {
  const pathname = usePathname() || "/";
  const hidden = pathname === "/admin" || pathname.startsWith("/admin/");

  useEffect(() => {
    if (!GTM_ID || hidden) return;
    let timer = 0;
    let moved = 0;
    let since = 0;
    const onMove = () => {
      moved = performance.now();
    };
    const whenStill = () => {
      const now = performance.now();
      if (now - moved < STILL_MS && now - since < LATEST_MS) timer = window.setTimeout(whenStill, 300);
      else if ("requestIdleCallback" in window) window.requestIdleCallback(loadAnalytics, { timeout: 4000 });
      else loadAnalytics();
    };
    const settle = () => {
      since = performance.now();
      timer = window.setTimeout(whenStill, SETTLE_MS);
    };
    if (document.readyState === "complete") settle();
    else window.addEventListener("load", settle, { once: true });

    const onClick = (e: globalThis.MouseEvent) => {
      if ((e.target as Element | null)?.closest?.('a[href*="//wa.me/"]')) track("whatsapp_click");
    };
    window.addEventListener("scroll", onMove, { passive: true });
    document.addEventListener("click", onClick, true);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("load", settle);
      window.removeEventListener("scroll", onMove);
      document.removeEventListener("click", onClick, true);
    };
  }, [hidden]);

  return null;
}

"use client";

import * as React from "react";

function subscribePopstate(cb: () => void) {
  window.addEventListener("popstate", cb);
  return () => window.removeEventListener("popstate", cb);
}

/**
 * Reads a URL query parameter on the client without triggering Next.js static/ISR
 * Suspense bailouts during SSR, ensuring crawlers receive full prerendered HTML.
 */
export function useClientQueryParam(key: string): string {
  const search = React.useSyncExternalStore(
    subscribePopstate,
    () => (typeof window !== "undefined" ? window.location.search : ""),
    () => "",
  );
  if (!search) return "";
  return new URLSearchParams(search).get(key) ?? "";
}

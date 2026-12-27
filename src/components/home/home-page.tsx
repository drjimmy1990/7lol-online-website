"use client";

import { useEffect } from "react";
import { initMenu } from "../menu-sheet";
import "./home.css";
import "../site-chrome.css";
import "../products/products.css";

/** The home page. Its markup arrives as server-rendered HTML and needs no script; only the header's menu is wired. */
export function HomePage({ html }: { html: string }) {
  useEffect(() => {
    // the journey's sections were part of this page: a link to one of them (/#act-work) goes on to «شغلنا»
    if (location.hash === "#custom" || location.hash.startsWith("#act-")) {
      location.replace(`/work${location.hash === "#custom" ? "" : location.hash}`);
      return;
    }
    const offs: (() => void)[] = [];
    const reset = initMenu({
      lenis: null,
      on: (el, ev, fn, opts) => {
        el.addEventListener(ev, fn as EventListener, opts);
        offs.push(() => el.removeEventListener(ev, fn as EventListener, opts));
      },
    });
    return () => {
      reset();
      offs.forEach((off) => off());
    };
  }, []);

  return <div dangerouslySetInnerHTML={{ __html: html }} />;
}

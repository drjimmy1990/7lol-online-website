"use client";

import { useEffect } from "react";
import type { Project } from "@/data/projects";
import type { LabCard, LAB_SITE_MAP } from "@/lib/lab";
import { initMenu } from "../menu-sheet";
import "./journey.css";
import "../site-chrome.css";
import "../products/products.css";

export interface JourneyData {
  work: Project[];
  lab: LabCard[];
  labSite: typeof LAB_SITE_MAP;
}

/**
 * «شغلنا». The markup arrives as server-rendered HTML, so the first section (every project one tap away) is on
 * screen with no script at all. The journey under it is heavy (scroll library, canvases, the board, three more
 * fonts), so until the visitor scrolls towards it its acts are not built (journey.css) and its script is not
 * loaded; a link into it starts it at once. Until then only the header's menu is wired. journey.js pins and
 * animates the journey's nodes: React never re-renders them.
 */
export function JourneyPage({ html, data }: { html: string; data: JourneyData }) {
  useEffect(() => {
    let destroy: (() => void) | undefined;
    let cancelled = false;
    let started = false;
    let io: IntersectionObserver | undefined;
    const offs: (() => void)[] = [];
    const on = (el: EventTarget, ev: string, fn: (e: never) => void, opts?: boolean | AddEventListenerOptions) => {
      el.addEventListener(ev, fn as EventListener, opts);
      offs.push(() => el.removeEventListener(ev, fn as EventListener, opts));
    };
    const closeMenu = initMenu({ on, lenis: null });

    const start = () => {
      if (started) return;
      started = true;
      io?.disconnect();
      import("./journey").then(
        ({ initJourney }) => {
          if (cancelled) return;
          // the journey wires the menu itself, on its own scroll clock
          closeMenu();
          offs.splice(0).forEach((off) => off());
          destroy = initJourney(data);
        },
        // the script did not arrive: the acts still show, as plain sections
        () => document.querySelector(".journey")?.classList.add("live"),
      );
    };

    // the acts have no box until the journey starts, so the page is only its first section and the footer
    const door = document.querySelector("#works li:last-child");
    const hash = decodeURIComponent(location.hash.slice(1));
    if (!door || !("IntersectionObserver" in window) || (hash && hash !== "top" && document.getElementById(hash))) start();
    else {
      io = new IntersectionObserver((entries) => entries.some((e) => e.isIntersecting) && start(), { rootMargin: "25% 0px" });
      io.observe(door);
      // a link into the journey starts it too: the browser jumps there, and the journey takes the place over
      on(document, "click", (e: MouseEvent) => {
        if ((e.target as Element | null)?.closest?.("[data-go]:not([data-go='#top'])")) start();
      });
    }
    return () => {
      cancelled = true;
      io?.disconnect();
      closeMenu();
      offs.splice(0).forEach((off) => off());
      destroy?.();
    };
  }, [data]);

  return <div className="journey" dangerouslySetInnerHTML={{ __html: html }} />;
}

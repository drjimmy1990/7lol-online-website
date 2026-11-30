"use client";

import * as React from "react";
import Link from "next/link";
import Lenis from "lenis";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useMotionValueEvent, useScroll } from "motion/react";
import { Compass, Sparkles } from "lucide-react";
import { useLanguage } from "@/components/providers/app-providers";
import { AtelierMorphNavbar } from "@/components/showcases/atelier/atelier-morph-navbar";
import { SyntraHeroSection } from "@/components/showcases/atelier/syntra-hero-section";
import { ObsidianBentoSection } from "@/components/showcases/atelier/obsidian-bento-section";
import { AtelierCinemaScrubSection } from "@/components/showcases/atelier/atelier-cinema-scrub-section";
import { WorkflowPipelineSection } from "@/components/showcases/atelier/workflow-pipeline-section";
import { SignaturePortfolioSection } from "@/components/showcases/atelier/signature-portfolio-section";
import { AtelierTestimonialsMarquee } from "@/components/showcases/atelier/atelier-testimonials-marquee";
import {
  AtelierPortalClosing,
  AtelierProcessTimeline,
} from "@/components/showcases/atelier/atelier-process-and-closing";
import { AtelierFaqSection } from "@/components/showcases/atelier/atelier-faq-section";
import { AtelierMotionFooter } from "@/components/showcases/atelier/atelier-motion-footer";
import { localeHref } from "@/lib/seo/config";
import { cn } from "@/lib/utils";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

const ATELIER_BEATS = [
  { id: "atelier-hero", labelAr: "النواة 3D", labelEn: "3D CORE" },
  { id: "atelier-bento", labelAr: "القدرات", labelEn: "BENTO" },
  { id: "atelier-cinema", labelAr: "السينما", labelEn: "CINEMA" },
  { id: "atelier-pipeline", labelAr: "المحاكي", labelEn: "PIPELINE" },
  { id: "atelier-work", labelAr: "المشاريع", labelEn: "PORTFOLIO" },
  { id: "atelier-proof", labelAr: "النتائج", labelEn: "IMPACT" },
  { id: "atelier-process", labelAr: "البناء", labelEn: "PROCESS" },
  { id: "atelier-faq", labelAr: "الأسئلة", labelEn: "FAQ" },
];

function AtelierFloatingDock({
  activeBeat,
  visible,
  scrollPct,
  mode,
}: {
  activeBeat: number;
  visible: boolean;
  scrollPct: number;
  mode: "production" | "showcase";
}) {
  const { locale, dir } = useLanguage();
  const isAr = locale === "ar";
  const isShowcase = mode === "showcase";

  return (
    <div
      dir={dir}
      className={cn(
        "pointer-events-none fixed inset-x-0 bottom-5 z-50 flex justify-center px-4 transition-all duration-300",
        visible ? "visible translate-y-0 opacity-100" : "invisible translate-y-6 opacity-0"
      )}
    >
      <nav
        aria-label={isAr ? "شريط التنقل السريع" : "Quick section navigation"}
        className={cn(
          "flex max-w-full flex-wrap items-center gap-1.5 rounded-full border border-white/15 bg-[#0D0E12]/90 p-1.5 text-white shadow-[0_18px_50px_rgba(0,0,0,0.45)] backdrop-blur-md",
          visible ? "pointer-events-auto" : "pointer-events-none"
        )}
      >
        {isShowcase && (
          <>
            <Link
              href={localeHref("/showcases", locale)}
              className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold text-zinc-300 transition-colors hover:bg-white/10 hover:text-white"
            >
              <Compass className="size-3.5 text-[#FF7A2F]" />
              <span className="hidden sm:inline">{isAr ? "كل العروض" : "Hub"}</span>
            </Link>

            <Link
              href={localeHref("/showcases/master", locale)}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-bold text-zinc-100 transition-colors hover:border-[#FF7A2F]"
            >
              <span>{isAr ? "★ الماستر" : "★ Master"}</span>
            </Link>
          </>
        )}

        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FF7A2F] px-3 py-1.5 text-xs font-extrabold text-white tabular-nums">
          <Sparkles className="size-3" />
          <span>{isShowcase ? "✦ 2.0" : "7lol"}</span>
          <span className="font-mono text-[10px] opacity-90" dir="ltr">
            {scrollPct}%
          </span>
        </span>

        <div className="hidden items-center gap-1 ps-1 pe-1.5 md:flex">
          {ATELIER_BEATS.map((b, idx) => (
            <button
              key={b.id}
              type="button"
              onClick={() => document.getElementById(b.id)?.scrollIntoView({ behavior: "smooth" })}
              className={cn(
                "rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors",
                activeBeat === idx
                  ? "bg-white text-[#0D0E12]"
                  : "text-zinc-400 hover:bg-white/10 hover:text-white"
              )}
            >
              {isAr ? b.labelAr : b.labelEn}
            </button>
          ))}
        </div>
      </nav>
    </div>
  );
}

/* ============================================================================
 * ATELIER 2.0 — FULL COHESION EDITION
 * Morphing Scroll Navbar (#27428) · Exploding 3D Syntra Core (#46638) ·
 * Aperture Obsidian Bento (#3530 + #47630) · Scrubbed Pipeline (#47330) ·
 * Pinned 01..06 Hardware Clock Tour (#46861) · Hairline Testimonials (#36482) ·
 * 6-Stage Lifecycle Spine (#46669) · Objection-Killer FAQ (#46653) ·
 * Pointer-Stirred Molten Ember WebGL2 Portal (#44683) ·
 * GSAP ScrollTrigger Curtain Reveal Footer (#11714).
 * ============================================================================ */
export function AtelierShowcase({
  mode = "production",
}: {
  mode?: "production" | "showcase";
}) {
  const isShowcase = mode === "showcase";
  const [activeBeat, setActiveBeat] = React.useState(0);
  const [showDock, setShowDock] = React.useState(false);
  const [scrollPct, setScrollPct] = React.useState(0);

  const { scrollYProgress } = useScroll();

  useMotionValueEvent(scrollYProgress, "change", (v) => {
    setScrollPct(Math.round(Math.min(1, Math.max(0, v)) * 100));
  });

  React.useEffect(() => {
    const rm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (rm) return;
    const lenis = new Lenis({
      duration: 1.12,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
    });
    lenis.on("scroll", ScrollTrigger.update);

    let raf = 0;
    const loop = (time: number) => {
      lenis.raf(time);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    const refreshTimer = window.setTimeout(() => {
      ScrollTrigger.refresh();
    }, 250);

    return () => {
      window.clearTimeout(refreshTimer);
      cancelAnimationFrame(raf);
      lenis.destroy();
    };
  }, []);

  React.useEffect(() => {
    const onScroll = () => {
      const doc = document.documentElement;
      const maxScroll = Math.max(1, doc.scrollHeight - doc.clientHeight);
      const ratio = window.scrollY / maxScroll;

      // Show floating dock after leaving hero top, hide cleanly before closing portal & curtain footer
      const closeEl = document.getElementById("atelier-close");
      const beforeClosing = closeEl
        ? closeEl.getBoundingClientRect().top > window.innerHeight * 0.72
        : ratio < 0.88;
      setShowDock(window.scrollY > 140 && ratio < 0.88 && beforeClosing);

      const center = window.innerHeight * 0.42;
      for (let i = ATELIER_BEATS.length - 1; i >= 0; i--) {
        const el = document.getElementById(ATELIER_BEATS[i].id);
        if (el && el.getBoundingClientRect().top <= center) {
          setActiveBeat(i);
          return;
        }
      }
      setActiveBeat(0);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <div className="relative w-full" style={{ overflowX: "clip" }}>
      <AtelierMorphNavbar variant={isShowcase ? "showcase" : "home"} />
      <AtelierFloatingDock
        activeBeat={activeBeat}
        visible={showDock}
        scrollPct={scrollPct}
        mode={mode}
      />

      <SyntraHeroSection mode={mode} />
      <ObsidianBentoSection />
      <AtelierCinemaScrubSection />
      <WorkflowPipelineSection />
      <SignaturePortfolioSection />
      <AtelierTestimonialsMarquee />
      <AtelierProcessTimeline />
      <AtelierFaqSection />
      <AtelierPortalClosing mode={mode} />
      <AtelierMotionFooter mode={mode} />
    </div>
  );
}

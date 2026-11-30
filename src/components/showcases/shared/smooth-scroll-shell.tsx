"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import Lenis from "lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowRight, Compass, Layers, Sparkles } from "lucide-react";
import { useLanguage } from "@/components/providers/app-providers";
import { localeHref } from "@/lib/seo/config";
import { cn } from "@/lib/utils";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

const SHOWCASE_NAV = [
  {
    id: "master",
    href: "/showcases/master",
    shortAr: "★ المختارة",
    shortEn: "★ Dream Mix",
    titleAr: "التركيبة المختارة",
    titleEn: "Master Dream Mix",
  },
  {
    id: "hub",
    href: "/showcases",
    shortAr: "الكل",
    shortEn: "All",
    titleAr: "مقارنة العروض",
    titleEn: "All Concepts",
  },
  {
    id: "architect",
    href: "/showcases/architect",
    shortAr: "01 المعماري",
    shortEn: "01 Architect",
    titleAr: "المعماري الحركي",
    titleEn: "Kinetic Architect",
  },
  {
    id: "cinema",
    href: "/showcases/cinema",
    shortAr: "02 السينمائي",
    shortEn: "02 Cinema",
    titleAr: "السينما التحريرية",
    titleEn: "Editorial Cinema",
  },
  {
    id: "lab",
    href: "/showcases/lab",
    shortAr: "03 التفاعلي",
    shortEn: "03 Lab",
    titleAr: "مختبر الأنظمة الحي",
    titleEn: "Interactive Lab",
  },
] as const;

type SpringState = { x: number; v: number; t: number };

function stepSpring(s: SpringState, k: number, zeta: number, dt: number) {
  const c = 2 * zeta * Math.sqrt(k);
  s.v += (k * (s.t - s.x) - c * s.v) * dt;
  s.x += s.v * dt;
}

function isSettled(s: SpringState) {
  return Math.abs(s.x - s.t) < 0.05 && Math.abs(s.v) < 0.05;
}

/**
 * Vernier Scroll Caliper HUD adapted from 21st.dev #32898 (Scroll Caliper by nikolas-sapa).
 * Measures active `[data-scroll-beat]` sections across the document viewport with spring-damped jaws.
 */
function ViewportScrollCaliper({
  activeLabel,
  activePct,
}: {
  activeLabel: string;
  activePct: number;
}) {
  const { locale } = useLanguage();
  const trackHeight = 220;
  const ticks = 28;

  return (
    <aside
      aria-hidden="true"
      className={cn(
        "pointer-events-none fixed top-1/2 z-30 hidden -translate-y-1/2 xl:flex",
        locale === "ar" ? "left-4" : "right-4",
      )}
    >
      <div className="flex flex-col items-center gap-2 rounded-xl border border-border bg-background/90 px-2.5 py-3 shadow-sm backdrop-blur-md">
        <span className="font-mono text-[10px] font-semibold tracking-widest text-primary tabular-nums">
          {String(Math.round(activePct)).padStart(2, "0")}%
        </span>

        <div className="relative flex items-center justify-center" style={{ height: trackHeight, width: 28 }}>
          {/* Ruler baseline & ticks */}
          <div className="absolute inset-y-0 left-1/2 w-px -translate-x-1/2 bg-border" />
          <div className="flex h-full flex-col justify-between">
            {Array.from({ length: ticks }).map((_, idx) => (
              <span
                key={idx}
                className={cn(
                  "block h-px bg-border transition-colors",
                  idx % 7 === 0 ? "w-4 bg-muted-foreground/60" : "w-2",
                )}
              />
            ))}
          </div>

          {/* Moving caliper jaw */}
          <div
            className="absolute left-0 right-0 flex items-center justify-between transition-[top] duration-75"
            style={{ top: `calc(${Math.min(100, Math.max(0, activePct))}% - 5px)` }}
          >
            <span className="h-2.5 w-1.5 rounded-xs bg-primary" />
            <span className="h-[2px] flex-1 bg-primary" />
            <span className="h-2.5 w-1.5 rounded-xs bg-primary" />
          </div>
        </div>

        <span className="max-w-[68px] truncate text-center font-mono text-[9px] font-medium tracking-wider text-muted-foreground uppercase">
          {activeLabel}
        </span>
      </div>
    </aside>
  );
}

/**
 * Shared Lenis Momentum Smooth Scroll + GSAP ScrollTrigger sync + Floating Concept Switcher Dock.
 */
export function SmoothScrollShell({
  conceptId,
  beats,
  children,
}: {
  conceptId: "master" | "architect" | "cinema" | "lab";
  beats: { id: string; labelAr: string; labelEn: string }[];
  children: React.ReactNode;
}) {
  const { locale, dir } = useLanguage();
  const pathname = usePathname();
  const [scrollState, setScrollState] = React.useState({ pct: 0, activeIndex: 0 });
  const jawRef = React.useRef<SpringState>({ x: 0, v: 0, t: 0 });

  // Lenis + GSAP ScrollTrigger synchronization
  React.useEffect(() => {
    const rm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (rm) return;

    const lenis = new Lenis({
      duration: 1.15,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      touchMultiplier: 1.25,
    });

    const onLenisScroll = () => {
      ScrollTrigger.update();
    };
    lenis.on("scroll", onLenisScroll);

    const tick = (time: number) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(tick);
      lenis.off("scroll", onLenisScroll);
      lenis.destroy();
    };
  }, []);

  // Scroll beat tracker + damped caliper readout
  React.useEffect(() => {
    let raf = 0;
    let last = 0;
    let idleTimer: number | undefined;

    const computeTargets = () => {
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const pct = Math.min(100, Math.max(0, (window.scrollY / maxScroll) * 100));
      jawRef.current.t = pct;

      const midY = window.innerHeight * 0.42;
      let matched = 0;
      beats.forEach((b, idx) => {
        const el = document.getElementById(b.id);
        if (!el) return;
        const rect = el.getBoundingClientRect();
        if (rect.top <= midY && rect.bottom >= 80) {
          matched = idx;
        }
      });

      return matched;
    };

    const step = (now: number) => {
      const dt = last === 0 ? 1 / 60 : Math.min(0.05, (now - last) / 1000);
      last = now;
      const activeIdx = computeTargets();
      stepSpring(jawRef.current, 140, 0.85, dt);

      setScrollState((prev) => {
        const nextPct = Math.round(jawRef.current.x);
        if (prev.pct === nextPct && prev.activeIndex === activeIdx) return prev;
        return { pct: nextPct, activeIndex: activeIdx };
      });

      if (!isSettled(jawRef.current)) {
        raf = requestAnimationFrame(step);
      } else {
        raf = 0;
      }
    };

    const scheduleFrame = () => {
      if (!raf) {
        last = 0;
        raf = requestAnimationFrame(step);
      }
      if (idleTimer) window.clearTimeout(idleTimer);
      idleTimer = window.setTimeout(() => {
        computeTargets();
      }, 150);
    };

    scheduleFrame();
    window.addEventListener("scroll", scheduleFrame, { passive: true });
    window.addEventListener("resize", scheduleFrame, { passive: true });

    return () => {
      if (raf) cancelAnimationFrame(raf);
      if (idleTimer) window.clearTimeout(idleTimer);
      window.removeEventListener("scroll", scheduleFrame);
      window.removeEventListener("resize", scheduleFrame);
    };
  }, [beats]);

  const currentBeat = beats[scrollState.activeIndex] ?? beats[0];
  const currentBeatLabel = currentBeat
    ? locale === "ar"
      ? currentBeat.labelAr
      : currentBeat.labelEn
    : "01";

  const scrollToBeat = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <div dir={dir} className="relative min-h-screen w-full bg-background text-foreground">
      {/* Top hairline progress track */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-16 z-40 h-[2px] bg-border/50"
      >
        <div
          className="h-full bg-primary transition-[width] duration-75"
          style={{ width: `${scrollState.pct}%` }}
        />
      </div>

      {/* Right/left vernier caliper HUD */}
      <ViewportScrollCaliper activeLabel={currentBeatLabel} activePct={scrollState.pct} />

      {/* Main Showcase Canvas */}
      <div className="w-full">{children}</div>

      {/* Sticky Bottom Studio Showcase Switcher Dock */}
      <nav
        aria-label={locale === "ar" ? "تبديل نماذج العرض" : "Switch interactive showcase concept"}
        className="fixed bottom-4 left-1/2 z-50 w-[min(94vw,760px)] -translate-x-1/2"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-border bg-background/95 px-2.5 py-2 shadow-[0_20px_50px_-15px_rgba(9,11,16,0.35)] backdrop-blur-md">
          {/* Switcher links */}
          <div className="flex flex-wrap items-center gap-1">
            {SHOWCASE_NAV.map((item) => {
              const targetHref = localeHref(item.href, locale);
              const isActive =
                item.id === conceptId ||
                (item.id === "hub" && pathname === targetHref);

              return (
                <Link
                  key={item.id}
                  href={targetHref}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium transition-colors",
                    isActive
                      ? "bg-foreground text-background"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground",
                  )}
                >
                  {item.id === "hub" ? (
                    <Layers className="size-3.5" aria-hidden="true" />
                  ) : item.id === conceptId ? (
                    <Sparkles className="size-3.5 text-primary" aria-hidden="true" />
                  ) : (
                    <Compass className="size-3.5" aria-hidden="true" />
                  )}
                  <span>{locale === "ar" ? item.shortAr : item.shortEn}</span>
                </Link>
              );
            })}
          </div>

          {/* Section quick-jump pills on sm+ & Pick Concept CTA */}
          <div className="hidden items-center gap-1 sm:flex">
            {beats.map((b, i) => (
              <button
                key={b.id}
                type="button"
                onClick={() => scrollToBeat(b.id)}
                title={locale === "ar" ? b.labelAr : b.labelEn}
                className={cn(
                  "h-6 rounded-md px-2 font-mono text-[10px] font-semibold transition-colors",
                  i === scrollState.activeIndex
                    ? "bg-primary/15 text-primary"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground",
                )}
              >
                0{i + 1}
              </button>
            ))}
          </div>

          <Link
            href={localeHref(`/start?concept=${conceptId}`, locale)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
          >
            <span>{locale === "ar" ? "اعتمد التصميم" : "Pick Design"}</span>
            <ArrowRight className="size-3.5 rtl:rotate-180" aria-hidden="true" />
          </Link>
        </div>
      </nav>
    </div>
  );
}

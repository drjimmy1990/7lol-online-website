"use client";

import { useId, useRef, useState } from "react";
import Link from "next/link";
import {
  AnimatePresence,
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useTransform,
  type MotionValue,
} from "motion/react";
import { ArrowUpRight, Check, Layers, Sparkles } from "lucide-react";
import { useLanguage } from "@/components/providers/app-providers";
import { AtelierBorderBeam } from "@/components/showcases/atelier/atelier-border-beam";
import { SOLUTIONS_CATALOG, type SolutionCaseStudy } from "@/data/site-content";
import { getSolutionDemoMedia } from "@/lib/hyperframes-media";
import { localeHref } from "@/lib/seo/config";
import { cn } from "@/lib/utils";

/* ============================================================================
 * 21ST.DEV #46861 + STICKY SCROLL-DRIVEN 3D PORTFOLIO TOUR
 * Scrolling steps cleanly through (01)..(06), rotates the machined 3D dial knob,
 * tilts the hardware chassis, and glides the Titanium OLED screen beside each row.
 * ============================================================================ */

function RibbonLoopIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 28 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn("inline-block h-6 w-6 shrink-0 text-[#FF7A2F]", className)}
      aria-hidden="true"
    >
      <path
        d="M3.2 16.8C4.2 10.2 8.8 4.6 14.2 4.5C19.2 4.4 22.8 7.4 21.8 12.8C20.8 17.2 16.5 17.8 13.6 15.2C10.8 12.6 12.6 6.8 17.4 5.8C21.2 5.0 24.2 7.6 24.6 11.6"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M22.8 12.0L24.6 12.4L25.2 10.6"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function FigmaClock3D({
  readout = "01/6",
  indicator = "LIVE",
  scrollProgress,
  reduce,
  className,
}: {
  readout?: string;
  indicator?: string;
  scrollProgress: MotionValue<number>;
  reduce: boolean;
  className?: string;
}) {
  const [isHovered, setIsHovered] = useState(false);
  const id = useId().replace(/[^\w-]/g, "");

  // Scroll-driven 3D hardware chassis tilt & machined rotary dial sweep
  const chassisY = useTransform(scrollProgress, [0, 0.5, 1], [6, -6, 4]);
  const chassisRotateY = useTransform(scrollProgress, [0, 1], [-5, 5]);
  const dialRotate = useTransform(scrollProgress, [0, 1], [0, 180]);

  return (
    <div
      dir="ltr"
      className={cn(
        "relative flex aspect-[4/3] w-full cursor-pointer items-center justify-center select-none",
        className
      )}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      role="img"
      aria-label={`7lol.online Hardware Console showing ${readout} ${indicator}`}
    >
      <motion.div
        className="flex h-full w-full items-center justify-center"
        style={
          reduce
            ? { perspective: 1200 }
            : {
                perspective: 1200,
                y: chassisY,
                rotateY: chassisRotateY,
              }
        }
        animate={{ rotateX: isHovered ? 3 : 0 }}
        transition={{ type: "spring", stiffness: 280, damping: 24 }}
      >
        <svg
          viewBox="60 40 370 295"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="h-full w-full overflow-visible drop-shadow-xl"
        >
          <defs>
            <radialGradient id={`${id}-ground-shadow`} cx="45%" cy="50%" r="55%" fx="38%" fy="45%">
              <stop offset="0%" stopColor="#000000" stopOpacity="0.65" />
              <stop offset="55%" stopColor="#090C12" stopOpacity="0.35" />
              <stop offset="100%" stopColor="#090C12" stopOpacity="0" />
            </radialGradient>
            <linearGradient id={`${id}-top-orange`} x1="90" y1="45" x2="280" y2="155" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FF8844" />
              <stop offset="50%" stopColor="#FF7A2F" />
              <stop offset="100%" stopColor="#E6520B" />
            </linearGradient>
            <linearGradient id={`${id}-silver-front`} x1="65" y1="120" x2="175" y2="285" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#F1F4F8" />
              <stop offset="40%" stopColor="#DEE4EC" />
              <stop offset="100%" stopColor="#B4BDCA" />
            </linearGradient>
            <linearGradient id={`${id}-silver-right`} x1="175" y1="160" x2="295" y2="285" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#C0C9D5" />
              <stop offset="50%" stopColor="#A2ACB9" />
              <stop offset="100%" stopColor="#838D9B" />
            </linearGradient>
            <linearGradient id={`${id}-screen-bg`} x1="78" y1="130" x2="162" y2="265" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#070A0F" />
              <stop offset="100%" stopColor="#121620" />
            </linearGradient>
            <linearGradient id={`${id}-screen-sheen`} x1="78" y1="130" x2="162" y2="210" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.2" />
              <stop offset="45%" stopColor="#FFFFFF" stopOpacity="0.04" />
              <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
            </linearGradient>
            <linearGradient id={`${id}-knob-side`} x1="240" y1="170" x2="290" y2="225" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#E4E9EF" />
              <stop offset="25%" stopColor="#909BA9" />
              <stop offset="55%" stopColor="#F5F8FC" />
              <stop offset="85%" stopColor="#76818E" />
              <stop offset="100%" stopColor="#CBD2DB" />
            </linearGradient>
            <radialGradient id={`${id}-knob-face`} cx="45%" cy="40%" r="60%" fx="40%" fy="35%">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="30%" stopColor="#DDE3EB" />
              <stop offset="70%" stopColor="#A4AEBC" />
              <stop offset="100%" stopColor="#6D7785" />
            </radialGradient>
            <filter id={`${id}-ground-blur`} x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur in="SourceGraphic" stdDeviation="16" />
            </filter>
            <filter id={`${id}-contact-blur`} x="-30%" y="-30%" width="160%" height="160%">
              <feGaussianBlur in="SourceGraphic" stdDeviation="8" />
            </filter>
            <filter id={`${id}-knob-shadow-blur`} x="-40%" y="-40%" width="180%" height="180%">
              <feGaussianBlur in="SourceGraphic" stdDeviation="5" />
            </filter>
          </defs>

          <path
            d="M 115 285 C 175 325 260 345 350 328 C 430 310 460 265 450 230 C 440 205 355 195 280 210 C 210 224 125 265 115 285 Z"
            fill={`url(#${id}-ground-shadow)`}
            filter={`url(#${id}-ground-blur)`}
            opacity="0.9"
          />
          <path
            d="M 85 235 L 175 285 L 295 230 L 205 180 Z"
            fill="#000000"
            opacity="0.45"
            filter={`url(#${id}-contact-blur)`}
          />

          <path d="M 85 132 L 175 180 L 175 276 Q 175 284 167 279 L 93 238 Q 85 233 85 225 Z" fill={`url(#${id}-silver-front)`} />
          <path d="M 175 180 L 295 125 L 295 220 Q 295 228 287 232 L 183 281 Q 175 284 175 276 Z" fill={`url(#${id}-silver-right)`} />
          <path d="M 175 180 L 175 278" stroke="#FFFFFF" strokeWidth="1.5" strokeOpacity="0.55" />

          <path d="M 85 105 L 175 154 L 175 180 L 85 132 Z" fill="#FF6820" />
          <path d="M 175 154 L 295 100 L 295 125 L 175 180 Z" fill="#D94C10" />
          <path
            d="M 205 52 Q 210 49 216 52 L 292 95 Q 297 98 293 102 L 179 152 Q 175 154 171 152 L 89 107 Q 84 104 88 100 Z"
            fill={`url(#${id}-top-orange)`}
          />
          <path d="M 88 102 L 206 52 L 293 96" stroke="#FFB286" strokeWidth="1.8" strokeLinecap="round" />

          <g>
            <path d="M 94 142 L 166 182 L 166 268 L 94 228 Z" fill="#06080D" />
            <path d="M 96 144 L 164 180 L 164 265 L 96 226 Z" fill={`url(#${id}-screen-bg)`} />
            <path d="M 96 144 L 164 180 L 164 216 L 96 176 Z" fill={`url(#${id}-screen-sheen)`} />

            <g transform="matrix(0.92 0.52 -0.02 0.88 18 14)" className="select-none">
              <text
                x="92"
                y="174"
                fontFamily="monospace"
                fontSize="26"
                fontWeight="800"
                fill="#FFFFFF"
                style={{ filter: "drop-shadow(0px 0px 4px rgba(255,255,255,0.85))" }}
              >
                {readout}
              </text>

              <g transform="translate(106, 192)" opacity="0.95">
                <rect x="0" y="0" width="12" height="6" rx="1" fill="none" stroke="#FFFFFF" strokeWidth="0.9" />
                <rect x="12.5" y="1.6" width="1.2" height="2.8" rx="0.5" fill="#FFFFFF" />
                <rect x="1.6" y="1.4" width="3.8" height="3.2" rx="0.5" fill="#10B981" />
                <rect x="6.4" y="1.4" width="3.8" height="3.2" rx="0.5" fill="#10B981" />
              </g>
              <text x="124" y="198" fontFamily="monospace" fontSize="10" fontWeight="700" fill="#10B981">
                {indicator}
              </text>
            </g>
          </g>

          {/* Scroll-driven rotary knob (centered at local origin for reliable SVG spin) */}
          <g>
            <ellipse
              cx="250"
              cy="215"
              rx="24"
              ry="30"
              transform="rotate(18 250 215)"
              fill="#1F2630"
              opacity="0.55"
              filter={`url(#${id}-knob-shadow-blur)`}
            />
            <path d="M 242 178 L 280 196 L 280 248 L 242 230 Z" fill={`url(#${id}-knob-side)`} />
            <path d="M 242 178 L 280 196" stroke="#FFFFFF" strokeWidth="1" strokeOpacity="0.65" />
            <path d="M 242 230 L 280 248" stroke="#343C48" strokeWidth="1" />
            <g transform="translate(280 222)">
              <motion.g style={reduce ? undefined : { rotate: dialRotate }}>
                <ellipse
                  cx="0"
                  cy="0"
                  rx="19"
                  ry="26"
                  transform="rotate(-15)"
                  fill={`url(#${id}-knob-face)`}
                  stroke="#687280"
                  strokeWidth="1.5"
                />
                <ellipse
                  cx="0"
                  cy="0"
                  rx="14"
                  ry="20"
                  transform="rotate(-15)"
                  fill="none"
                  stroke="#FFFFFF"
                  strokeWidth="0.9"
                  strokeOpacity="0.55"
                />
                <line x1="-3" y1="-18" x2="3" y2="-9" stroke="#FF7A2F" strokeWidth="2.2" strokeLinecap="round" />
              </motion.g>
            </g>
          </g>
        </svg>
      </motion.div>
    </div>
  );
}

const ACCENT_MAP: Record<SolutionCaseStudy["pillar"], string> = {
  systems: "#FF7A2F",
  bots: "#10B981",
  websites: "#F59E0B",
  mobile: "#38BDF8",
  deeptech: "#FB7185",
};

function FloatingDeviceMockup({
  project,
  isAr,
  href,
  className,
}: {
  project: SolutionCaseStudy;
  isAr: boolean;
  href: string;
  className?: string;
}) {
  const accent = ACCENT_MAP[project.pillar] || "#FF7A2F";
  const m1 = project.metrics[0];
  const m2 = project.metrics[1];
  const demoMedia = getSolutionDemoMedia(project.slug);

  return (
    <div
      dir={isAr ? "rtl" : "ltr"}
      className={cn(
        "aspect-[16/11.2] w-[300px] sm:w-[325px] lg:w-[295px] xl:w-[310px]",
        "rounded-[22px] bg-gradient-to-tr from-[#647080] via-[#D8DFE8] to-[#5E6775] p-[6px]",
        "overflow-hidden select-none shadow-[0_32px_70px_-10px_rgba(0,0,0,0.85),0_0_0_1px_rgba(255,255,255,0.28)]",
        className
      )}
    >
      <div className="relative flex h-full w-full flex-col justify-between overflow-hidden rounded-[16px] border border-white/10 bg-[#090B10] p-2.5 text-white shadow-inner sm:p-3">
        <AtelierBorderBeam duration={6.5} />
        <AnimatePresence mode="wait">
          <motion.div
            key={project.slug}
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.96 }}
            transition={{ duration: 0.22, ease: "easeOut" }}
            className="flex h-full w-full flex-col justify-between gap-2"
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-1.5">
              <div className="flex items-center gap-1.5">
                <span className="inline-block size-2 rounded-full" style={{ backgroundColor: accent }} />
                <span className="font-mono text-[9.5px] font-bold tracking-tight text-zinc-200" dir="ltr">
                  {project.previewUrl.replace("https://", "")}
                </span>
              </div>
              <Link
                href={href}
                className="pointer-events-auto inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[9px] font-bold transition-transform hover:brightness-110 active:scale-95"
                style={{
                  backgroundColor: `${accent}20`,
                  color: accent,
                  borderColor: `${accent}50`,
                }}
              >
                <span className="size-1.5 animate-pulse rounded-full" style={{ backgroundColor: accent }} />
                <span>{isAr ? "تفاصيل النظام" : "Case Study"}</span>
                <ArrowUpRight className="size-2.5" />
              </Link>
            </div>

            {demoMedia ? (
              <div className="relative flex-1 overflow-hidden rounded-xl border border-white/10 bg-[#0D0E12]">
                <video
                  key={demoMedia.videoUrl}
                  src={demoMedia.videoUrl}
                  poster={demoMedia.posterUrl}
                  autoPlay
                  loop
                  muted
                  playsInline
                  preload="metadata"
                  className="h-full w-full object-cover"
                />
                <span className="pointer-events-none absolute start-2 bottom-1.5 inline-flex items-center gap-1 rounded-full border border-white/15 bg-[#090B10]/85 px-2 py-0.5 font-mono text-[8.5px] font-bold text-zinc-200 backdrop-blur-xs">
                  <Sparkles className="size-2" style={{ color: accent }} />
                  <span>{isAr ? project.badge.ar : project.badge.en}</span>
                </span>
              </div>
            ) : (
              <div className="py-1.5">
                <div className="mb-1 inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-[9px] text-zinc-300">
                  <Sparkles className="size-2.5" style={{ color: accent }} />
                  <span>{isAr ? project.badge.ar : project.badge.en}</span>
                </div>
                <div className="mt-1 flex items-center justify-between gap-2.5">
                  <div className="min-w-0">
                    <h4 className="line-clamp-1 text-xs leading-tight font-extrabold tracking-tight text-white">
                      {isAr ? project.title.ar : project.title.en}
                    </h4>
                  </div>
                  <span className="flex size-5 items-center justify-center rounded-full border border-zinc-700 bg-[#090B10]">
                    <Check className="size-2.5 text-[#10B981]" />
                  </span>
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-1.5 border-t border-white/10 pt-1.5">
              <div className="rounded-lg border border-white/10 bg-white/[0.04] px-2 py-1">
                <div className="flex items-center justify-between font-mono text-[10px] font-extrabold text-white">
                  <span>{m1?.value ?? "99.9%"}</span>
                  <ArrowUpRight className="size-2.5 text-[#10B981]" />
                </div>
                <p className="line-clamp-1 text-[8.5px] text-zinc-400">
                  {m1 ? (isAr ? m1.label.ar : m1.label.en) : "Performance"}
                </p>
              </div>
              <div className="rounded-lg border border-white/10 bg-white/[0.04] px-2 py-1">
                <div className="flex items-center justify-between font-mono text-[10px] font-extrabold" style={{ color: accent }}>
                  <span>{m2?.value ?? "Active"}</span>
                  <ArrowUpRight className="size-2.5 text-[#FF7A2F]" />
                </div>
                <p className="line-clamp-1 text-[8.5px] text-zinc-400">
                  {m2 ? (isAr ? m2.label.ar : m2.label.en) : "Architecture"}
                </p>
              </div>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}

/* ============================================================================
 * EXPORTED SCROLL-PINNED PORTFOLIO TOUR (#46861)
 * ============================================================================ */
export function SignaturePortfolioSection() {
  const { locale, dir } = useLanguage();
  const isAr = locale === "ar";
  const stageRef = useRef<HTMLElement>(null);
  const reduce = useReducedMotion() ?? false;

  const [scrollIndex, setScrollIndex] = useState(0);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  const { scrollYProgress } = useScroll({
    target: stageRef,
    offset: ["start start", "end end"],
  });

  useMotionValueEvent(scrollYProgress, "change", (v) => {
    if (reduce) return;
    const total = SOLUTIONS_CATALOG.length;
    const nextIdx = Math.min(total - 1, Math.max(0, Math.floor(v * total)));
    setScrollIndex((prev) => (prev === nextIdx ? prev : nextIdx));
  });

  const currentIndex = hoveredIndex !== null ? hoveredIndex : scrollIndex;
  const currentProject = SOLUTIONS_CATALOG[currentIndex] || SOLUTIONS_CATALOG[0];
  const progressBar = useTransform(scrollYProgress, (v) => `${Math.round(Math.min(1, Math.max(0.08, v)) * 100)}%`);

  return (
    <section
      id="atelier-work"
      ref={stageRef}
      dir={dir}
      style={{ overflowX: "clip" }}
      className="relative bg-[#0D0E12] text-white lg:min-h-[245vh]"
    >
      <div className="relative flex min-h-screen items-center pt-16 pb-20 lg:sticky lg:top-0 lg:pt-16 lg:pb-24">
        <div
          aria-hidden
          className="pointer-events-none absolute top-1/2 left-0 h-[420px] w-[420px] -translate-y-1/2 rounded-full blur-[130px]"
          style={{ background: "radial-gradient(circle, rgba(255,122,47,0.14) 0%, transparent 72%)" }}
        />

        <div className="relative z-10 mx-auto w-full max-w-7xl px-5 sm:px-8">
          <header className="mb-6 flex flex-col justify-between gap-4 lg:mb-8 lg:flex-row lg:items-end">
            <div>
              <Link
                href={localeHref("/solutions", locale)}
                className="group mb-2 inline-flex items-center gap-2 transition-opacity hover:opacity-85"
              >
                <span className="text-xs font-bold tracking-wider text-zinc-300 uppercase sm:text-sm">
                  {isAr ? "جولة مشاريعنا بالسكرول · 01 إلى 06" : "Scroll-Driven Systems Tour · 01 to 06"}
                </span>
                <RibbonLoopIcon className="transition-transform duration-200 group-hover:rotate-12" />
              </Link>

              <h2 className="font-heading text-2xl leading-[1.15] font-extrabold tracking-tight text-white sm:text-3xl lg:text-4xl">
                {isAr
                  ? "أنظمة حقيقية تتنقّل بينها بالسكرول في الوقت الحقيقي."
                  : "Explore real production systems as your scroll glides through each project."}
              </h2>
            </div>

            <div className="flex shrink-0 items-center gap-3">
              <span className="font-mono text-xs font-bold text-[#FF9A5C]" dir="ltr">
                0{currentIndex + 1} / 0{SOLUTIONS_CATALOG.length}
              </span>
              <div className="h-1.5 w-28 overflow-hidden rounded-full bg-white/10">
                <motion.div style={{ width: progressBar }} className="h-full rounded-full bg-[#FF7A2F]" />
              </div>
            </div>
          </header>

          <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12 lg:gap-10">
            {/* Scroll-Driven 3D Hardware Unit & Active Highlight */}
            <div className="flex flex-col lg:col-span-4">
              <Link
                href={localeHref(`/solutions/${currentProject.slug}`, locale)}
                className="group block rounded-[24px] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#FF7A2F]"
              >
                <div className="relative flex w-full items-center justify-center overflow-hidden rounded-[24px] border border-white/10 bg-gradient-to-b from-[#1E222D] to-[#13151B] p-4 shadow-[0_24px_60px_-20px_rgba(0,0,0,0.75)] transition-all duration-200 group-hover:border-[#FF7A2F]/45 sm:p-5">
                  <FigmaClock3D
                    readout={`0${currentIndex + 1}/${SOLUTIONS_CATALOG.length}`}
                    indicator="LIVE"
                    scrollProgress={scrollYProgress}
                    reduce={reduce}
                    className="w-full max-w-[340px]"
                  />
                </div>

                <div className="mt-4 flex flex-col items-start space-y-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FF7A2F] px-3 py-1 text-xs font-bold tracking-wide text-white">
                    <Layers className="size-3.5" />
                    {isAr ? currentProject.badge.ar : currentProject.badge.en}
                  </span>

                  <h3 className="font-heading text-lg font-extrabold tracking-tight text-white transition-colors group-hover:text-[#FF9A5C] sm:text-xl">
                    {isAr ? currentProject.title.ar : currentProject.title.en}
                  </h3>

                  <p className="line-clamp-3 max-w-md text-xs leading-relaxed text-zinc-400 sm:text-sm">
                    {isAr ? currentProject.summary.ar : currentProject.summary.en}
                  </p>

                  <span className="inline-flex items-center gap-1.5 pt-1 text-xs font-bold text-[#FF9A5C] group-hover:underline sm:text-sm">
                    <span>{isAr ? "افتح دراسة الحالة الكاملة" : "Open Full Case Study"}</span>
                    <ArrowUpRight className="size-4" />
                  </span>
                </div>
              </Link>
            </div>

            {/* Hairline Project Index + Floating Titanium OLED Mockup */}
            <div className="relative lg:col-span-8">
              <div className="border-t border-white/12" />

              <nav aria-label={isAr ? "قائمة الأنظمة والمشاريع" : "Solutions showcase index"} className="divide-y divide-white/10">
                {SOLUTIONS_CATALOG.map((project, idx) => {
                  const isCurrent = currentIndex === idx;
                  const indexTag = `(0${idx + 1})`;
                  const accent = ACCENT_MAP[project.pillar];

                  return (
                    <div
                      key={project.slug}
                      onMouseEnter={() => setHoveredIndex(idx)}
                      onMouseLeave={() => setHoveredIndex(null)}
                      onClick={() => setScrollIndex(idx)}
                      onFocus={() => setHoveredIndex(idx)}
                      onBlur={() => setHoveredIndex(null)}
                      tabIndex={0}
                      role="button"
                      aria-pressed={isCurrent}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          setScrollIndex(idx);
                        }
                      }}
                      className="group relative flex cursor-pointer items-center justify-between px-2 py-4 transition-colors focus-visible:outline-1 focus-visible:outline-[#FF7A2F] sm:py-4.5"
                    >
                      <div className="relative z-10 flex max-w-[75%] items-baseline gap-2.5 lg:max-w-[43%]">
                        <span
                          className={cn(
                            "font-heading inline-block text-base leading-[1.35] tracking-tight transition-all duration-200 sm:text-lg lg:text-[20px]",
                            isCurrent
                              ? "font-extrabold text-white ltr:translate-x-1.5 rtl:-translate-x-1.5"
                              : "font-semibold text-zinc-500 group-hover:text-white ltr:group-hover:translate-x-1.5 rtl:group-hover:-translate-x-1.5"
                          )}
                        >
                          {isAr ? project.title.ar : project.title.en}
                        </span>

                        <span
                          className="shrink-0 font-mono text-xs font-bold tabular-nums transition-colors"
                          style={{ color: isCurrent ? accent : "#71717A" }}
                        >
                          {indexTag}
                        </span>
                      </div>

                      <Link
                        href={localeHref(`/solutions/${project.slug}`, locale)}
                        onClick={(e) => e.stopPropagation()}
                        aria-label={isAr ? project.title.ar : project.title.en}
                        className="relative z-10 flex shrink-0 items-center gap-1 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-semibold text-zinc-300 transition-colors hover:border-[#FF7A2F] hover:text-white"
                      >
                        <span className="hidden sm:inline">{isAr ? "عرض" : "Open"}</span>
                        <ArrowUpRight className="size-3.5" />
                      </Link>
                    </div>
                  );
                })}
              </nav>

              <div className="mt-1 flex flex-col items-start justify-between gap-4 border-t border-white/12 pt-5 sm:flex-row sm:items-center">
                <span className="text-xs text-zinc-400 sm:text-sm">
                  {isAr
                    ? "هل تريد استعراض كل تفاصيل البنية البرمجية والمشاريع؟"
                    : "Want full architectural diagrams across all case studies?"}
                </span>
                <Link
                  href={localeHref("/solutions", locale)}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-[#FF9A5C] hover:underline sm:text-sm"
                >
                  <span>{isAr ? "تصفح مكتبة الحلول الكاملة" : "Browse Complete Solutions Catalog"}</span>
                  <ArrowUpRight className="size-3.5" />
                </Link>
              </div>

              {/* DESKTOP FLOATING TITANIUM OLED MOCKUP — Scroll-glides along clear middle lane */}
              {currentProject && (
                <motion.div
                  className={cn("pointer-events-none absolute z-20 hidden lg:block", isAr ? "left-24" : "right-24")}
                  initial={false}
                  animate={{
                    top: `${Math.min(currentIndex * 54 + 6, (SOLUTIONS_CATALOG.length - 1) * 54 - 24)}px`,
                    rotate: isAr ? (currentIndex % 2 === 0 ? 1.8 : -1.2) : currentIndex % 2 === 0 ? -1.8 : 1.2,
                  }}
                  transition={{
                    type: "spring",
                    stiffness: 300,
                    damping: 26,
                  }}
                >
                  <FloatingDeviceMockup
                    project={currentProject}
                    isAr={isAr}
                    href={localeHref(`/solutions/${currentProject.slug}`, locale)}
                  />
                </motion.div>
              )}

              {/* MOBILE / TABLET INLINE ACTIVE PREVIEW */}
              {currentProject && (
                <div className="mt-8 border-t border-white/12 pt-6 lg:hidden">
                  <div className="mb-3 flex items-center justify-between px-1">
                    <span className="font-mono text-xs font-semibold tracking-wider text-zinc-400 uppercase">
                      {isAr ? "معاينة النظام المختار" : "ACTIVE PREVIEW"}
                    </span>
                    <span className="text-xs font-bold text-[#FF9A5C]">(0{currentIndex + 1})</span>
                  </div>
                  <FloatingDeviceMockup
                    project={currentProject}
                    isAr={isAr}
                    href={localeHref(`/solutions/${currentProject.slug}`, locale)}
                    className="w-full max-w-full"
                  />
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

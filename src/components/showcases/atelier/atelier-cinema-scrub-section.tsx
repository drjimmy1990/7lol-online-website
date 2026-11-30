"use client";

import * as React from "react";
import { motion, useMotionValueEvent, useReducedMotion, useScroll } from "motion/react";
import { Film, Pause, Play, Sparkles, Volume2, X } from "lucide-react";
import { useLanguage } from "@/components/providers/app-providers";
import { AtelierBorderBeam } from "@/components/showcases/atelier/atelier-border-beam";
import { ATELIER_CINEMA_MEDIA } from "@/lib/hyperframes-media";
import { cn } from "@/lib/utils";

/* ============================================================================
 * TRACK 1 — APPLE / LINEAR-STYLE SCROLL-SCRUBBED HYPERFRAMES CINEMA STAGE
 * Wheel scroll physically scrubs the all-intra HyperFrames 14s master forward
 * and backward frame-by-frame, paired with synchronized bilingual chapter tabs
 * and a full-sound 34s Studio Launch Film theater lightbox.
 * ============================================================================ */

interface CinemaChapter {
  index: string;
  startRatio: number;
  titleAr: string;
  titleEn: string;
  subAr: string;
  subEn: string;
}

const CHAPTERS: CinemaChapter[] = [
  {
    index: "01",
    startRatio: 0.02,
    titleAr: "استقبال واتساب بالعامية",
    titleEn: "WhatsApp Dialect AI",
    subAr: "فهم الرسالة واستخراج الأسعار من SQL في 1.4 ثانية",
    subEn: "Parses natural chat & locks SQL prices in 1.4s",
  },
  {
    index: "02",
    startRatio: 0.27,
    titleAr: "مطبخ وكاشير فوري",
    titleEn: "Kitchen POS < 350ms",
    subAr: "توجيه الطلب للمطبخ وطباعة الفاتورة الحرارية تلقائياً",
    subEn: "Dispatches Kanban ticket & prints thermal receipt",
  },
  {
    index: "03",
    startRatio: 0.52,
    titleAr: "عزل صلاحيات الأرباح",
    titleEn: "Multi-Role RBAC Vault",
    subAr: "صلاحيات الموظفين مفصولة تماماً عن تقارير صافي الربح",
    subEn: "Staff see tickets while owners see live margin",
  },
  {
    index: "04",
    startRatio: 0.77,
    titleAr: "موبايل + منظومة موحّدة",
    titleEn: "Mobile & 7lol Ecosystem",
    subAr: "تحقق فوري من التحويلات وتزامن كامل مع كل القنوات",
    subEn: "Instant payout alerts synced across every portal",
  },
];

export function AtelierCinemaScrubSection() {
  const { locale, dir } = useLanguage();
  const isAr = locale === "ar";
  const reduce = useReducedMotion() ?? false;

  const stageRef = React.useRef<HTMLElement>(null);
  const desktopVideoRef = React.useRef<HTMLVideoElement>(null);
  const mobileVideoRef = React.useRef<HTMLVideoElement>(null);
  const targetProgressRef = React.useRef(0);
  const currentTimeRef = React.useRef(0);

  const [activeChapter, setActiveChapter] = React.useState(0);
  const [scrubPct, setScrubPct] = React.useState(0);
  const [timecode, setTimecode] = React.useState("00:00.0");
  const [mobilePlaying, setMobilePlaying] = React.useState(true);
  const [theaterOpen, setTheaterOpen] = React.useState(false);

  const { scrollYProgress } = useScroll({
    target: stageRef,
    offset: ["start start", "end end"],
  });

  useMotionValueEvent(scrollYProgress, "change", (v) => {
    const clamped = Math.min(0.995, Math.max(0, v));
    targetProgressRef.current = clamped;
    setScrubPct(Math.round(clamped * 100));
    const idx = clamped < 0.25 ? 0 : clamped < 0.5 ? 1 : clamped < 0.75 ? 2 : 3;
    setActiveChapter(idx);
  });

  // Smooth spring-damped rAF video scrub loop on desktop viewports
  React.useEffect(() => {
    if (reduce) return;
    let raf = 0;

    const tick = () => {
      const vid = desktopVideoRef.current;
      if (vid && vid.readyState >= 1 && Number.isFinite(vid.duration) && vid.duration > 0) {
        const target = targetProgressRef.current * (vid.duration - 0.04);
        const diff = target - currentTimeRef.current;
        currentTimeRef.current += diff * 0.22;

        if (Math.abs(vid.currentTime - currentTimeRef.current) > 0.016) {
          vid.currentTime = Math.max(0, Math.min(vid.duration - 0.04, currentTimeRef.current));
        }

        const sec = Math.max(0, currentTimeRef.current);
        const formatted = `00:${sec < 10 ? "0" : ""}${sec.toFixed(1)}`;
        setTimecode((prev) => (prev === formatted ? prev : formatted));
      }
      raf = window.requestAnimationFrame(tick);
    };

    raf = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(raf);
  }, [reduce]);

  // Close Launch Film theater on Escape
  React.useEffect(() => {
    if (!theaterOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setTheaterOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [theaterOpen]);

  const jumpToChapter = (ratio: number) => {
    const el = stageRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const top = window.scrollY + rect.top;
    const maxScroll = Math.max(1, el.offsetHeight - window.innerHeight);
    window.scrollTo({ top: top + maxScroll * ratio, behavior: "smooth" });
  };

  const toggleMobilePlayback = () => {
    const vid = mobileVideoRef.current;
    if (!vid) return;
    if (vid.paused) {
      void vid.play();
      setMobilePlaying(true);
    } else {
      vid.pause();
      setMobilePlaying(false);
    }
  };

  return (
    <>
      <section
        id="atelier-cinema"
        ref={stageRef}
        dir={dir}
        style={{ overflowX: "clip" }}
        className="relative border-b border-white/10 bg-[#0D0E12] text-white lg:min-h-[245vh]"
      >
        <div className="flex min-h-screen flex-col justify-center py-18 lg:sticky lg:top-0 lg:py-16">
          <div className="mx-auto w-full max-w-7xl px-5 sm:px-8">
            {/* Section Header + Watch Full 34s Studio Film Trigger */}
            <div className="mb-6 flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
              <div className="space-y-2.5">
                <div className="inline-flex items-center gap-2 rounded-full border border-[#FF7A2F]/40 bg-[#FF7A2F]/12 px-3.5 py-1 font-mono text-xs font-bold tracking-wider text-[#FF9A5C]">
                  <Film className="size-3.5" />
                  <span>
                    {isAr
                      ? "عرض سينمائي تفاعلي بالسكرول · HYPERFRAMES"
                      : "SCROLL-SCRUBBED PRODUCT CINEMA · HYPERFRAMES"}
                  </span>
                </div>
                <h2 className="font-heading text-2xl font-extrabold tracking-tight text-white sm:text-4xl">
                  {isAr ? (
                    <>
                      حرّك السكرول وشاهد <span className="text-[#FF7A2F]">رحلة طلب واحد داخل المنظومة.</span>
                    </>
                  ) : (
                    <>
                      Scroll to scrub <span className="text-[#FF7A2F]">one live order across 4 worlds.</span>
                    </>
                  )}
                </h2>
              </div>

              <button
                type="button"
                onClick={() => setTheaterOpen(true)}
                className="inline-flex h-11 shrink-0 cursor-pointer items-center gap-2.5 self-start rounded-full border border-white/15 bg-white/8 px-5 text-xs font-bold text-white backdrop-blur-md transition-all hover:border-[#FF7A2F] hover:bg-[#FF7A2F]/15 sm:text-sm lg:self-auto"
              >
                <span className="flex size-6 items-center justify-center rounded-full bg-[#FF7A2F] text-white">
                  <Play className="size-3 fill-current" />
                </span>
                <span>
                  {isAr ? "شاهد الفيلم الرسمي بالصوت (34 ث)" : "Watch 34s Studio Film (With Sound)"}
                </span>
                <Volume2 className="size-3.5 text-[#10B981]" />
              </button>
            </div>

            {/* Titanium Cinema Stage */}
            <div className="relative overflow-hidden rounded-[28px] border border-white/15 bg-[#12141C] p-2.5 shadow-[0_36px_90px_-24px_rgba(0,0,0,0.8)] sm:p-3.5">
              <AtelierBorderBeam duration={9} />

              {/* Top Telemetry Chrome */}
              <div className="mb-2.5 flex items-center justify-between px-2 font-mono text-[11px] font-bold text-zinc-400">
                <span className="inline-flex items-center gap-2">
                  <span className="size-2 rounded-full bg-[#10B981]" />
                  <span>7LOL CINEMA · 16:9 HYPERFRAMES MASTER</span>
                </span>
                <span dir="ltr" className="hidden items-center gap-3 lg:inline-flex">
                  <span className="text-[#FF9A5C]">{timecode} / 00:14.0</span>
                  <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 text-white">
                    {scrubPct}%
                  </span>
                </span>
              </div>

              {/* Desktop Scrubbed Video Surface */}
              <div className="relative hidden aspect-video w-full overflow-hidden rounded-[20px] bg-[#090B10] lg:block">
                <video
                  ref={desktopVideoRef}
                  src={ATELIER_CINEMA_MEDIA.scrubVideoUrl}
                  poster={ATELIER_CINEMA_MEDIA.scrubPosterUrl}
                  muted
                  playsInline
                  preload="auto"
                  aria-label={isAr ? "عرض سينمائي تفاعلي بالسكرول لرحلة الطلب" : "Scroll-scrubbed 7lol.online product reel"}
                  className="h-full w-full object-cover"
                />

                {/* Bottom Precision Scrub Progress Conduit */}
                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1.5 bg-white/10">
                  <motion.div
                    style={{ scaleX: scrollYProgress, transformOrigin: isAr ? "100% 50%" : "0% 50%" }}
                    className="h-full w-full bg-gradient-to-r from-[#FF7A2F] via-[#FF9A5C] to-[#10B981]"
                  />
                </div>
              </div>

              {/* Mobile / Touch Auto-Looping Video Surface */}
              <div className="relative aspect-video w-full overflow-hidden rounded-[18px] bg-[#090B10] lg:hidden">
                <video
                  ref={mobileVideoRef}
                  src={ATELIER_CINEMA_MEDIA.scrubVideoUrl}
                  poster={ATELIER_CINEMA_MEDIA.scrubPosterUrl}
                  autoPlay={!reduce}
                  loop
                  muted
                  playsInline
                  preload="metadata"
                  className="h-full w-full object-cover"
                />
                <button
                  type="button"
                  onClick={toggleMobilePlayback}
                  aria-label={mobilePlaying ? "Pause reel" : "Play reel"}
                  className="absolute end-3 bottom-3 inline-flex size-10 items-center justify-center rounded-full border border-white/20 bg-[#0D0E12]/80 text-white backdrop-blur-md"
                >
                  {mobilePlaying ? <Pause className="size-4" /> : <Play className="size-4 fill-current" />}
                </button>
              </div>
            </div>

            {/* 4 Synchronized Chapter Pills */}
            <div className="mt-4 grid grid-cols-2 gap-2.5 lg:grid-cols-4">
              {CHAPTERS.map((ch, idx) => {
                const isActive = activeChapter === idx;
                return (
                  <button
                    key={ch.index}
                    type="button"
                    onClick={() => jumpToChapter(ch.startRatio)}
                    className={cn(
                      "cursor-pointer rounded-2xl border p-3.5 text-start transition-all duration-200",
                      isActive
                        ? "border-[#FF7A2F]/60 bg-[#1A1C24] text-white shadow-[0_14px_34px_-16px_rgba(255,122,47,0.45)]"
                        : "border-white/10 bg-white/[0.03] text-zinc-400 hover:border-white/25 hover:text-zinc-200"
                    )}
                  >
                    <div className="flex items-center justify-between font-mono text-[11px] font-bold">
                      <span className={isActive ? "text-[#FF7A2F]" : "text-zinc-500"}>{ch.index}</span>
                      {isActive && <Sparkles className="size-3 text-[#10B981]" />}
                    </div>
                    <p className="mt-1 text-xs font-extrabold text-white sm:text-sm">
                      {isAr ? ch.titleAr : ch.titleEn}
                    </p>
                    <p className="mt-0.5 line-clamp-1 text-[11px] text-zinc-400">
                      {isAr ? ch.subAr : ch.subEn}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Full-Sound 34s Studio Launch Film Lightbox Modal */}
      {theaterOpen && (
        <div
          dir={dir}
          role="dialog"
          aria-modal="true"
          aria-label={isAr ? "الفيلم الرسمي لاستوديو حلول أونلاين" : "7lol.online Official Studio Launch Film"}
          className="fixed inset-0 z-[120] flex items-center justify-center bg-[#090A0E]/92 p-4 backdrop-blur-xl sm:p-8"
          onClick={() => setTheaterOpen(false)}
        >
          <div
            className="relative w-full max-w-5xl overflow-hidden rounded-3xl border border-white/15 bg-[#0D0E12] shadow-[0_36px_120px_rgba(0,0,0,0.85)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/10 px-5 py-3.5">
              <div className="flex items-center gap-2.5 font-mono text-xs font-bold text-zinc-200">
                <Film className="size-4 text-[#FF7A2F]" />
                <span>
                  {isAr
                    ? "7lol.online — الفيلم الرسمي (34 ثانية · بالصوت)"
                    : "7lol.online — Official Launch Film (34s · Sound On)"}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setTheaterOpen(false)}
                aria-label={isAr ? "إغلاق المشغل" : "Close theater"}
                className="inline-flex size-9 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-white/5 text-zinc-300 transition-colors hover:border-[#FF7A2F] hover:text-white"
              >
                <X className="size-4" />
              </button>
            </div>
            <div className="aspect-video w-full bg-black">
              <video
                src={ATELIER_CINEMA_MEDIA.launchFilmUrl}
                poster={ATELIER_CINEMA_MEDIA.launchFilmPosterUrl}
                controls
                autoPlay
                playsInline
                className="h-full w-full"
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
}

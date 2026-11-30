"use client";

import * as React from "react";
import Link from "next/link";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowLeft, ArrowRight, ArrowUp, Globe, MessageCircle, Sparkles } from "lucide-react";
import { useLanguage } from "@/components/providers/app-providers";
import { SITE_BRAND } from "@/data/site-content";
import { localeHref } from "@/lib/seo/config";
import { cn } from "@/lib/utils";

/* ============================================================================
 * PORT OF 21ST.DEV #11714 (Motion Footer by jahed)
 * GSAP ScrollTrigger Curtain Reveal Footer calibrated to 7lol.online Atelier 2.0:
 * Carbon Obsidian (#0D0E12) · Ember (#FF7A2F) · Emerald (#10B981)
 * Includes diagonal architectural marquee, elastic physics MagneticButton pills,
 * giant masked 7LOL.ONLINE watermark, and smooth Back-to-Top trigger.
 * ============================================================================ */

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

const FOOTER_STYLES = `
.atelier-curtain-outer {
  position: relative;
  width: 100%;
}

@media (min-width: 1024px) {
  .atelier-curtain-outer {
    height: 100vh;
    clip-path: polygon(0% 0, 100% 0%, 100% 100%, 0 100%);
  }
}

.atelier-footer-aurora {
  background: radial-gradient(
    circle at 50% 48%,
    rgba(255, 122, 47, 0.2) 0%,
    rgba(16, 185, 129, 0.08) 42%,
    transparent 72%
  );
  animation: atelier-footer-breathe 8s ease-in-out infinite alternate;
}

@keyframes atelier-footer-breathe {
  0% { transform: translate(-50%, -50%) scale(0.96); opacity: 0.72; }
  100% { transform: translate(-50%, -50%) scale(1.08); opacity: 1; }
}

.atelier-footer-grid {
  background-size: 60px 60px;
  background-image:
    linear-gradient(to right, rgba(255, 255, 255, 0.04) 1px, transparent 1px),
    linear-gradient(to bottom, rgba(255, 255, 255, 0.04) 1px, transparent 1px);
  mask-image: linear-gradient(to bottom, transparent, black 28%, black 75%, transparent);
  -webkit-mask-image: linear-gradient(to bottom, transparent, black 28%, black 75%, transparent);
}

@keyframes atelier-footer-marquee {
  from { transform: translate3d(0, 0, 0); }
  to { transform: translate3d(-50%, 0, 0); }
}

.atelier-footer-marquee-track {
  animation: atelier-footer-marquee 38s linear infinite;
}

.atelier-glass-pill {
  background: linear-gradient(145deg, rgba(255, 255, 255, 0.065) 0%, rgba(255, 255, 255, 0.02) 100%);
  border: 1px solid rgba(255, 255, 255, 0.12);
  box-shadow:
    0 12px 32px -12px rgba(0, 0, 0, 0.65),
    inset 0 1px 1px rgba(255, 255, 255, 0.14);
  backdrop-filter: blur(14px);
  -webkit-backdrop-filter: blur(14px);
  transition: border-color 0.25s ease, background 0.25s ease, box-shadow 0.25s ease, color 0.25s ease;
}

.atelier-glass-pill:hover {
  background: linear-gradient(145deg, rgba(255, 122, 47, 0.16) 0%, rgba(255, 255, 255, 0.04) 100%);
  border-color: rgba(255, 122, 47, 0.5);
  box-shadow:
    0 20px 44px -14px rgba(255, 122, 47, 0.35),
    inset 0 1px 1px rgba(255, 255, 255, 0.22);
}

.atelier-giant-wordmark {
  font-size: clamp(4.8rem, 15.5vw, 17rem);
  line-height: 0.8;
  font-weight: 900;
  letter-spacing: -0.055em;
  color: transparent;
  -webkit-text-stroke: 1px rgba(255, 255, 255, 0.085);
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.11) 0%, transparent 72%);
  -webkit-background-clip: text;
  background-clip: text;
}

@media (prefers-reduced-motion: reduce) {
  .atelier-footer-aurora,
  .atelier-footer-marquee-track {
    animation: none !important;
  }
}
`;

function useMagneticEffect(ref: React.RefObject<HTMLElement | null>) {
  React.useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const element = ref.current;
    if (!element) return;

    const ctx = gsap.context(() => {
      const handleMouseMove = (event: MouseEvent) => {
        const rect = element.getBoundingClientRect();
        const x = event.clientX - rect.left - rect.width / 2;
        const y = event.clientY - rect.top - rect.height / 2;

        gsap.to(element, {
          x: x * 0.28,
          y: y * 0.28,
          rotationX: -y * 0.1,
          rotationY: x * 0.1,
          scale: 1.04,
          ease: "power2.out",
          duration: 0.35,
        });
      };

      const handleMouseLeave = () => {
        gsap.to(element, {
          x: 0,
          y: 0,
          rotationX: 0,
          rotationY: 0,
          scale: 1,
          ease: "elastic.out(1, 0.35)",
          duration: 1.1,
        });
      };

      element.addEventListener("mousemove", handleMouseMove);
      element.addEventListener("mouseleave", handleMouseLeave);

      return () => {
        element.removeEventListener("mousemove", handleMouseMove);
        element.removeEventListener("mouseleave", handleMouseLeave);
      };
    }, element);

    return () => ctx.revert();
  }, [ref]);
}

function MagneticLinkPill({
  href,
  children,
  className,
  external,
  onClick,
}: {
  href: string;
  children: React.ReactNode;
  className?: string;
  external?: boolean;
  onClick?: () => void;
}) {
  const ref = React.useRef<HTMLAnchorElement>(null);
  useMagneticEffect(ref);

  if (external) {
    return (
      <a
        ref={ref}
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        onClick={onClick}
        className={cn("inline-flex cursor-pointer items-center justify-center", className)}
      >
        {children}
      </a>
    );
  }

  return (
    <Link
      ref={ref}
      href={href}
      onClick={onClick}
      className={cn("inline-flex cursor-pointer items-center justify-center", className)}
    >
      {children}
    </Link>
  );
}

function MagneticActionButton({
  onClick,
  ariaLabel,
  children,
  className,
}: {
  onClick: () => void;
  ariaLabel: string;
  children: React.ReactNode;
  className?: string;
}) {
  const ref = React.useRef<HTMLButtonElement>(null);
  useMagneticEffect(ref);

  return (
    <button
      ref={ref}
      type="button"
      onClick={onClick}
      aria-label={ariaLabel}
      className={cn("inline-flex cursor-pointer items-center justify-center", className)}
    >
      {children}
    </button>
  );
}

function MarqueeStrip({ isAr }: { isAr: boolean }) {
  const items = isAr
    ? [
        "منصات NEXT.JS مخصصة",
        "وكلاء واتساب بالعامية المصرية",
        "أنظمة كاشير ومطبخ فورية",
        "تطبيقات موبايل iOS & ANDROID",
        "ملكية كاملة للكود والسيرفرات",
        "استقرار 99.9% مع متابعة مستمرة",
      ]
    : [
        "BESPOKE NEXT.JS PLATFORMS",
        "EGYPTIAN DIALECT WHATSAPP AI",
        "REAL-TIME POS & KITCHEN OS",
        "IOS & ANDROID MOBILE APPS",
        "100% CODE & SERVER OWNERSHIP",
        "99.9% UPTIME & DEDICATED SLA",
      ];

  return (
    <div className="flex items-center gap-10 px-6 whitespace-nowrap">
      {items.map((label, idx) => (
        <React.Fragment key={label}>
          <span>{label}</span>
          <span
            aria-hidden="true"
            className={idx % 2 === 0 ? "text-[#FF7A2F]" : "text-[#10B981]"}
          >
            ✦
          </span>
        </React.Fragment>
      ))}
    </div>
  );
}

export function AtelierMotionFooter({
  mode = "production",
}: {
  mode?: "production" | "showcase";
}) {
  const { locale, dir, setLocale } = useLanguage();
  const isAr = locale === "ar";
  const isShowcase = mode === "showcase";
  const l = (path: string) => localeHref(path, locale);

  const wrapperRef = React.useRef<HTMLDivElement>(null);
  const giantTextRef = React.useRef<HTMLDivElement>(null);
  const headingRef = React.useRef<HTMLDivElement>(null);
  const linksRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    if (typeof window === "undefined" || !wrapperRef.current) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const ctx = gsap.context(() => {
      if (giantTextRef.current) {
        gsap.fromTo(
          giantTextRef.current,
          { y: "7vh", scale: 0.9, opacity: 0.2 },
          {
            y: "0vh",
            scale: 1,
            opacity: 1,
            ease: "power1.out",
            scrollTrigger: {
              trigger: wrapperRef.current,
              start: "top 88%",
              end: "bottom bottom",
              scrub: 1,
            },
          }
        );
      }

      const targets = [headingRef.current, linksRef.current].filter(Boolean);
      if (targets.length) {
        gsap.fromTo(
          targets,
          { y: 36, opacity: 0.25 },
          {
            y: 0,
            opacity: 1,
            stagger: 0.12,
            ease: "power2.out",
            scrollTrigger: {
              trigger: wrapperRef.current,
              start: "top 75%",
              end: "bottom bottom",
              scrub: 1,
            },
          }
        );
      }
    }, wrapperRef);

    return () => ctx.revert();
  }, []);

  const whatsappUrl = `https://wa.me/${SITE_BRAND.whatsappPhone.replace(/\D/g, "")}`;
  const targetLocale: "ar" | "en" = isAr ? "en" : "ar";
  const switchHref = isShowcase
    ? targetLocale === "en"
      ? "/en/showcases/atelier"
      : "/showcases/atelier"
    : targetLocale === "en"
      ? "/en"
      : "/";

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <>
      <style>{FOOTER_STYLES}</style>

      <div id="atelier-footer" ref={wrapperRef} className="atelier-curtain-outer">
        <footer
          dir={dir}
          className="relative flex min-h-[640px] w-full flex-col justify-between overflow-hidden border-t border-white/10 bg-[#0D0E12] text-white lg:fixed lg:bottom-0 lg:left-0 lg:h-screen"
        >
          {/* Ambient Aurora & Architectural Hairline Grid */}
          <div
            aria-hidden="true"
            className="atelier-footer-aurora pointer-events-none absolute top-1/2 left-1/2 z-0 h-[56vh] w-[78vw] rounded-[50%] blur-[90px]"
          />
          <div
            aria-hidden="true"
            className="atelier-footer-grid pointer-events-none absolute inset-0 z-0"
          />

          {/* Giant Masked 7LOL.ONLINE Watermark */}
          <div
            ref={giantTextRef}
            dir="ltr"
            aria-hidden="true"
            className="atelier-giant-wordmark pointer-events-none absolute -bottom-[3vh] left-1/2 z-0 -translate-x-1/2 whitespace-nowrap select-none"
          >
            7LOL.ONLINE
          </div>

          {/* 1. Diagonal Architectural Marquee (clears floating morphing navbar cleanly) */}
          <div
            dir="ltr"
            className="relative z-10 mt-18 w-[108%] -translate-x-[4%] -rotate-[1.4deg] overflow-hidden border-y border-white/10 bg-[#12141B]/85 py-3.5 shadow-2xl backdrop-blur-md lg:mt-22"
          >
            <div className="atelier-footer-marquee-track flex w-max font-mono text-[11px] font-bold tracking-[0.22em] text-zinc-300 uppercase sm:text-xs">
              <MarqueeStrip isAr={isAr} />
              <MarqueeStrip isAr={isAr} />
            </div>
          </div>

          {/* 2. Center Brand Identity & Magnetic Pills */}
          <div className="relative z-10 mx-auto flex w-full max-w-5xl flex-1 flex-col items-center justify-center px-5 py-10 text-center sm:px-8">
            <div ref={headingRef} className="mb-8 space-y-3 sm:mb-10">
              <span className="inline-flex items-center gap-2 rounded-full border border-[#FF7A2F]/35 bg-[#FF7A2F]/12 px-3.5 py-1 font-mono text-[11px] font-bold tracking-widest text-[#FF9A5C] uppercase">
                <Sparkles className="size-3.5" />
                {isAr ? "استوديو حلول أونلاين · القاهرة والشرق الأوسط" : "7LOL.ONLINE STUDIO · CAIRO & MENA"}
              </span>
              <h2 className="font-heading text-4xl font-black tracking-tight text-white sm:text-6xl lg:text-7xl">
                {isAr ? (
                  <>
                    هندسة برمجية <span className="text-[#FF7A2F]">تشتغل لصالحك.</span>
                  </>
                ) : (
                  <>
                    Software engineered <span className="text-[#FF7A2F]">to run your business.</span>
                  </>
                )}
              </h2>
            </div>

            <div ref={linksRef} className="flex w-full flex-col items-center gap-4 sm:gap-5">
              {/* Primary Magnetic Action Pills */}
              <div className="flex flex-wrap items-center justify-center gap-3.5">
                <MagneticLinkPill
                  href={l(isShowcase ? "/start?concept=atelier" : "/start")}
                  className="gap-2.5 rounded-full bg-[#FF7A2F] px-7 py-3.5 text-sm font-extrabold text-white shadow-[0_14px_34px_-10px_rgba(255,122,47,0.75)] hover:bg-[#EA641B] sm:px-8 sm:py-4 sm:text-base"
                >
                  <span>{isAr ? "ابدأ مشروعك المخصص" : "Commission Your System"}</span>
                  {isAr ? <ArrowLeft className="size-4" /> : <ArrowRight className="size-4" />}
                </MagneticLinkPill>

                <MagneticLinkPill
                  href={whatsappUrl}
                  external
                  className="atelier-glass-pill gap-2.5 rounded-full px-7 py-3.5 text-sm font-bold text-white sm:px-8 sm:py-4 sm:text-base"
                >
                  <MessageCircle className="size-4.5 text-[#10B981]" />
                  <span>{isAr ? "تواصل واتساب مباشر" : "Direct WhatsApp"}</span>
                </MagneticLinkPill>
              </div>

              {/* Secondary Studio Navigation Pills */}
              <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1 sm:gap-3">
                <MagneticLinkPill
                  href={l("/solutions")}
                  className="atelier-glass-pill rounded-full px-5 py-2.5 text-xs font-semibold text-zinc-200 hover:text-white sm:text-sm"
                >
                  {isAr ? "الحلول والأنظمة" : "All Solutions"}
                </MagneticLinkPill>
                <MagneticLinkPill
                  href={l("/guides")}
                  className="atelier-glass-pill rounded-full px-5 py-2.5 text-xs font-semibold text-zinc-200 hover:text-white sm:text-sm"
                >
                  {isAr ? "الشروحات الهندسية" : "Engineering Guides"}
                </MagneticLinkPill>
                <MagneticLinkPill
                  href={l("/about")}
                  className="atelier-glass-pill rounded-full px-5 py-2.5 text-xs font-semibold text-zinc-200 hover:text-white sm:text-sm"
                >
                  {isAr ? "عن الاستوديو" : "About Studio"}
                </MagneticLinkPill>
                {isShowcase && (
                  <MagneticLinkPill
                    href={l("/showcases/master")}
                    className="atelier-glass-pill rounded-full px-5 py-2.5 text-xs font-bold text-[#FF9A5C] hover:text-white sm:text-sm"
                  >
                    {isAr ? "★ الماستر المحفوظة" : "★ Saved Master"}
                  </MagneticLinkPill>
                )}
                <MagneticLinkPill
                  href={switchHref}
                  onClick={() => setLocale(targetLocale)}
                  className="atelier-glass-pill gap-1.5 rounded-full px-4 py-2.5 font-mono text-xs font-bold text-zinc-200 hover:text-white"
                >
                  <Globe className="size-3.5 text-[#FF7A2F]" />
                  <span>{isAr ? "English" : "العربية"}</span>
                </MagneticLinkPill>
              </div>
            </div>
          </div>

          {/* 3. Bottom Bar / Trust & Back to Top */}
          <div className="relative z-20 flex w-full flex-col items-center justify-between gap-4 border-t border-white/10 px-6 py-5 sm:flex-row sm:px-12">
            <div className="flex flex-wrap items-center justify-center gap-4 text-xs text-zinc-400">
              <span className="font-mono" dir="ltr">
                © {new Date().getFullYear()} 7lol.online
              </span>
              <span aria-hidden="true" className="text-white/20">
                ·
              </span>
              <Link href={l("/privacy")} className="transition-colors hover:text-white">
                {isAr ? "سياسة الخصوصية" : "Privacy"}
              </Link>
              <Link href={l("/terms")} className="transition-colors hover:text-white">
                {isAr ? "الشروط والأحكام" : "Terms"}
              </Link>
              <a
                href={`mailto:${SITE_BRAND.email}`}
                dir="ltr"
                className="font-mono transition-colors hover:text-[#FF7A2F]"
              >
                {SITE_BRAND.email}
              </a>
            </div>

            <div className="flex items-center gap-3">
              <span className="atelier-glass-pill hidden items-center gap-2 rounded-full px-4 py-1.5 font-mono text-[11px] font-semibold text-zinc-300 md:inline-flex">
                <span className="size-2 rounded-full bg-[#10B981]" />
                {isAr ? "متاحون لمشاريع جديدة" : "Accepting New Builds"}
              </span>

              <MagneticActionButton
                onClick={scrollToTop}
                ariaLabel={isAr ? "العودة للأعلى" : "Back to top"}
                className="atelier-glass-pill group size-11 rounded-full text-zinc-300 hover:text-white"
              >
                <ArrowUp className="size-4.5 transition-transform duration-300 group-hover:-translate-y-1" />
              </MagneticActionButton>
            </div>
          </div>
        </footer>
      </div>
    </>
  );
}

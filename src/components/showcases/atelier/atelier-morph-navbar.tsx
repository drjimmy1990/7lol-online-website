"use client";

import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { ArrowLeft, ArrowRight, Globe, Menu, X } from "lucide-react";
import { useLanguage } from "@/components/providers/app-providers";
import { localeHref } from "@/lib/seo/config";
import { cn } from "@/lib/utils";

/* ============================================================================
 * UNIFIED 7LOL.ONLINE MORPHING SCROLL NAVBAR (21st.dev #27428)
 * Adapts cleanly across:
 *  - variant="home"     (/ and /en): In-page section anchors + site shortcuts
 *  - variant="inner"    (/solutions, /guides, /about, /start, legal): Route links
 *                       + automatic 68px flow spacer + route-preserving AR/EN toggle
 *  - variant="showcase" (/showcases/atelier): Atelier 2.0 preview mode
 * ============================================================================ */

interface AtelierNavLink {
  href: string;
  labelAr: string;
  labelEn: string;
  isAnchor?: boolean;
}

const HOME_SECTION_LINKS: AtelierNavLink[] = [
  { href: "#atelier-bento", labelAr: "القدرات", labelEn: "Capabilities", isAnchor: true },
  { href: "#atelier-cinema", labelAr: "السينما", labelEn: "Cinema", isAnchor: true },
  { href: "#atelier-pipeline", labelAr: "المحاكي", labelEn: "Pipeline", isAnchor: true },
  { href: "#atelier-work", labelAr: "المشاريع", labelEn: "Systems", isAnchor: true },
  { href: "#atelier-process", labelAr: "البناء", labelEn: "Lifecycle", isAnchor: true },
  { href: "#atelier-faq", labelAr: "الأسئلة", labelEn: "FAQ", isAnchor: true },
];

const INNER_ROUTE_LINKS: AtelierNavLink[] = [
  { href: "/", labelAr: "الرئيسية", labelEn: "Home" },
  { href: "/solutions", labelAr: "الحلول والأنظمة", labelEn: "Solutions" },
  { href: "/guides", labelAr: "الشروحات الهندسية", labelEn: "Guides" },
  { href: "/about", labelAr: "عن الاستوديو", labelEn: "About" },
];

const NAVBAR_STYLES = `
.am-progress {
  position: fixed;
  z-index: 102;
  top: 0;
  right: 0;
  left: 0;
  height: 2.5px;
  background: linear-gradient(90deg, #FF7A2F 0%, #FF9A5C 55%, #10B981 100%);
  transform-origin: 0% 50%;
  will-change: transform;
  pointer-events: none;
}

[dir="rtl"] .am-progress {
  transform-origin: 100% 50%;
}

.am-nav {
  position: fixed;
  z-index: 100;
  top: 0;
  right: 0;
  left: 0;
  display: flex;
  justify-content: center;
  padding: 0 20px;
  pointer-events: none;
}

.am-shell {
  pointer-events: auto;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 18px;
  width: 100%;
  max-width: 1280px;
  height: 68px;
  margin-top: 0;
  padding: 0 14px 0 20px;
  border: 1px solid transparent;
  border-radius: 22px;
  background: transparent;
  transition:
    max-width 0.5s cubic-bezier(0.34, 1.28, 0.5, 1),
    height 0.36s cubic-bezier(0.34, 1.18, 0.5, 1),
    margin-top 0.36s ease,
    padding 0.36s ease,
    background-color 0.28s ease,
    border-color 0.28s ease,
    box-shadow 0.38s ease;
}

.am-nav.is-inner-flush .am-shell {
  border-bottom-color: rgba(23, 23, 23, 0.08);
  border-radius: 0 0 20px 20px;
  background: rgba(248, 247, 243, 0.92);
  -webkit-backdrop-filter: saturate(160%) blur(14px);
  backdrop-filter: saturate(160%) blur(14px);
}

.dark .am-nav.is-inner-flush .am-shell {
  border-bottom-color: rgba(255, 255, 255, 0.08);
  background: rgba(13, 14, 18, 0.9);
}

.am-nav.is-floating .am-shell {
  max-width: 1060px;
  height: 58px;
  margin-top: 12px;
  padding: 0 12px 0 18px;
  border-radius: 22px;
  border-color: rgba(23, 23, 23, 0.12);
  background: rgba(248, 247, 243, 0.88);
  -webkit-backdrop-filter: saturate(180%) blur(18px);
  backdrop-filter: saturate(180%) blur(18px);
  box-shadow:
    0 1px 0 rgba(255, 255, 255, 0.72) inset,
    0 18px 46px -22px rgba(13, 14, 18, 0.48);
}

.dark .am-nav.is-floating .am-shell {
  border-color: rgba(255, 255, 255, 0.14);
  background: rgba(19, 21, 28, 0.88);
  box-shadow:
    0 1px 0 rgba(255, 255, 255, 0.08) inset,
    0 18px 46px -22px rgba(0, 0, 0, 0.72);
}

.am-nav.is-compact .am-shell {
  max-width: 580px;
  height: 52px;
}

.am-links {
  display: flex;
  align-items: center;
  gap: 22px;
  max-width: 640px;
  overflow: hidden;
  opacity: 1;
  transition:
    max-width 0.42s cubic-bezier(0.34, 1.18, 0.5, 1),
    opacity 0.24s ease,
    transform 0.28s ease,
    gap 0.32s ease;
}

.am-nav.is-compact .am-links {
  max-width: 0;
  gap: 0;
  opacity: 0;
  transform: translateY(-6px);
  pointer-events: none;
}

.am-link {
  position: relative;
  color: #5C5852;
  font-size: 13.5px;
  font-weight: 600;
  white-space: nowrap;
  padding: 6px 0;
  transition: color 0.16s ease;
}

.dark .am-link {
  color: #A1A1AA;
}

.am-link::after {
  content: "";
  position: absolute;
  right: 0;
  bottom: 0;
  left: 0;
  height: 2px;
  border-radius: 2px;
  background: #FF7A2F;
  transform: scaleX(0);
  transform-origin: 0% 50%;
  transition: transform 0.26s cubic-bezier(0.2, 0.7, 0.2, 1);
}

[dir="rtl"] .am-link::after {
  transform-origin: 100% 50%;
}

.am-link:hover,
.am-link[aria-current="location"],
.am-link[aria-current="page"] {
  color: #171717;
}

.dark .am-link:hover,
.dark .am-link[aria-current="location"],
.dark .am-link[aria-current="page"] {
  color: #F8F7F3;
}

.am-link:hover::after,
.am-link[aria-current="location"]::after,
.am-link[aria-current="page"]::after {
  transform: scaleX(1);
}

@media (max-width: 1024px) {
  .am-links {
    display: none;
  }
  .am-nav.is-floating .am-shell {
    max-width: 720px;
  }
  .am-nav.is-compact .am-shell {
    max-width: 520px;
  }
}

@media (max-width: 560px) {
  .am-nav {
    padding: 0 10px;
  }
  .am-shell,
  .am-nav.is-floating .am-shell,
  .am-nav.is-compact .am-shell {
    gap: 10px;
    height: 58px;
    padding: 0 10px;
  }
  .am-nav.is-floating .am-shell,
  .am-nav.is-compact .am-shell {
    height: 52px;
    margin-top: 8px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .am-nav *,
  .am-shell,
  .am-progress {
    transition-duration: 0.01ms !important;
  }
}
`;

function switchRouteLocale(pathname: string, targetLocale: "ar" | "en"): string {
  const clean = pathname || "/";
  if (targetLocale === "en") {
    if (clean === "/en" || clean.startsWith("/en/")) return clean;
    return clean === "/" ? "/en" : `/en${clean}`;
  }
  if (clean === "/en") return "/";
  if (clean.startsWith("/en/")) return clean.slice(3) || "/";
  return clean;
}

export function AtelierMorphNavbar({
  variant = "home",
}: {
  variant?: "home" | "inner" | "showcase";
}) {
  const pathname = usePathname() || "/";
  const { locale, dir, setLocale } = useLanguage();
  const isAr = locale === "ar";
  const isInner = variant === "inner";
  const isShowcase = variant === "showcase";

  const [atTop, setAtTop] = React.useState(true);
  const [direction, setDirection] = React.useState<"up" | "down">("up");
  const [progress, setProgress] = React.useState(0);
  const [activeAnchor, setActiveAnchor] = React.useState("#atelier-bento");
  const [mobileOpen, setMobileOpen] = React.useState(false);

  React.useEffect(() => {
    let lastY = window.scrollY;
    let frame = 0;

    const update = () => {
      const y = window.scrollY;
      const delta = y - lastY;
      setAtTop(y < 14);
      if (delta > 5) setDirection("down");
      else if (delta < -5) setDirection("up");

      const doc = document.documentElement;
      const max = doc.scrollHeight - doc.clientHeight;
      setProgress(max > 0 ? Math.min(1, Math.max(0, y / max)) : 0);

      if (!isInner) {
        const marker = y + window.innerHeight * 0.36;
        let next = HOME_SECTION_LINKS[0].href;
        for (const link of HOME_SECTION_LINKS) {
          const section = document.getElementById(link.href.slice(1));
          if (section && section.offsetTop <= marker) {
            next = link.href;
          }
        }
        setActiveAnchor(next);
      }

      lastY = y;
      frame = 0;
    };

    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [isInner]);

  const floating = !atTop;
  const compact = floating && direction === "down" && !mobileOpen;

  const targetLocale: "ar" | "en" = isAr ? "en" : "ar";
  const switchHref = switchRouteLocale(pathname, targetLocale);

  const handleJump = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    if (!href.startsWith("#")) return;
    e.preventDefault();
    setMobileOpen(false);
    document.getElementById(href.slice(1))?.scrollIntoView({ behavior: "smooth" });
  };

  const isRouteActive = (baseHref: string) => {
    const localized = localeHref(baseHref, locale);
    if (baseHref === "/") return pathname === localized;
    return pathname === localized || pathname.startsWith(`${localized}/`);
  };

  const links = isInner ? INNER_ROUTE_LINKS : HOME_SECTION_LINKS;
  const ctaHref = isShowcase ? localeHref("/start?concept=atelier", locale) : localeHref("/start", locale);

  return (
    <>
      <style>{NAVBAR_STYLES}</style>

      {/* Top Reading Progress Conduit */}
      <div
        dir={dir}
        className="am-progress"
        style={{ transform: `scaleX(${progress})` }}
        aria-hidden="true"
      />

      <header
        dir={dir}
        className={cn(
          "am-nav",
          isInner && !floating && "is-inner-flush",
          floating && "is-floating",
          compact && "is-compact"
        )}
      >
        <nav
          aria-label={isAr ? "التنقل الرئيسي لحلول أونلاين" : "7lol.online primary navigation"}
          className="am-shell"
        >
          {/* Brand Mark */}
          <Link
            href={localeHref("/", locale)}
            className="flex shrink-0 items-center gap-2.5 text-foreground no-underline transition-transform hover:-translate-y-0.5"
          >
            <Image
              src="/7lol-monogram.webp"
              alt="7lol.online"
              width={32}
              height={32}
              className="size-8 rounded-lg border border-border object-cover shadow-xs"
              priority
            />
            <span className="flex flex-col leading-none">
              <span className="font-heading text-[14px] font-extrabold tracking-tight text-foreground">
                {isAr ? "حلول أونلاين" : "7lol.online"}
              </span>
              <span
                className="mt-0.5 font-mono text-[10px] font-semibold tracking-wider text-[#FF7A2F] uppercase"
                dir="ltr"
              >
                {isShowcase ? "ATELIER 2.0" : "7LOL.ONLINE"}
              </span>
            </span>
          </Link>

          {/* Center Links (anchors on Home/Atelier, routes on Inner pages) */}
          <div className="am-links">
            {links.map((link) =>
              link.isAnchor ? (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={(e) => handleJump(e, link.href)}
                  aria-current={activeAnchor === link.href ? "location" : undefined}
                  className="am-link"
                >
                  {isAr ? link.labelAr : link.labelEn}
                </a>
              ) : (
                <Link
                  key={link.href}
                  href={localeHref(link.href, locale)}
                  aria-current={isRouteActive(link.href) ? "page" : undefined}
                  className="am-link"
                >
                  {isAr ? link.labelAr : link.labelEn}
                </Link>
              )
            )}
          </div>

          {/* Right Actions */}
          <div className="flex shrink-0 items-center gap-2">
            {/* Route-Preserving Locale Switcher */}
            <Link
              href={switchHref}
              onClick={() => setLocale(targetLocale)}
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-border bg-card/90 px-3 text-xs font-bold text-foreground transition-all hover:-translate-y-0.5 hover:border-[#FF7A2F] hover:text-[#FF7A2F]"
              aria-label={isAr ? "Switch to English" : "التحويل للعربية"}
            >
              <Globe className="size-3.5 text-[#FF7A2F]" />
              <span className="font-mono">{isAr ? "EN" : "AR"}</span>
            </Link>

            {/* Solutions quick shortcut on Homepage when expanded */}
            {!isInner && (
              <Link
                href={localeHref("/solutions", locale)}
                className={cn(
                  "hidden h-9 items-center rounded-full border border-border bg-card/90 px-3.5 text-xs font-semibold text-foreground transition-all hover:-translate-y-0.5 hover:border-foreground sm:inline-flex",
                  compact && "sm:hidden"
                )}
              >
                {isAr ? "كل الأنظمة" : "Solutions"}
              </Link>
            )}

            {/* Primary Ember CTA */}
            <Link
              href={ctaHref}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full bg-[#E86115] font-extrabold text-white shadow-[0_10px_24px_-10px_rgba(255,122,47,0.8)] transition-all hover:-translate-y-0.5 hover:bg-[#D1530D]",
                compact ? "h-8.5 px-4 text-xs" : "h-9.5 px-4.5 text-xs sm:text-[13px]"
              )}
            >
              <span>{isAr ? "ابدأ مشروعك" : "Start Project"}</span>
              {isAr ? <ArrowLeft className="size-3.5" /> : <ArrowRight className="size-3.5" />}
            </Link>

            {/* Mobile Drawer Trigger */}
            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label={isAr ? "فتح القائمة" : "Toggle menu"}
              aria-expanded={mobileOpen}
              className="inline-flex size-9 items-center justify-center rounded-full border border-border bg-card text-foreground transition-colors hover:border-[#FF7A2F] lg:hidden"
            >
              {mobileOpen ? <X className="size-4" /> : <Menu className="size-4" />}
            </button>
          </div>
        </nav>
      </header>

      {/* Automatic 68px flow spacer on Inner pages so content never clips under fixed navbar */}
      {isInner && <div aria-hidden="true" className="h-[68px] w-full shrink-0" />}

      {/* Mobile Dropdown Sheet */}
      {mobileOpen && (
        <div
          dir={dir}
          className="fixed inset-x-3 top-18 z-[99] rounded-3xl border border-border bg-background/95 p-5 shadow-[0_24px_60px_-20px_rgba(13,14,18,0.45)] backdrop-blur-xl lg:hidden"
        >
          <div className="grid grid-cols-2 gap-2">
            {links.map((link) =>
              link.isAnchor ? (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={(e) => handleJump(e, link.href)}
                  className={cn(
                    "rounded-xl border px-3.5 py-2.5 text-sm font-bold transition-colors",
                    activeAnchor === link.href
                      ? "border-[#FF7A2F]/40 bg-[#FF7A2F]/10 text-[#FF7A2F]"
                      : "border-border bg-card text-foreground"
                  )}
                >
                  {isAr ? link.labelAr : link.labelEn}
                </a>
              ) : (
                <Link
                  key={link.href}
                  href={localeHref(link.href, locale)}
                  onClick={() => setMobileOpen(false)}
                  className={cn(
                    "rounded-xl border px-3.5 py-2.5 text-sm font-bold transition-colors",
                    isRouteActive(link.href)
                      ? "border-[#FF7A2F]/40 bg-[#FF7A2F]/10 text-[#FF7A2F]"
                      : "border-border bg-card text-foreground"
                  )}
                >
                  {isAr ? link.labelAr : link.labelEn}
                </Link>
              )
            )}
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-border pt-3">
            <Link
              href={localeHref("/solutions", locale)}
              onClick={() => setMobileOpen(false)}
              className="rounded-full border border-border bg-card px-3.5 py-1.5 text-xs font-bold text-foreground"
            >
              {isAr ? "الحلول والأنظمة" : "All Solutions"}
            </Link>
            <Link
              href={localeHref("/guides", locale)}
              onClick={() => setMobileOpen(false)}
              className="rounded-full border border-border bg-card px-3.5 py-1.5 text-xs font-bold text-foreground"
            >
              {isAr ? "الشروحات الهندسية" : "Guides"}
            </Link>
            <Link
              href={localeHref("/about", locale)}
              onClick={() => setMobileOpen(false)}
              className="rounded-full border border-border bg-card px-3.5 py-1.5 text-xs font-bold text-foreground"
            >
              {isAr ? "عن الاستوديو" : "About Studio"}
            </Link>
            {isShowcase && (
              <Link
                href={localeHref("/showcases/master", locale)}
                onClick={() => setMobileOpen(false)}
                className="rounded-full border border-[#FF7A2F]/35 bg-[#FF7A2F]/10 px-3.5 py-1.5 text-xs font-bold text-[#FF7A2F]"
              >
                {isAr ? "★ الماستر المحفوظة" : "★ Saved Master"}
              </Link>
            )}
          </div>
        </div>
      )}
    </>
  );
}

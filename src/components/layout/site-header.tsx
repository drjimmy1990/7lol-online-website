"use client";

import type { CSSProperties } from "react";
import { useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BrandMark } from "@/components/layout/brand-mark";
import { awayHref, NAV_ITEMS, POSTS_LINK } from "@/components/site-nav";
import { initMenu } from "@/components/site-menu";
import "@/components/site-menu.css";

/**
 * Header for the regular pages (start, lab, legal). It mirrors the homepage header and uses the same items
 * (site-nav.ts) and the same menu on phones and tablets (site-menu.js). Links into the homepage and the about
 * page are plain anchors: those use the other root layout, so going there is a full page load anyway, and
 * a Link would only prefetch them for nothing.
 */
const otherLayout = (href: string) => href.startsWith("/#") || href === "/about";
const NAV = NAV_ITEMS.map((i) => ({ k: i.k, label: i.label, href: awayHref(i) }));

function NavLink({ href, className, current, children }: { href: string; className?: string; current: boolean; children: React.ReactNode }) {
  const props = { className, "aria-current": current ? ("page" as const) : undefined };
  return otherLayout(href) ? (
    <a href={href} {...props}>
      {children}
    </a>
  ) : (
    <Link href={href} {...props}>
      {children}
    </Link>
  );
}

export function SiteHeader() {
  const pathname = usePathname() || "/";
  const hidden = pathname.startsWith("/admin");
  const reset = useRef<() => void>(() => {});

  useEffect(() => {
    if (hidden) return;
    const offs: (() => void)[] = [];
    const on = (el: EventTarget, ev: string, fn: (e: never) => void, opts?: boolean | AddEventListenerOptions) => {
      el.addEventListener(ev, fn as EventListener, opts);
      offs.push(() => el.removeEventListener(ev, fn as EventListener, opts));
    };
    reset.current = initMenu({ on, lenis: null });
    return () => {
      reset.current();
      reset.current = () => {};
      offs.forEach((off) => off());
    };
  }, [hidden]);

  // a page change (the browser's back button, say) never leaves the menu open over the new page
  useEffect(() => {
    reset.current();
  }, [pathname]);

  if (hidden) return null;
  const isCurrent = (href: string) => !otherLayout(href) && (pathname === href || pathname.startsWith(`${href}/`));

  return (
    <>
      <header className="hdr solid site-hdr">
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- "/" has its own root layout: a full page load, not a client navigation */}
        <a className="brand" href="/" aria-label="حلول أونلاين — الرئيسية">
          <BrandMark />
          <span>حلول أونلاين</span>
        </a>
        <nav className="nav" aria-label="القائمة الرئيسية">
          {NAV.map((item) => (
            <NavLink key={item.k} href={item.href} current={isCurrent(item.href)}>
              {item.label}
            </NavLink>
          ))}
        </nav>
        <div className="hdr-cta">
          <NavLink href={POSTS_LINK.page} className="hdr-posts" current={isCurrent(POSTS_LINK.page)}>
            {POSTS_LINK.label}
          </NavLink>
          <Link className="pill" href="/start">
            ابدأ مشروعك
          </Link>
          <button className="mbtn" type="button" aria-expanded="false" aria-controls="mnav" aria-label="القائمة">
            <i />
            <i />
          </button>
        </div>
      </header>
      <div className="mnav" id="mnav" inert data-lenis-prevent>
        <nav aria-label="القائمة">
          <ol>
            {NAV.map((item, n) => {
              const current = isCurrent(item.href);
              return (
                <li key={item.k} style={{ "--i": n } as CSSProperties}>
                  <NavLink href={item.href} className={current ? "on" : undefined} current={current}>
                    <b>{String(n + 1).padStart(2, "0")}</b>
                    <span>{item.label}</span>
                    <i aria-hidden="true">←</i>
                  </NavLink>
                </li>
              );
            })}
          </ol>
        </nav>
        <Link className="pill mnav-cta" style={{ "--i": NAV.length } as CSSProperties} href="/start">
          ابدأ مشروعك <span aria-hidden="true">←</span>
        </Link>
      </div>
    </>
  );
}

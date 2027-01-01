"use client";

import type { CSSProperties } from "react";
import { useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BrandMark } from "@/components/layout/brand-mark";
import { HEADER_CTA, NAV_ITEMS } from "@/components/site-nav";
import { productShelfHTML } from "@/components/products/product-html";
import { initMenu } from "@/components/menu-sheet";
import "@/components/site-chrome.css";
import "@/components/products/products.css";

/**
 * Header for the regular pages (start, lab, legal): the same markup, items (site-nav.ts), styles (site-chrome.css) and
 * menu (menu-sheet.js) as siteHeaderHTML(). Above it sits the shelf with the products. The office, the guide, the
 * encyclopedia and «شغلنا» are plain anchors: those are finished documents or another root layout, so going there is a full page load
 * anyway, and a Link would only prefetch them for nothing.
 */
const otherLayout = (href: string) => ["/office", "/guide", "/agents", "/work"].includes(href);
const NAV = NAV_ITEMS;

function NavLink({ href, current, children }: { href: string; current: boolean; children: React.ReactNode }) {
  const props = { "aria-current": current ? ("page" as const) : undefined };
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
      <div dangerouslySetInnerHTML={{ __html: productShelfHTML(pathname) }} />
      <header className="hdr solid">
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
          {/* a full page load on purpose: the visitors count reads ?from=header from the server's log, and a Link's move inside the site never reaches it */}
          <a className="pill" href={HEADER_CTA.href}>
            {HEADER_CTA.label}
          </a>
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
                  <NavLink href={item.href} current={current}>
                    <b>{String(n + 1).padStart(2, "0")}</b>
                    <span>{item.label}</span>
                    <i aria-hidden="true">←</i>
                  </NavLink>
                </li>
              );
            })}
          </ol>
        </nav>
        <a className="pill mnav-cta" style={{ "--i": NAV.length } as CSSProperties} href={HEADER_CTA.href}>
          {HEADER_CTA.label} <span aria-hidden="true">←</span>
        </a>
      </div>
    </>
  );
}

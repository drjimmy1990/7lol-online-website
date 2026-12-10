"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BrandMark } from "@/components/layout/brand-mark";

/**
 * Header for the regular pages (about, start, lab, legal). It mirrors the homepage header;
 * links into the homepage are plain anchors because "/" uses its own root layout.
 */
const NAV = [
  { href: "/#act-work", label: "الشغل", home: true },
  { href: "/#act-stack", label: "العدّة", home: true },
  { href: "/lab", label: "المعمل" },
  { href: "/about", label: "عننا" },
  { href: "/#act-start", label: "تواصل", home: true },
];

export function SiteHeader() {
  const pathname = usePathname() || "/";
  if (pathname.startsWith("/admin")) return null;

  return (
    <header className="hdr solid site-hdr">
      <a className="brand" href="/" aria-label="حلول أونلاين — الرئيسية">
        <BrandMark />
        <span>حلول أونلاين</span>
      </a>
      <nav className="nav" aria-label="القائمة الرئيسية">
        {NAV.map((item) => {
          const current = !item.home && (pathname === item.href || pathname.startsWith(`${item.href}/`));
          return item.home ? (
            <a key={item.href} href={item.href}>
              {item.label}
            </a>
          ) : (
            <Link key={item.href} href={item.href} aria-current={current ? "page" : undefined}>
              {item.label}
            </Link>
          );
        })}
      </nav>
      <div className="hdr-cta">
        <Link className="pill" href="/start">
          ابدأ مشروعك
        </Link>
      </div>
    </header>
  );
}

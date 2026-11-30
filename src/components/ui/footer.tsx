"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { useLanguage } from "@/components/providers/app-providers";
import { SITE_BRAND } from "@/data/site-content";
import { pickText } from "@/lib/i18n/types";
import { localeHref } from "@/lib/seo/config";

/**
 * Adapted from 21st.dev #5952 (Structured Architectural Grid Footer by shaban)
 * Strictly zero gradients, zero placeholder social root links, evergreen hub links + legal trust links.
 */
export function SiteFooter() {
  const pathname = usePathname();
  const { locale, dir } = useLanguage();
  const l = (path: string) => localeHref(path, locale);

  const isCurtainShowcase =
    pathname === "/" ||
    pathname === "/en" ||
    pathname?.startsWith("/showcases/architect") ||
    pathname?.startsWith("/showcases/cinema") ||
    pathname?.startsWith("/showcases/lab") ||
    pathname?.startsWith("/showcases/atelier") ||
    pathname?.startsWith("/en/showcases/architect") ||
    pathname?.startsWith("/en/showcases/cinema") ||
    pathname?.startsWith("/en/showcases/lab") ||
    pathname?.startsWith("/en/showcases/atelier");

  if (isCurtainShowcase) {
    return null;
  }

  const columns =
    locale === "ar"
      ? [
          {
            top: { label: "استعرض الأنظمة", href: l("/solutions"), external: false },
            title: "الحلول والأنظمة",
            links: [
              { label: "نظام المطاعم والكاشير", href: l("/solutions/restaurant-pos-kitchen-os") },
              { label: "بوت واتساب بالعامية المصرية", href: l("/solutions/whatsapp-dialect-order-bot") },
              { label: "متجر إلكتروني ذكي", href: l("/solutions/smart-ai-ecommerce-storefront") },
              { label: "تطبيق موبايل للتجار", href: l("/solutions/merchant-companion-mobile-app") },
              { label: "محرك RAG ووكلاء AI", href: l("/solutions/production-ai-agent-pipeline") },
            ],
          },
          {
            top: { label: "تصفح الشروحات", href: l("/guides"), external: false },
            title: "مركز الشروحات والأدلة",
            links: [
              { label: "جميع الشروحات الهندسية", href: l("/guides") },
              { label: "بناء بوت واتساب ذكي", href: l("/guides/whatsapp-ai-bot-egyptian-arabic-blueprint") },
              { label: "سيستم مخصص مقابل SaaS", href: l("/guides/custom-system-vs-saas-spreadsheets") },
              { label: "أنظمة RAG بدون هلوسة", href: l("/guides/production-rag-tool-calling-architecture") },
              { label: "خلاصة RSS للمقالات", href: "/feed.xml" },
            ],
          },
          {
            top: { label: "عن حلول أونلاين", href: l("/about"), external: false },
            title: "استوديو حلول أونلاين",
            links: [
              { label: "الرئيسية", href: l("/") },
              { label: "عن الاستوديو والمعايير", href: l("/about") },
              { label: "حدّد نطاق مشروعك", href: l("/start") },
              { label: "English Version (/en)", href: "/en" },
            ],
          },
          {
            top: { label: "ابدأ مشروعك", href: l("/start"), external: false },
            title: "التواصل والسياسات",
            links: [
              { label: SITE_BRAND.email, href: `mailto:${SITE_BRAND.email}` },
              { label: "سياسة الخصوصية", href: l("/privacy") },
              { label: "الشروط والأحكام", href: l("/terms") },
              ...SITE_BRAND.socials.map((s) => ({ label: s.name, href: s.href })),
            ],
          },
        ]
      : [
          {
            top: { label: "Explore Systems", href: l("/solutions"), external: false },
            title: "Production Solutions",
            links: [
              { label: "Restaurant POS & Kitchen OS", href: l("/solutions/restaurant-pos-kitchen-os") },
              { label: "WhatsApp Dialect AI Bot", href: l("/solutions/whatsapp-dialect-order-bot") },
              { label: "Smart AI E-Commerce", href: l("/solutions/smart-ai-ecommerce-storefront") },
              { label: "Merchant Mobile App", href: l("/solutions/merchant-companion-mobile-app") },
              { label: "Production RAG Pipeline", href: l("/solutions/production-ai-agent-pipeline") },
            ],
          },
          {
            top: { label: "Read All Guides", href: l("/guides"), external: false },
            title: "Engineering Guides",
            links: [
              { label: "All Technical Playbooks", href: l("/guides") },
              { label: "WhatsApp AI Order Bot", href: l("/guides/whatsapp-ai-bot-egyptian-arabic-blueprint") },
              { label: "Custom System vs SaaS", href: l("/guides/custom-system-vs-saas-spreadsheets") },
              { label: "Production RAG Architecture", href: l("/guides/production-rag-tool-calling-architecture") },
              { label: "RSS Feed (/feed.xml)", href: "/feed.xml" },
            ],
          },
          {
            top: { label: "About 7lol.online", href: l("/about"), external: false },
            title: "7lol.online Studio",
            links: [
              { label: "Home", href: l("/") },
              { label: "About & Engineering Standards", href: l("/about") },
              { label: "Scope Your Project", href: l("/start") },
              { label: "النسخة العربية", href: "/" },
            ],
          },
          {
            top: { label: "Start a Project", href: l("/start"), external: false },
            title: "Contact & Trust",
            links: [
              { label: SITE_BRAND.email, href: `mailto:${SITE_BRAND.email}` },
              { label: "Privacy Policy", href: l("/privacy") },
              { label: "Terms of Service", href: l("/terms") },
              ...SITE_BRAND.socials.map((s) => ({ label: s.name, href: s.href })),
            ],
          },
        ];

  return (
    <footer
      dir={dir}
      className="relative overflow-hidden border-t border-white/10 bg-[#0D0E12] text-zinc-200"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-1/2 h-40 w-[560px] -translate-x-1/2 rounded-full blur-[110px]"
        style={{ background: "radial-gradient(circle, rgba(255,122,47,0.14) 0%, transparent 72%)" }}
      />

      <div className="relative z-10 mx-auto max-w-6xl px-6">
        <div className="grid grid-cols-1 border-x border-white/10 md:grid-cols-4 md:divide-x md:divide-white/10 rtl:md:divide-x-reverse">
          {columns.map((col) => (
            <div key={col.title} className="flex flex-col">
              <Link
                href={col.top.href}
                className="flex items-center justify-between border-b border-white/10 px-4 py-3.5 text-sm font-bold text-white transition-colors hover:bg-white/[0.04] hover:text-[#FF9A5C]"
              >
                <span>{col.top.label}</span>
                <ArrowRight className="size-4 text-[#FF7A2F] rtl:rotate-180" />
              </Link>
              <div className="p-4">
                <h3 className="mb-3 font-mono text-[11px] font-bold tracking-wider text-zinc-400 uppercase">
                  {col.title}
                </h3>
                <ul className="space-y-2.5">
                  {col.links.map((item) => {
                    const isExternal = item.href.startsWith("http");
                    const isMail = item.href.startsWith("mailto:");
                    const isFeed = item.href.endsWith(".xml");
                    return (
                      <li key={`${col.title}-${item.label}`}>
                        {isExternal || isMail || isFeed ? (
                          <a
                            href={item.href}
                            target={isExternal ? "_blank" : undefined}
                            rel={isExternal ? "noopener noreferrer" : undefined}
                            className="text-xs text-zinc-400 transition-colors hover:text-[#FF9A5C]"
                          >
                            {item.label}
                          </a>
                        ) : (
                          <Link
                            href={item.href}
                            className="text-xs text-zinc-400 transition-colors hover:text-white"
                          >
                            {item.label}
                          </Link>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="relative z-10 border-t border-white/10 py-5">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-6 text-xs text-zinc-400 sm:flex-row">
          <p>
            © 2026{" "}
            {locale === "ar"
              ? "حلول أونلاين (7lol.online) — جميع الحقوق محفوظة."
              : "7lol.online — All rights reserved."}
          </p>
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 font-mono text-[11px] text-zinc-300">
              <span className="size-1.5 rounded-full bg-[#10B981]" />
              {locale === "ar" ? "متاحون لمشاريع جديدة" : "Accepting New Builds"}
            </span>
            <p className="font-mono text-zinc-500" dir="ltr">
              7LOL.ONLINE · {pickText(SITE_BRAND.location, "en")}
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}

export default SiteFooter;

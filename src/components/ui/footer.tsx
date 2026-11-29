"use client";

import Link from "next/link";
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
  const { locale, dir } = useLanguage();
  const l = (path: string) => localeHref(path, locale);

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
    <footer dir={dir} className="border-t border-border bg-background text-foreground">
      <div className="mx-auto max-w-6xl px-6">
        <div className="grid grid-cols-1 border-x border-border md:grid-cols-4 md:divide-x md:divide-border rtl:md:divide-x-reverse">
          {columns.map((col) => (
            <div key={col.title} className="flex flex-col">
              <Link
                href={col.top.href}
                className="flex items-center justify-between border-b border-border px-4 py-3 text-sm font-medium text-foreground transition-colors hover:bg-accent"
              >
                <span>{col.top.label}</span>
                <ArrowRight className="size-4 text-muted-foreground rtl:rotate-180" />
              </Link>
              <div className="p-4">
                <h3 className="mb-3 font-mono text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                  {col.title}
                </h3>
                <ul className="space-y-2">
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
                            className="text-xs text-muted-foreground transition-colors hover:text-foreground"
                          >
                            {item.label}
                          </a>
                        ) : (
                          <Link
                            href={item.href}
                            className="text-xs text-muted-foreground transition-colors hover:text-foreground"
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

      <div className="border-t border-border py-4">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-6 text-xs text-muted-foreground sm:flex-row">
          <p>
            © 2026{" "}
            {locale === "ar"
              ? "حلول أونلاين (7lol.online) — جميع الحقوق محفوظة."
              : "7lol.online — All rights reserved."}
          </p>
          <p className="font-mono" dir="ltr">
            7LOL.ONLINE · {pickText(SITE_BRAND.location, "en")}
          </p>
        </div>
      </div>
    </footer>
  );
}

export default SiteFooter;

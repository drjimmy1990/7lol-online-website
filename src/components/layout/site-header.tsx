"use client";

import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import {
  BookOpen,
  Compass,
  Layers,
  Moon,
  Rocket,
  Sun,
} from "lucide-react";
import { NavBar } from "@/components/ui/navbar";
import { CommandMenu, type CommandItem } from "@/components/ui/command-menu";
import { AtelierMorphNavbar } from "@/components/showcases/atelier/atelier-morph-navbar";
import { useLanguage } from "@/components/providers/app-providers";
import { GUIDES_CATALOG, NAV_ITEMS, SOLUTIONS_CATALOG } from "@/data/site-content";
import { POST_CATEGORY_LABELS, type PostCategory } from "@/lib/cms/types";
import { localeHref } from "@/lib/seo/config";
import { pickText } from "@/lib/i18n/types";

interface CatalogSnapshot {
  posts: { slug: string; category: PostCategory; titleAr: string; titleEn: string }[];
  solutions: {
    slug: string;
    pillar: string;
    badgeAr: string;
    badgeEn: string;
    titleAr: string;
    titleEn: string;
    stack: string[];
  }[];
}

export function SiteHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const { locale, dir, setLocale } = useLanguage();
  const { resolvedTheme, setTheme } = useTheme();
  const [liveCatalog, setLiveCatalog] = React.useState<CatalogSnapshot | null>(null);

  const mounted = React.useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );

  const isHomeOrAtelier =
    pathname === "/" ||
    pathname === "/en" ||
    pathname === "/showcases/atelier" ||
    pathname === "/en/showcases/atelier";

  const isLegacyChromeRoute =
    pathname.startsWith("/admin") ||
    pathname === "/showcases" ||
    pathname === "/en/showcases" ||
    pathname.startsWith("/showcases/master") ||
    pathname.startsWith("/en/showcases/master") ||
    pathname.startsWith("/showcases/architect") ||
    pathname.startsWith("/en/showcases/architect") ||
    pathname.startsWith("/showcases/cinema") ||
    pathname.startsWith("/en/showcases/cinema") ||
    pathname.startsWith("/showcases/lab") ||
    pathname.startsWith("/en/showcases/lab");

  const useUnifiedInnerNav = !isHomeOrAtelier && !isLegacyChromeRoute;

  React.useEffect(() => {
    if (!isLegacyChromeRoute) return;
    let active = true;
    fetch("/api/public/catalog")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: CatalogSnapshot | null) => {
        if (active && data && Array.isArray(data.posts) && Array.isArray(data.solutions)) {
          setLiveCatalog(data);
        }
      })
      .catch(() => {
        // Keep static seed catalog fallback
      });
    return () => {
      active = false;
    };
  }, [pathname, isLegacyChromeRoute]);

  const isDark = mounted && resolvedTheme === "dark";

  const commandItems = React.useMemo<CommandItem[]>(() => {
    const solutionItems: CommandItem[] = liveCatalog
      ? liveCatalog.solutions.map((s) => ({
          id: `sol-${s.slug}`,
          type: "solutions",
          label: locale === "ar" ? s.titleAr : s.titleEn,
          description: locale === "ar" ? s.badgeAr : s.badgeEn,
          keywords: [s.pillar, ...s.stack, s.titleAr, s.titleEn],
          icon: <Layers className="size-4" />,
          onSelect: () => router.push(localeHref(`/solutions/${s.slug}`, locale)),
        }))
      : SOLUTIONS_CATALOG.map((s) => ({
          id: `sol-${s.slug}`,
          type: "solutions",
          label: pickText(s.title, locale),
          description: pickText(s.badge, locale),
          keywords: [s.pillar, ...s.stack, s.title.ar, s.title.en],
          icon: <Layers className="size-4" />,
          onSelect: () => router.push(localeHref(`/solutions/${s.slug}`, locale)),
        }));

    const guideItems: CommandItem[] = liveCatalog
      ? liveCatalog.posts.map((g) => ({
          id: `guide-${g.slug}`,
          type: "guides",
          label: locale === "ar" ? g.titleAr : g.titleEn,
          description: POST_CATEGORY_LABELS[g.category]?.[locale] ?? g.category,
          keywords: [g.category, g.titleAr, g.titleEn],
          icon: <BookOpen className="size-4" />,
          onSelect: () => router.push(localeHref(`/guides/${g.slug}`, locale)),
        }))
      : GUIDES_CATALOG.map((g) => ({
          id: `guide-${g.slug}`,
          type: "guides",
          label: pickText(g.title, locale),
          description: pickText(g.categoryLabel, locale),
          keywords: [g.category, g.title.ar, g.title.en],
          icon: <BookOpen className="size-4" />,
          onSelect: () => router.push(localeHref(`/guides/${g.slug}`, locale)),
        }));

    const quickItems: CommandItem[] = [
      {
        id: "action-start",
        type: "actions",
        label: locale === "ar" ? "حدّد نطاق مشروعك الآن" : "Scope a new project",
        description: locale === "ar" ? "نموذج تفاعلي سريع" : "Interactive 5-step brief",
        icon: <Rocket className="size-4" />,
        onSelect: () => router.push(localeHref("/start", locale)),
      },
      {
        id: "action-theme",
        type: "actions",
        label:
          locale === "ar"
            ? isDark
              ? "التبديل إلى الوضع النهاري (Light)"
              : "التبديل إلى الوضع الليلي (Dark)"
            : isDark
              ? "Switch to Light Mode"
              : "Switch to Dark Mode",
        icon: isDark ? <Sun className="size-4" /> : <Moon className="size-4" />,
        onSelect: () => setTheme(isDark ? "light" : "dark"),
      },
      {
        id: "action-lang",
        type: "actions",
        label: locale === "ar" ? "Switch Language to English (/en)" : "التبديل إلى اللغة العربية",
        icon: <Compass className="size-4" />,
        onSelect: () => setLocale(locale === "ar" ? "en" : "ar"),
      },
    ];

    return [...quickItems, ...solutionItems, ...guideItems];
  }, [locale, isDark, router, setTheme, setLocale, liveCatalog]);

  const commandFilters =
    locale === "ar"
      ? [
          { id: "actions", label: "إجراءات" },
          { id: "solutions", label: "الحلول" },
          { id: "guides", label: "الشروحات" },
        ]
      : [
          { id: "actions", label: "Actions" },
          { id: "solutions", label: "Solutions" },
          { id: "guides", label: "Guides" },
        ];

  const themeToggle = (
    <button
      type="button"
      onClick={() => setTheme(isDark ? "light" : "dark")}
      aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
      className="inline-flex size-9 cursor-pointer items-center justify-center rounded-md border border-border bg-background text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
    >
      {isDark ? <Sun className="size-4" /> : <Moon className="size-4" />}
    </button>
  );

  const cmdLabels =
    locale === "ar"
      ? {
          dialog: "البحث السريع في حلول أونلاين",
          esc: "Esc",
          all: "الكل",
          empty: "لا توجد نتائج لـ «{query}»",
          emptyHint: "جرّب كلمة أخرى مثل واتساب أو مطعم أو موبايل.",
          showAll: "عرض جميع النتائج ({count})",
          navigate: "تنقّل",
          select: "فتح",
          result: "نتيجة",
          results: "نتائج",
        }
      : undefined;

  const activeNavHref = pathname.startsWith("/en/guides/")
    ? "/en/guides"
    : pathname.startsWith("/guides/")
      ? "/guides"
      : pathname.startsWith("/en/solutions/")
        ? "/en/solutions"
        : pathname.startsWith("/solutions/")
          ? "/solutions"
          : pathname;

  if (isHomeOrAtelier) {
    return null;
  }

  if (useUnifiedInnerNav) {
    return <AtelierMorphNavbar variant="inner" />;
  }

  return (
    <NavBar
      dir={dir}
      linkComponent={Link}
      activeHref={activeNavHref}
      logo={
        <Link href={localeHref("/", locale)} className="flex items-center gap-2.5 no-underline">
          <Image
            src="/7lol-monogram.webp"
            alt="7lol.online"
            width={30}
            height={30}
            className="size-7.5 rounded-md border border-border object-cover"
            priority
          />
          <span className="flex flex-col leading-none">
            <span className="text-sm font-bold tracking-tight text-foreground">
              {locale === "ar" ? "حلول أونلاين" : "7lol.online"}
            </span>
            <span className="mt-0.5 font-mono text-[10px] text-muted-foreground" dir="ltr">
              7lol.online
            </span>
          </span>
        </Link>
      }
      links={NAV_ITEMS.map((item) => ({
        href: localeHref(item.href, locale),
        label: pickText(item.label, locale),
      }))}
      locales={[
        { code: "ar", label: "العربية", shortLabel: "AR", rtl: true },
        { code: "en", label: "English", shortLabel: "EN", rtl: false },
      ]}
      value={locale}
      onValueChange={(code) => {
        if (code === "ar" || code === "en") setLocale(code);
      }}
      cta={{
        label: locale === "ar" ? "ابدأ مشروعك" : "Start Project",
        href: localeHref("/start", locale),
      }}
      extraActions={
        <>
          <CommandMenu
            dir={dir}
            items={commandItems}
            filters={commandFilters}
            labels={cmdLabels}
            triggerLabel={locale === "ar" ? "ابحث..." : "Search..."}
            placeholder={
              locale === "ar"
                ? "ابحث في الأنظمة، البوتات، والشروحات..."
                : "Search systems, bots & guides..."
            }
          />
          {themeToggle}
        </>
      }
      mobileExtraActions={
        <>
          <CommandMenu
            dir={dir}
            compactTrigger
            items={commandItems}
            filters={commandFilters}
            labels={cmdLabels}
            placeholder={
              locale === "ar"
                ? "ابحث في الأنظمة، البوتات، والشروحات..."
                : "Search systems, bots & guides..."
            }
          />
          {themeToggle}
        </>
      }
    />
  );
}

export default SiteHeader;

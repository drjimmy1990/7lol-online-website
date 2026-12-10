"use client";

import * as React from "react";
import { usePathname } from "next/navigation";
import { ThemeProvider as NextThemesProvider } from "next-themes";
import type { LocaleCode } from "@/lib/i18n/types";
import { switchLocalePath } from "@/lib/seo/config";

interface LanguageContextValue {
  locale: LocaleCode;
  dir: "rtl" | "ltr";
  isRtl: boolean;
  setLocale: (next: LocaleCode) => void;
  toggleLocale: () => void;
}

const LanguageContext = React.createContext<LanguageContextValue | null>(null);

export function AppProviders({
  initialLocale = "ar",
  children,
}: {
  initialLocale?: LocaleCode;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const locale: LocaleCode =
    pathname === "/en" || pathname.startsWith("/en/") ? "en" : initialLocale;

  const setLocale = React.useCallback(
    (next: LocaleCode) => {
      if (next === locale) return;
      const target = switchLocalePath(pathname || "/", next);
      if (typeof window !== "undefined") {
        window.location.assign(target);
      }
    },
    [locale, pathname],
  );

  const toggleLocale = React.useCallback(() => {
    setLocale(locale === "ar" ? "en" : "ar");
  }, [locale, setLocale]);

  const value = React.useMemo<LanguageContextValue>(
    () => ({
      locale,
      dir: locale === "ar" ? "rtl" : "ltr",
      isRtl: locale === "ar",
      setLocale,
      toggleLocale,
    }),
    [locale, setLocale, toggleLocale],
  );

  return (
    <NextThemesProvider
      attribute="class"
      defaultTheme="dark"
      forcedTheme="dark"
      enableSystem={false}
      disableTransitionOnChange
    >
      <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>
    </NextThemesProvider>
  );
}

export function useLanguage(): LanguageContextValue {
  const ctx = React.useContext(LanguageContext);
  if (!ctx) {
    throw new Error("useLanguage must be used within AppProviders");
  }
  return ctx;
}

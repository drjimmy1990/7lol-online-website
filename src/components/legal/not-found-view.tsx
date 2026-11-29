import Link from "next/link";
import type { LocaleCode } from "@/lib/i18n/types";
import { localeHref } from "@/lib/seo/config";

export function NotFoundView({ locale }: { locale: LocaleCode }) {
  const isAr = locale === "ar";
  const dir = isAr ? "rtl" : "ltr";

  return (
    <section dir={dir} className="w-full bg-background py-24 text-foreground">
      <div className="mx-auto max-w-xl px-6 text-center space-y-6">
        <span className="inline-block rounded-md border border-border bg-card px-3 py-1 font-mono text-xs font-semibold text-primary">
          HTTP 404
        </span>
        <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          {isAr ? "الصفحة غير موجودة" : "Page Not Found"}
        </h1>
        <p className="text-sm leading-relaxed text-muted-foreground">
          {isAr
            ? "الرابط الذي فتحته قد يكون تغيّر أو غير متاح حالياً. يمكنك العودة للرئيسية أو استعراض الشروحات والحلول."
            : "The URL you requested may have moved or no longer exists. Jump back to our main engineering hubs below."}
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link
            href={localeHref("/", locale)}
            className="inline-flex h-10 items-center rounded-lg bg-primary px-5 text-xs font-semibold text-primary-foreground hover:bg-primary/90"
          >
            {isAr ? "الصفحة الرئيسية" : "Go Home"}
          </Link>
          <Link
            href={localeHref("/guides", locale)}
            className="inline-flex h-10 items-center rounded-lg border border-border bg-card px-4 text-xs font-medium text-foreground hover:bg-accent"
          >
            {isAr ? "الشروحات الهندسية" : "Engineering Guides"}
          </Link>
          <Link
            href={localeHref("/solutions", locale)}
            className="inline-flex h-10 items-center rounded-lg border border-border bg-card px-4 text-xs font-medium text-foreground hover:bg-accent"
          >
            {isAr ? "الحلول والأنظمة" : "Solutions"}
          </Link>
        </div>
      </div>
    </section>
  );
}

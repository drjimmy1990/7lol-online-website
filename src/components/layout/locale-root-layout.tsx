import { Analytics } from "@/components/analytics/analytics";
import { AskWidget } from "@/components/ask/ask-widget";
import { CallMount } from "@/components/call/call-mount";
import { AppProviders } from "@/components/providers/app-providers";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/ui/footer";
import { JsonLd } from "@/components/seo/json-ld";
import type { LocaleCode } from "@/lib/i18n/types";
import { buildGlobalJsonLd } from "@/lib/seo/json-ld";
import { fontVariables } from "@/lib/fonts";
import { whatsappHref } from "@/lib/contact";
import "@/app/globals.css";


export function LocaleRootLayout({
  locale,
  children,
}: {
  locale: LocaleCode;
  children: React.ReactNode;
}) {
  const dir = locale === "ar" ? "rtl" : "ltr";

  return (
    <html
      lang={locale}
      dir={dir}
      suppressHydrationWarning
      className={`${fontVariables} dark h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-background text-foreground">
        <JsonLd data={buildGlobalJsonLd(locale)} />
        <AppProviders initialLocale={locale}>
          <SiteHeader />
          <main className="flex-1">{children}</main>
          <SiteFooter />
          <AskWidget whatsapp={whatsappHref()} />
          <CallMount whatsapp={whatsappHref()} />
          <Analytics />
        </AppProviders>
      </body>
    </html>
  );
}

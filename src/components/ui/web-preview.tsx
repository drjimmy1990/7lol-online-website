"use client";

import * as React from "react";
import {
  CheckCircle2,
  ChevronUp,
  Lock,
  Monitor,
  RotateCw,
  Smartphone,
  SquareTerminal,
  Tablet,
} from "lucide-react";
import { useLanguage } from "@/components/providers/app-providers";
import { cn } from "@/lib/utils";

/**
 * Adapted from 21st.dev #45553 (Web Preview by aadixc0de / chatcn)
 * Flat architectural browser chrome with interactive viewport size switcher (Desktop / Tablet / Mobile)
 * and collapsible live Console drawer showcasing real white-labeled 7lol.online web & system UIs.
 */

type PreviewDevice = "desktop" | "tablet" | "mobile";
type PreviewSystemKey = "pos" | "store" | "portal";

interface LogEntry {
  level: "info" | "log" | "warn";
  time: string;
  source: string;
  message: string;
}

const LOGS: Record<PreviewSystemKey, LogEntry[]> = {
  pos: [
    { level: "info", time: "14:02:11", source: "pos/kitchen.ts:44", message: "Order #482 confirmed via WhatsApp Bot -> Kitchen Kanban" },
    { level: "log", time: "14:02:12", source: "print/escpos.ts:19", message: "Thermal receipt dispatched (Branch 02 · 118ms)" },
    { level: "info", time: "14:02:18", source: "auth/rbac.ts:82", message: "Cashier role restricted from owner P&L endpoint" },
  ],
  store: [
    { level: "info", time: "14:05:01", source: "search/pgvector.ts:31", message: "Semantic query 'كوتشي جري مريح' matched 14 products (42ms)" },
    { level: "log", time: "14:05:04", source: "checkout/atomic.ts:67", message: "Inventory row lock acquired · Idempotency-Key verified" },
    { level: "info", time: "14:05:05", source: "webhooks/shipping.ts:12", message: "AWB shipping label generated and sent to buyer" },
  ],
  portal: [
    { level: "info", time: "14:09:20", source: "db/rls-guard.ts:28", message: "Row-level tenant isolation active (workspace: legal_04)" },
    { level: "log", time: "14:09:22", source: "notify/whatsapp.ts:55", message: "Automated hearing reminder sent 24h before session" },
    { level: "warn", time: "14:09:29", source: "audit/log.ts:14", message: "Document export recorded in immutable audit trail" },
  ],
};

export function WebPreviewShowcase() {
  const { locale, dir } = useLanguage();
  const [device, setDevice] = React.useState<PreviewDevice>("desktop");
  const [system, setSystem] = React.useState<PreviewSystemKey>("pos");
  const [consoleOpen, setConsoleOpen] = React.useState(false);
  const [tick, setTick] = React.useState(0);

  const tabs: { key: PreviewSystemKey; label: string; url: string }[] =
    locale === "ar"
      ? [
          { key: "pos", label: "سيستم مطاعم وكاشير", url: "pos.7lol.online/kitchen" },
          { key: "store", label: "متجر إلكتروني ذكي", url: "store.7lol.online/catalog" },
          { key: "portal", label: "بوابة عيادات ومحاماة", url: "portal.7lol.online/cases" },
        ]
      : [
          { key: "pos", label: "Restaurant POS OS", url: "pos.7lol.online/kitchen" },
          { key: "store", label: "Smart AI E-Commerce", url: "store.7lol.online/catalog" },
          { key: "portal", label: "Clinic & Legal Portal", url: "portal.7lol.online/cases" },
        ];

  const activeTab = tabs.find((t) => t.key === system) ?? tabs[0];
  const logs = LOGS[system];

  const widthClass =
    device === "desktop" ? "w-full" : device === "tablet" ? "w-full max-w-[540px]" : "w-full max-w-[330px]";

  return (
    <div dir={dir} className="w-full">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-mono text-[10px] font-semibold tracking-widest text-primary uppercase">
            {locale === "ar" ? "معاينة حية للأنظمة والمواقع" : "INTERACTIVE WEB & SYSTEM PREVIEW"}
          </p>
          <h3 className="mt-1 text-lg font-semibold text-foreground">
            {locale === "ar" ? "بدّل بين الأنظمة وجرّب مقاسات الشاشات" : "Switch systems and inspect responsive viewports"}
          </h3>
        </div>

        <div className="flex flex-wrap gap-1 rounded-lg border border-border bg-muted p-1">
          {tabs.map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setSystem(t.key)}
              className={cn(
                "cursor-pointer rounded-md px-3 py-1.5 text-xs font-medium transition-colors",
                system === t.key
                  ? "bg-background text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Browser Chrome */}
      <div className="relative flex h-[470px] flex-col overflow-hidden rounded-2xl border border-border bg-card">
        {/* Toolbar */}
        <div
          dir="ltr"
          className="flex h-11 shrink-0 items-center gap-2 border-b border-border bg-background px-3"
        >
          <button
            type="button"
            title="Reload preview"
            onClick={() => setTick((n) => n + 1)}
            className="flex size-7 cursor-pointer items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground"
          >
            <RotateCw className="size-3.5" />
          </button>

          <div className="flex h-7 min-w-0 flex-1 items-center gap-2 rounded-md border border-border bg-muted/60 px-2.5 font-mono text-xs text-muted-foreground">
            <Lock className="size-3 shrink-0 text-emerald-accent" />
            <span className="truncate text-foreground">{activeTab.url}</span>
          </div>

          <div className="hidden items-center gap-0.5 rounded-md border border-border bg-muted p-0.5 sm:flex">
            {(
              [
                { id: "desktop", icon: Monitor, label: "Desktop" },
                { id: "tablet", icon: Tablet, label: "Tablet" },
                { id: "mobile", icon: Smartphone, label: "Mobile" },
              ] as const
            ).map((d) => {
              const Icon = d.icon;
              return (
                <button
                  key={d.id}
                  type="button"
                  title={d.label}
                  aria-pressed={device === d.id}
                  onClick={() => setDevice(d.id)}
                  className={cn(
                    "flex size-6 cursor-pointer items-center justify-center rounded transition-colors",
                    device === d.id
                      ? "bg-background text-foreground"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  <Icon className="size-3.5" />
                </button>
              );
            })}
          </div>
        </div>

        {/* Viewport Stage */}
        <div className="relative flex min-h-0 flex-1 justify-center overflow-auto bg-muted/40 p-4">
          <div
            key={`${system}-${tick}`}
            className={cn(
              "flex h-fit min-h-full flex-col rounded-xl border border-border bg-background p-4 transition-all duration-200",
              widthClass,
            )}
          >
            {system === "pos" && <PosMockScreen locale={locale} compact={device === "mobile"} />}
            {system === "store" && <StoreMockScreen locale={locale} compact={device === "mobile"} />}
            {system === "portal" && <PortalMockScreen locale={locale} compact={device === "mobile"} />}
          </div>

          {/* Collapsible Console Drawer */}
          {consoleOpen && (
            <div
              dir="ltr"
              className="absolute inset-x-0 bottom-0 z-20 flex h-44 flex-col border-t border-border bg-background"
            >
              <div className="flex h-8 shrink-0 items-center justify-between border-b border-border px-3 text-[11px] font-medium text-muted-foreground">
                <span>Runtime Telemetry ({logs.length})</span>
                <button
                  type="button"
                  onClick={() => setConsoleOpen(false)}
                  className="cursor-pointer text-xs text-foreground hover:text-primary"
                >
                  Close
                </button>
              </div>
              <ul className="flex-1 overflow-y-auto divide-y divide-border font-mono text-[11px]">
                {logs.map((log, i) => (
                  <li key={i} className="flex items-start justify-between gap-3 px-3 py-1.5">
                    <span className={log.level === "warn" ? "text-gold-accent" : "text-foreground"}>
                      {log.message}
                    </span>
                    <span className="shrink-0 text-muted-foreground">
                      {log.source} · {log.time}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Console Footer Toggle */}
        <div
          dir="ltr"
          className="flex h-9 shrink-0 items-center justify-between border-t border-border bg-background px-3"
        >
          <button
            type="button"
            onClick={() => setConsoleOpen((o) => !o)}
            className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
          >
            <SquareTerminal className="size-3.5" />
            <span>Console</span>
            <span className="rounded bg-muted px-1.5 py-0.5 font-mono text-[10px] text-foreground">
              {logs.length}
            </span>
            <ChevronUp className={cn("size-3.5 transition-transform", consoleOpen && "rotate-180")} />
          </button>
          <span className="font-mono text-[10px] text-muted-foreground">
            {device.toUpperCase()} · READY
          </span>
        </div>
      </div>
    </div>
  );
}

function PosMockScreen({ locale, compact }: { locale: "ar" | "en"; compact: boolean }) {
  const rows =
    locale === "ar"
      ? [
          { id: "#482", item: "2× وجبة كريسبي سبايسي · واتساب", status: "في المطبخ", time: "2m 14s" },
          { id: "#481", item: "1× برجر دبل + بطاطس · كاشير", status: "جاهز للتوصيل", time: "48s" },
          { id: "#480", item: "3× كومبو عائلي · الموقع", status: "تم التسليم", time: "6m 02s" },
          { id: "#479", item: "2× شاورما عربي · واتساب", status: "مؤكد", time: "1m 10s" },
        ]
      : [
          { id: "#482", item: "2x Spicy Crispy Meal · WhatsApp", status: "Preparing", time: "2m 14s" },
          { id: "#481", item: "1x Double Burger Combo · POS", status: "Ready", time: "48s" },
          { id: "#480", item: "3x Family Box · Storefront", status: "Delivered", time: "6m 02s" },
          { id: "#479", item: "2x Shawarma Platter · Bot", status: "Confirmed", time: "1m 10s" },
        ];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between border-b border-border pb-3">
        <div>
          <p className="text-sm font-semibold text-foreground">
            {locale === "ar" ? "شاشة التشغيل والمطبخ المباشرة" : "Live Kitchen & Dispatch Board"}
          </p>
          <p className="text-xs text-muted-foreground">
            {locale === "ar" ? "فرع 02 · صلاحية مشرف التشغيل" : "Branch 02 · Operations Supervisor"}
          </p>
        </div>
        <span className="rounded border border-border bg-muted px-2 py-0.5 font-mono text-[10px] text-emerald-accent">
          LIVE SYNC
        </span>
      </div>

      <div className={cn("grid gap-2.5", compact ? "grid-cols-1" : "grid-cols-3")}>
        {[
          { label: locale === "ar" ? "طلبات نشطة" : "Active Tickets", val: "14" },
          { label: locale === "ar" ? "متوسط التحضير" : "Median Prep", val: "4m 18s" },
          { label: locale === "ar" ? "طلبات واتساب" : "Bot Orders", val: "62%" },
        ].map((stat) => (
          <div key={stat.label} className="rounded-lg border border-border bg-muted/50 p-3">
            <p className="text-[11px] text-muted-foreground">{stat.label}</p>
            <p className="mt-1 font-mono text-lg font-semibold text-foreground" dir="ltr">
              {stat.val}
            </p>
          </div>
        ))}
      </div>

      <div className="divide-y divide-border rounded-lg border border-border">
        {rows.map((r) => (
          <div key={r.id} className="flex items-center justify-between gap-2 px-3 py-2 text-xs">
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="font-mono text-muted-foreground" dir="ltr">{r.id}</span>
              <span className="truncate font-medium text-foreground">{r.item}</span>
            </div>
            <div className="flex shrink-0 items-center gap-3">
              <span className="rounded bg-muted px-2 py-0.5 text-[10px] font-medium text-foreground">
                {r.status}
              </span>
              {!compact && <span className="font-mono text-[11px] text-muted-foreground" dir="ltr">{r.time}</span>}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function StoreMockScreen({ locale, compact }: { locale: "ar" | "en"; compact: boolean }) {
  const products =
    locale === "ar"
      ? [
          { name: "حذاء جري خفيف — إصدار Pro", price: "1,850 ج.م", stock: "متوفر (18)" },
          { name: "شنطة لابتوب مقاومة للمياه", price: "1,290 ج.م", stock: "متوفر (9)" },
          { name: "سماعة عزل ضوضاء لاسلكية", price: "2,400 ج.م", stock: "متوفر (5)" },
        ]
      : [
          { name: "Lightweight Runner — Pro Edition", price: "1,850 EGP", stock: "In Stock (18)" },
          { name: "Water-Resistant Laptop Pack", price: "1,290 EGP", stock: "In Stock (9)" },
          { name: "Active Noise-Cancel Headset", price: "2,400 EGP", stock: "In Stock (5)" },
        ];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between border-b border-border pb-3">
        <span className="text-sm font-semibold text-foreground">
          {locale === "ar" ? "متجر ذكي — بحث دلالي بالذكاء الاصطناعي" : "Smart Storefront — Semantic Search"}
        </span>
        <span className="font-mono text-[10px] text-primary">42ms LCP</span>
      </div>
      <div className="rounded-lg border border-primary/40 bg-muted/40 px-3 py-2 text-xs text-foreground">
        {locale === "ar" ? 'بحث: "كوتشي مريح للجري اليومي تحت 2000"' : 'Query: "comfortable daily running shoes under 2000"'}
      </div>
      <div className={cn("grid gap-2.5", compact ? "grid-cols-1" : "grid-cols-3")}>
        {products.map((p) => (
          <div key={p.name} className="flex flex-col justify-between rounded-lg border border-border bg-card p-3">
            <div className="mb-2 h-14 rounded bg-muted" />
            <p className="text-xs font-semibold text-foreground">{p.name}</p>
            <div className="mt-2 flex items-center justify-between text-[11px]">
              <span className="font-mono font-semibold text-primary">{p.price}</span>
              <span className="text-muted-foreground">{p.stock}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function PortalMockScreen({ locale, compact }: { locale: "ar" | "en"; compact: boolean }) {
  const items =
    locale === "ar"
      ? [
          { code: "CASE-904", title: "مراجعة عقد توريد تجاري", role: "بوابة المحامي", state: "موثق" },
          { code: "APT-312", title: "جلسة متابعة — العيادة الرئيسية", role: "تذكير واتساب تلقائي", state: "مؤكد" },
          { code: "DOC-118", title: "أرشيف مستندات العميل (مشفر)", role: "Row-Level Security", state: "محمي" },
        ]
      : [
          { code: "CASE-904", title: "Commercial Supply Contract Review", role: "Counsel Portal", state: "Verified" },
          { code: "APT-312", title: "Follow-up Appointment — Main Clinic", role: "WhatsApp Reminder", state: "Confirmed" },
          { code: "DOC-118", title: "Encrypted Client Dossier Vault", role: "Row-Level Security", state: "Locked" },
        ];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between border-b border-border pb-3">
        <span className="text-sm font-semibold text-foreground">
          {locale === "ar" ? "نظام إدارة متعدد البوابات (RBAC)" : "Multi-Portal Management Workspace"}
        </span>
        <span className="inline-flex items-center gap-1 font-mono text-[10px] text-emerald-accent">
          <CheckCircle2 className="size-3" /> RLS ON
        </span>
      </div>
      <div className="space-y-2">
        {items.map((item) => (
          <div key={item.code} className="flex items-center justify-between gap-3 rounded-lg border border-border bg-card p-3 text-xs">
            <div className="min-w-0">
              <p className="font-mono text-[10px] text-muted-foreground" dir="ltr">{item.code}</p>
              <p className="mt-0.5 truncate font-semibold text-foreground">{item.title}</p>
              {!compact && <p className="mt-0.5 text-[11px] text-muted-foreground">{item.role}</p>}
            </div>
            <span className="shrink-0 rounded border border-border bg-muted px-2 py-0.5 text-[10px] font-medium text-foreground">
              {item.state}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default WebPreviewShowcase;

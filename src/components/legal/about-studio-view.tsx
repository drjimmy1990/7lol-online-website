import Link from "next/link";
import { ArrowRight, CheckCircle2, Code2, Cpu, ShieldCheck } from "lucide-react";
import type { LocaleCode } from "@/lib/i18n/types";
import { CONTACT_EMAIL, localeHref } from "@/lib/seo/config";

export function AboutStudioView({ locale }: { locale: LocaleCode }) {
  const isAr = locale === "ar";
  const dir = isAr ? "rtl" : "ltr";

  const standards = isAr
    ? [
        {
          icon: ShieldCheck,
          title: "ملكية كاملة للكود وعزل بيانات صارم",
          body: "كل نظام يُسلَّم في مستودع Git خاص بشركتك على قاعدة بيانات PostgreSQL معزولة بصلاحيات RBAC وسجل تدقيق كامل بدون احتكار منصات.",
        },
        {
          icon: Code2,
          title: "معمارية إنتاجية بدون قوالب مكررة",
          body: "نعتمد Next.js و TypeScript و PostgreSQL وتطبيقات موبايل متصلة بـ API موحد مع اختبارات فعلية للأداء وتهيئة كاملة لمحركات البحث SEO.",
        },
        {
          icon: Cpu,
          title: "ذكاء اصطناعي منضبط بدون هلوسة",
          body: "نفصل فهم اللغة الطبيعية بالعامية المصرية والإنجليزية عن منطق الأسعار والمخزون الحتمي في السيرفر لضمان نتائج دقيقة وقابلة للقياس.",
        },
      ]
    : [
        {
          icon: ShieldCheck,
          title: "100% Code Ownership & Strict Isolation",
          body: "Every system ships to your private Git repository backed by PostgreSQL with role-based permissions (RBAC), audit logs, and zero vendor lock-in.",
        },
        {
          icon: Code2,
          title: "Production Architecture Over Templates",
          body: "We engineer on modern Next.js, TypeScript, PostgreSQL, and unified mobile/web APIs built for sub-second speeds, RTL precision, and clean technical SEO.",
        },
        {
          icon: Cpu,
          title: "Deterministic Guardrails for Real AI",
          body: "We separate LLM dialect understanding from deterministic SQL pricing and inventory tools, backed by hybrid RAG retrieval and automated evaluation sets.",
        },
      ];

  const milestones = isAr
    ? [
        "تحليل تشغيلي واضح قبل كتابة سطر كود واحد وتحديد نطاق المرحلة الأولى (MVP).",
        "تسليم مرحلي شفاف مع معاينات حية أسبوعية وبيانات تشغيل حقيقية.",
        "تدريب فريق التشغيل وتوثيق هندسي كامل + خيارات دعم وصيانة مستمرة.",
        "تغطية كاملة للسوق المصري والخليج العربي بتوقيت القاهرة (EET) وبواجهات عربية وإنجليزية أصلية.",
      ]
    : [
        "Focused operational discovery and milestone scoping before writing a single line of code.",
        "Iterative weekly staging previews tested against real workflows and edge cases.",
        "Hands-on staff onboarding, full engineering documentation, and optional long-term SLA support.",
        "Serving Egypt, GCC, and international clients from Cairo (EET) in native Arabic and English.",
      ];

  return (
    <section dir={dir} className="w-full bg-background py-14 text-foreground sm:py-20">
      <div className="mx-auto max-w-5xl space-y-12 px-6">
        <header className="max-w-3xl space-y-4">
          <p className="font-mono text-xs font-semibold tracking-widest text-primary uppercase">
            {isAr ? "عن استوديو حلول أونلاين" : "ABOUT 7LOL.ONLINE STUDIO"}
          </p>
          <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-5xl">
            {isAr
              ? "نحن استوديو هندسة برمجيات وأنظمة وذكاء اصطناعي نبني ما يعمل فعلياً."
              : "An independent software, systems, and AI engineering studio built for real operations."}
          </h1>
          <p className="text-base leading-relaxed text-muted-foreground">
            {isAr
              ? "تأسس استوديو حلول أونلاين (7lol.online) لسد الفجوة بين القوالب الجاهزة المحدودة وبين الأنظمة المعقدة بطيئة التنفيذ. نصمم ونطوّر المواقع، تطبيقات الموبايل، أنظمة إدارة الأعمال المخصصة، وبوتات واتساب والذكاء الاصطناعي بكود نظيف يمتلكه العميل بالكامل."
              : "7lol.online was built to bridge the gap between rigid templates and slow enterprise consultancies. We design and engineer websites, mobile apps, bespoke POS/ERP/CRM systems, and production WhatsApp AI agents that clients fully own."}
          </p>
        </header>

        <div className="grid gap-6 md:grid-cols-3">
          {standards.map((item) => (
            <div
              key={item.title}
              className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-6"
            >
              <span className="flex size-10 items-center justify-center rounded-lg border border-border bg-surface-subtle text-primary">
                <item.icon className="size-5" />
              </span>
              <h2 className="text-base font-semibold text-foreground">{item.title}</h2>
              <p className="text-sm leading-relaxed text-muted-foreground">{item.body}</p>
            </div>
          ))}
        </div>

        <div className="rounded-2xl border border-border bg-card p-6 sm:p-8 space-y-5">
          <h2 className="text-xl font-semibold tracking-tight text-foreground">
            {isAr ? "كيف نعمل مع عملائنا من الفكرة للإطلاق" : "How We Deliver From Discovery to Production"}
          </h2>
          <ul className="space-y-3">
            {milestones.map((line) => (
              <li key={line} className="flex items-start gap-3 text-sm leading-relaxed text-foreground">
                <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-primary" />
                <span>{line}</span>
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border pt-5">
            <p className="text-xs text-muted-foreground">
              {isAr ? "تواصل مباشر: " : "Direct inquiries: "}
              <a
                href={`mailto:${CONTACT_EMAIL}`}
                className="font-mono font-medium text-primary hover:underline"
              >
                {CONTACT_EMAIL}
              </a>
            </p>
            <div className="flex flex-wrap gap-3">
              <Link
                href={localeHref("/guides", locale)}
                className="inline-flex h-10 items-center rounded-lg border border-border bg-background px-4 text-xs font-medium text-foreground hover:bg-accent"
              >
                {isAr ? "اقرأ شروحاتنا الهندسية" : "Read Engineering Guides"}
              </Link>
              <Link
                href={localeHref("/start", locale)}
                className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-primary px-5 text-xs font-semibold text-primary-foreground hover:bg-primary/90"
              >
                <span>{isAr ? "حدّد نطاق مشروعك" : "Scope Your Project"}</span>
                <ArrowRight className="size-3.5 rtl:rotate-180" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

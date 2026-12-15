"use client";

import * as React from "react";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Loader2,
  Mail,
  RotateCcw,
} from "lucide-react";
import { useLanguage } from "@/components/providers/app-providers";
import { bareLink, openFullLink, track } from "@/lib/analytics";
import {
  Questionnaire,
  QuestionnaireActions,
  QuestionnaireChoice,
  QuestionnaireChoices,
  QuestionnaireDescription,
  QuestionnaireProgress,
  QuestionnaireStep,
  QuestionnaireTitle,
  useQuestionnaire,
} from "@/components/ui/questionnaire";
import { SITE_BRAND } from "@/data/site-content";
import { useClientQueryParam } from "@/lib/use-query-param";

function QuestionnaireStepsContent({
  onRestart,
  submitted,
  submitting,
  savedLeadId,
  saveError,
  summaryData,
}: {
  onRestart: () => void;
  submitted: boolean;
  submitting: boolean;
  savedLeadId: string | null;
  saveError: string | null;
  summaryData: Record<string, string | string[]> | null;
}) {
  const { locale } = useLanguage();
  const { step, values, setValue, next, prev } = useQuestionnaire();
  const [copied, setCopied] = React.useState(false);

  const trackOptions =
    locale === "ar"
      ? [
          { value: "websites", label: "موقع إلكتروني أو متجر ذكي", desc: "مواقع شركات، صفحات هبوط، متاجر أو منصات ويب" },
          { value: "mobile", label: "تطبيق موبايل (iOS و Android)", desc: "تطبيقات طلبات، حجوزات، توصيل أو إدارة تجار" },
          { value: "systems", label: "نظام إدارة أعمال مخصص (POS / ERP / CRM)", desc: "مطاعم، عيادات، محاماة، عقارات أو لوجستيات" },
          { value: "bots", label: "بوت ذكاء اصطناعي وأتمتة (واتساب / تليجرام / n8n)", desc: "رد فوري باللهجة المصرية وربط تلقائي بالسيستم" },
          { value: "deeptech", label: "مشروع تقني عميق أو هندسة AI مخصصة", desc: "RAG، وكلاء أدوات، APIs معقدة، أو R&D خاص" },
        ]
      : [
          { value: "websites", label: "Website or Smart E-Commerce", desc: "Company sites, landing pages, stores & web portals" },
          { value: "mobile", label: "Mobile Application (iOS & Android)", desc: "Customer apps, delivery/booking & merchant companions" },
          { value: "systems", label: "Custom Business System (POS / ERP / CRM)", desc: "Restaurants, clinics, legal, real-estate or fleet OS" },
          { value: "bots", label: "AI Bot & Workflow Automation", desc: "WhatsApp/Telegram bots, n8n pipelines & CRM sync" },
          { value: "deeptech", label: "Deep Tech & Custom AI Engineering", desc: "RAG systems, tool agents, APIs & hard custom R&D" },
        ];

  const sectorOptions =
    locale === "ar"
      ? [
          { value: "restaurant", label: "مطاعم وكافيهات وأغذية" },
          { value: "ecommerce", label: "تجارة إلكترونية وتجزئة" },
          { value: "clinic", label: "عيادات ومراكز طبية" },
          { value: "services", label: "محاماة، عقارات، أو خدمات مهنية" },
          { value: "startup", label: "شركة ناشئة أو فكرة تقنية جديدة" },
        ]
      : [
          { value: "restaurant", label: "Restaurants, Cafes & Food" },
          { value: "ecommerce", label: "E-Commerce & Retail" },
          { value: "clinic", label: "Medical & Dental Clinics" },
          { value: "services", label: "Legal, Real Estate & Services" },
          { value: "startup", label: "Tech Startup / Custom Product Idea" },
        ];

  const featureOptions =
    locale === "ar"
      ? [
          { value: "bilingual", label: "ثنائي اللغة (عربي RTL + إنجليزي)" },
          { value: "whatsapp-ai", label: "ربط واتساب أو بوت ذكاء اصطناعي" },
          { value: "payments", label: "بوابات دفع إلكتروني وفواتير" },
          { value: "rbac", label: "لوحة تحكم بصلاحيات موظفين RBAC" },
          { value: "mobile-sync", label: "تزامن لحظي بين الويب والموبايل" },
        ]
      : [
          { value: "bilingual", label: "Bilingual AR (RTL) + EN" },
          { value: "whatsapp-ai", label: "WhatsApp / AI Agent Integration" },
          { value: "payments", label: "Online Payments & Invoicing" },
          { value: "rbac", label: "Admin Dashboard & RBAC Permissions" },
          { value: "mobile-sync", label: "Real-Time Web & Mobile Sync" },
        ];

  const timelineOptions =
    locale === "ar"
      ? [
          { value: "asap", label: "جاهز للبدء فوراً هذا الشهر" },
          { value: "1-2m", label: "خلال شهر إلى شهرين" },
          { value: "consult", label: "أحتاج استشارة تقنية وتحديد نطاق MVP أولاً" },
        ]
      : [
          { value: "asap", label: "Ready to kick off immediately" },
          { value: "1-2m", label: "Planning within 1–2 months" },
          { value: "consult", label: "Need technical discovery & MVP scoping first" },
        ];

  if (submitted && summaryData) {
    const briefLines = [
      locale === "ar" ? "طلب مشروع جديد عبر 7lol.online:" : "New Project Brief via 7lol.online:",
      savedLeadId ? `- Ref: #${savedLeadId.slice(0, 8).toUpperCase()}` : "",
      `- Track: ${summaryData.track || "Not set"}`,
      `- Sector: ${summaryData.sector || "Not set"}`,
      `- Capabilities: ${Array.isArray(summaryData.features) && summaryData.features.length > 0 ? summaryData.features.join(", ") : "Standard"}`,
      `- Timeline: ${summaryData.timeline || "Flexible"}`,
      `- Name: ${summaryData.name || "—"}`,
      `- Contact: ${summaryData.contact || "—"}`,
      summaryData.notes ? `- Notes: ${summaryData.notes}` : "",
    ]
      .filter(Boolean)
      .join("\n");

    const hasWhatsapp = SITE_BRAND.whatsappPhone.replace(/[^\d]/g, "").length >= 8;
    const waHref = hasWhatsapp
      ? `https://wa.me/${SITE_BRAND.whatsappPhone.replace(/[^\d]/g, "")}?text=${encodeURIComponent(briefLines)}`
      : null;
    const mailHref = `mailto:${SITE_BRAND.email}?subject=${encodeURIComponent("New Project Brief — 7lol.online")}&body=${encodeURIComponent(briefLines)}`;

    const handleCopy = async () => {
      try {
        await navigator.clipboard.writeText(briefLines);
        setCopied(true);
        window.setTimeout(() => setCopied(false), 2200);
      } catch {
        // ignore
      }
    };

    return (
      <div className="space-y-6">
        <div className="flex items-center gap-3">
          <span className="flex size-10 items-center justify-center rounded-full bg-primary text-primary-foreground">
            <Check className="size-5" />
          </span>
          <div>
            <h2 className="text-xl font-semibold text-foreground">
              {locale === "ar" ? "ملخص مشروعك جاهز!" : "Your Project Brief Is Ready!"}
            </h2>
            <p className="text-xs text-muted-foreground">
              {locale === "ar"
                ? "تم استلام التفاصيل — يمكنك إرسالها مباشرة أو نسخ الملخص للمتابعة."
                : "Your brief is structured below — send it directly or copy it for kickoff."}
            </p>
          </div>
        </div>

        {savedLeadId && (
          <div className="flex items-center gap-2 rounded-lg border border-emerald-accent/40 bg-surface-subtle px-3.5 py-2.5 text-xs text-foreground">
            <CheckCircle2 className="size-4 shrink-0 text-emerald-accent" />
            <span>
              {locale === "ar"
                ? `تم حفظ طلبك في نظام حلول أونلاين بنجاح (رقم مرجعي #${savedLeadId.slice(0, 8).toUpperCase()}).`
                : `Saved to 7lol.online inbox (Ref #${savedLeadId.slice(0, 8).toUpperCase()}).`}
            </span>
          </div>
        )}

        {saveError && (
          <div className="flex items-center gap-2 rounded-lg border border-border bg-surface-subtle px-3.5 py-2.5 text-xs text-muted-foreground">
            <AlertCircle className="size-4 shrink-0 text-gold-accent" />
            <span>
              {locale === "ar"
                ? "تعذر الحفظ التلقائي الآن — يمكنك إرسال الملخص مباشرة عبر البريد أو نسخه بالأسفل."
                : "Automatic inbox save is temporarily unavailable — email or copy your brief below."}
            </span>
          </div>
        )}

        <pre
          dir="ltr"
          className="overflow-x-auto whitespace-pre-wrap rounded-xl border border-border bg-surface-subtle p-4 font-mono text-xs leading-6 text-foreground"
        >
          {briefLines}
        </pre>

        <div className="flex flex-wrap items-center gap-3">
          {waHref ? (
            <a
              href={bareLink(waHref)}
              onClick={(e) => openFullLink(e, waHref)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-11 items-center gap-2 rounded-lg bg-primary px-5 text-sm font-semibold text-primary-foreground hover:bg-primary/90"
            >
              <span>{locale === "ar" ? "إرسال عبر واتساب الآن" : "Send via WhatsApp"}</span>
              <ExternalLink className="size-4" />
            </a>
          ) : (
            <a
              href={mailHref}
              className="inline-flex h-11 items-center gap-2 rounded-lg bg-primary px-5 text-sm font-semibold text-primary-foreground hover:bg-primary/90"
            >
              <Mail className="size-4" />
              <span>{locale === "ar" ? "إرسال عبر البريد المباشر" : "Send via Direct Email"}</span>
            </a>
          )}

          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-lg border border-border bg-background px-4 text-sm font-medium text-foreground hover:bg-accent"
          >
            {copied ? <Check className="size-4 text-emerald-accent" /> : <Copy className="size-4" />}
            <span>
              {copied
                ? locale === "ar"
                  ? "تم النسخ"
                  : "Copied"
                : locale === "ar"
                  ? "نسخ الملخص"
                  : "Copy Brief"}
            </span>
          </button>

          <button
            type="button"
            onClick={onRestart}
            className="ms-auto inline-flex h-11 cursor-pointer items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
          >
            <RotateCcw className="size-3.5" />
            <span>{locale === "ar" ? "بدء من جديد" : "Start Over"}</span>
          </button>
        </div>
      </div>
    );
  }

  const canAdvance =
    (step === 0 && Boolean(values.track)) ||
    (step === 1 && Boolean(values.sector)) ||
    step === 2 ||
    (step === 3 && Boolean(values.timeline)) ||
    step === 4;

  return (
    <>
      <QuestionnaireProgress
        label={locale === "ar" ? "تحديد نطاق المشروع" : "Project Scoping Progress"}
      />

      <QuestionnaireStep index={0}>
        <QuestionnaireTitle>
          {locale === "ar" ? "ما الذي ترغب في بنائه؟" : "What are you looking to build?"}
        </QuestionnaireTitle>
        <QuestionnaireDescription>
          {locale === "ar"
            ? "اختر المسار الهندسي الأقرب لمشروعك."
            : "Select the engineering track that best matches your project."}
        </QuestionnaireDescription>
        <QuestionnaireChoices>
          {trackOptions.map((opt, idx) => (
            <QuestionnaireChoice
              key={opt.value}
              name="track"
              value={opt.value}
              shortcut={String(idx + 1)}
              description={opt.desc}
            >
              {opt.label}
            </QuestionnaireChoice>
          ))}
        </QuestionnaireChoices>
      </QuestionnaireStep>

      <QuestionnaireStep index={1}>
        <QuestionnaireTitle>
          {locale === "ar" ? "ما هو مجال أو قطاع عملك؟" : "Which industry or sector is this for?"}
        </QuestionnaireTitle>
        <QuestionnaireDescription>
          {locale === "ar"
            ? "يساعدنا هذا في اقتراح معمارية مجرّبة تناسب طبيعة التشغيل."
            : "This helps us recommend proven workflows tailored to your operations."}
        </QuestionnaireDescription>
        <QuestionnaireChoices>
          {sectorOptions.map((opt, idx) => (
            <QuestionnaireChoice key={opt.value} name="sector" value={opt.value} shortcut={String(idx + 1)}>
              {opt.label}
            </QuestionnaireChoice>
          ))}
        </QuestionnaireChoices>
      </QuestionnaireStep>

      <QuestionnaireStep index={2} multiple>
        <QuestionnaireTitle>
          {locale === "ar" ? "ما المزايا الأساسية التي تحتاجها؟" : "Which key capabilities do you need?"}
        </QuestionnaireTitle>
        <QuestionnaireDescription>
          {locale === "ar"
            ? "يمكنك اختيار أكثر من خيار (اختياري)."
            : "Select all that apply (optional)."}
        </QuestionnaireDescription>
        <QuestionnaireChoices>
          {featureOptions.map((opt, idx) => (
            <QuestionnaireChoice
              key={opt.value}
              name="features"
              value={opt.value}
              multiple
              shortcut={String(idx + 1)}
            >
              {opt.label}
            </QuestionnaireChoice>
          ))}
        </QuestionnaireChoices>
      </QuestionnaireStep>

      <QuestionnaireStep index={3}>
        <QuestionnaireTitle>
          {locale === "ar" ? "ما الإطار الزمني المستهدف؟" : "What is your target timeline?"}
        </QuestionnaireTitle>
        <QuestionnaireDescription>
          {locale === "ar"
            ? "نرتب معك خطة التسليم على مراحل واضحة."
            : "We structure delivery into clear, testable milestones."}
        </QuestionnaireDescription>
        <QuestionnaireChoices>
          {timelineOptions.map((opt, idx) => (
            <QuestionnaireChoice key={opt.value} name="timeline" value={opt.value} shortcut={String(idx + 1)}>
              {opt.label}
            </QuestionnaireChoice>
          ))}
        </QuestionnaireChoices>
      </QuestionnaireStep>

      <QuestionnaireStep index={4}>
        <QuestionnaireTitle>
          {locale === "ar" ? "بيانات التواصل السريع" : "How should we reach you?"}
        </QuestionnaireTitle>
        <QuestionnaireDescription>
          {locale === "ar"
            ? "أدخل اسمك ورقم واتساب أو بريدك مع نبذة سريعة لتجهيز الملخص وحفظه لدينا."
            : "Enter your name, WhatsApp or email, and any quick notes to save and generate your brief."}
        </QuestionnaireDescription>
        <div className="space-y-3">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-foreground">
              {locale === "ar" ? "الاسم" : "Your Name"}
            </label>
            <input
              type="text"
              required
              value={(values.name as string) ?? ""}
              onChange={(e) => setValue("name", e.target.value)}
              placeholder={locale === "ar" ? "مثال: أحمد محمود" : "e.g. Ahmed Mahmoud"}
              className="h-11 w-full rounded-lg border border-border bg-background px-3 text-base text-foreground sm:text-sm outline-none focus-visible:border-primary"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-foreground">
              {locale === "ar" ? "رقم واتساب أو البريد الإلكتروني" : "WhatsApp Number or Email"}
            </label>
            <input
              type="text"
              required
              value={(values.contact as string) ?? ""}
              onChange={(e) => setValue("contact", e.target.value)}
              placeholder={locale === "ar" ? "+20 10..." : "+20 10... or you@company.com"}
              className="h-11 w-full rounded-lg border border-border bg-background px-3 text-base text-foreground sm:text-sm outline-none focus-visible:border-primary"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-foreground">
              {locale === "ar" ? "تفاصيل إضافية (اختياري)" : "Project Notes (Optional)"}
            </label>
            <textarea
              rows={3}
              value={(values.notes as string) ?? ""}
              onChange={(e) => setValue("notes", e.target.value)}
              placeholder={
                locale === "ar"
                  ? "اشرح الفكرة في سطرين أو أضف رابط موقع حالي إن وجد..."
                  : "Share a 2-sentence overview or any current system/URL..."
              }
              className="w-full rounded-lg border border-border bg-background p-3 text-base text-foreground sm:text-sm outline-none focus-visible:border-primary"
            />
          </div>
        </div>
      </QuestionnaireStep>

      <QuestionnaireActions>
        {step > 0 ? (
          <button
            type="button"
            onClick={prev}
            className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-background px-4 text-xs font-medium text-foreground hover:bg-accent"
          >
            <ArrowLeft className="size-3.5 rtl:rotate-180" />
            <span>{locale === "ar" ? "السابق" : "Previous"}</span>
          </button>
        ) : (
          <span />
        )}

        {step < 4 ? (
          <button
            type="button"
            disabled={!canAdvance}
            onClick={next}
            className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-lg bg-primary px-5 text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <span>{locale === "ar" ? "التالي" : "Next"}</span>
            <ArrowRight className="size-3.5 rtl:rotate-180" />
          </button>
        ) : (
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-lg bg-primary px-5 text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-60"
          >
            {submitting ? (
              <>
                <Loader2 className="size-3.5 animate-spin" />
                <span>{locale === "ar" ? "جارٍ الحفظ..." : "Saving..."}</span>
              </>
            ) : (
              <>
                <span>{locale === "ar" ? "حفظ وتجهيز ملخص المشروع" : "Save & Generate Brief"}</span>
                <Check className="size-3.5" />
              </>
            )}
          </button>
        )}
      </QuestionnaireActions>
    </>
  );
}

export function StartScoperView() {
  const { locale, dir } = useLanguage();
  const trackParam = useClientQueryParam("track");
  const [formKey, setFormKey] = React.useState(0);
  const [submitted, setSubmitted] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);
  const [savedLeadId, setSavedLeadId] = React.useState<string | null>(null);
  const [saveError, setSaveError] = React.useState<string | null>(null);
  const [summaryData, setSummaryData] = React.useState<Record<string, string | string[]> | null>(null);

  const handleComplete = async (vals: Record<string, string | string[]>) => {
    setSubmitting(true);
    setSaveError(null);
    setSummaryData(vals);

    try {
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          track: typeof vals.track === "string" && vals.track ? vals.track : "general",
          sector: typeof vals.sector === "string" && vals.sector ? vals.sector : "general",
          features: Array.isArray(vals.features) ? vals.features : [],
          timeline: typeof vals.timeline === "string" && vals.timeline ? vals.timeline : "flexible",
          name: typeof vals.name === "string" ? vals.name.trim() : "",
          contact: typeof vals.contact === "string" ? vals.contact.trim() : "",
          notes: typeof vals.notes === "string" ? vals.notes.trim() : "",
          locale,
        }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(data.error || "Failed to save lead");
      }
      track("generate_lead", { lead_source: "form" });
      const data = (await res.json()) as { id?: string; lead?: { id?: string } };
      setSavedLeadId(data.id ?? data.lead?.id ?? null);
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : "Failed to save");
    } finally {
      setSubmitting(false);
      setSubmitted(true);
    }
  };

  return (
    <section dir={dir} className="w-full bg-background py-14 text-foreground sm:py-20">
      <div className="mx-auto max-w-2xl px-6">
        <div className="mb-8 space-y-2 text-center">
          <p className="font-mono text-xs font-semibold tracking-widest text-primary uppercase">
            {locale === "ar" ? "ابدأ مشروعك مع حلول أونلاين" : "START A PROJECT WITH 7LOL.ONLINE"}
          </p>
          <h1 className="font-title text-3xl text-foreground sm:text-4xl">
            {locale === "ar" ? "حدّد فكرتك في أقل من دقيقة" : "Scope your build in under a minute"}
          </h1>
          <p className="text-sm text-muted-foreground">
            {locale === "ar"
              ? "مواقع، تطبيقات موبايل، أنظمة أعمال، بوتات AI، أو حلول تقنية مخصصة."
              : "Websites, mobile apps, business systems, AI bots, or custom deep-tech engineering."}
          </p>
        </div>

        <div className="rounded-2xl border border-border bg-card p-6 sm:p-8">
          <Questionnaire
            key={`${formKey}-${trackParam}`}
            totalSteps={5}
            initialValues={trackParam ? { track: trackParam } : {}}
            onComplete={handleComplete}
          >
            <QuestionnaireStepsContent
              submitted={submitted}
              submitting={submitting}
              savedLeadId={savedLeadId}
              saveError={saveError}
              summaryData={summaryData}
              onRestart={() => {
                setSubmitted(false);
                setSavedLeadId(null);
                setSaveError(null);
                setSummaryData(null);
                setFormKey((k) => k + 1);
              }}
            />
          </Questionnaire>
        </div>
      </div>
    </section>
  );
}

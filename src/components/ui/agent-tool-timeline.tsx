"use client";

import * as React from "react";
import {
  ArrowUp,
  Check,
  ChevronDown,
  FileText,
  Globe,
  Plug,
  RotateCcw,
  Square,
  Terminal,
  Workflow,
  Wrench,
} from "lucide-react";
import { useLanguage } from "@/components/providers/app-providers";
import { cn } from "@/lib/utils";

/**
 * Adapted from 21st.dev #37517 (AI Agent Tool Call Timeline Chat Input by dhxwhy)
 * Strictly zero-gradient flat status chips, bilingual AR/EN deep-tech interactive demo.
 */

export type AgentToolStatus = "idle" | "running" | "answering" | "done";
export type AgentCallStatus = "queued" | "running" | "done" | "error";

export type AgentToolCall = {
  id: string;
  tool: "search" | "read" | "code" | "api" | string;
  title: string;
  status: AgentCallStatus;
  durationMs?: number;
  detail?: string;
  retryOf?: string;
};

function ToolIcon({ tool }: { tool: string }) {
  const Icon =
    tool === "search"
      ? Globe
      : tool === "read"
        ? FileText
        : tool === "code"
          ? Terminal
          : tool === "api"
            ? Plug
            : Wrench;
  return <Icon className="size-3.5" aria-hidden="true" />;
}

function CallState({ status, labels }: { status: AgentCallStatus; labels: Record<AgentCallStatus, string> }) {
  return (
    <span
      data-call-status={status}
      className={cn(
        "inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-medium leading-3",
        status === "error"
          ? "bg-foreground text-background"
          : status === "running"
            ? "bg-primary text-primary-foreground"
            : "bg-muted text-muted-foreground",
      )}
    >
      {status === "done" && <Check className="size-2.5" aria-hidden="true" />}
      {status === "error" && <span aria-hidden="true">!</span>}
      {status === "running" && <span className="size-1.5 rounded-full bg-primary-foreground animate-pulse" aria-hidden="true" />}
      <span>{labels[status]}</span>
    </span>
  );
}

export function AgentToolTimelineShowcase() {
  const { locale, dir } = useLanguage();

  const preset = React.useMemo(
    () =>
      locale === "ar"
        ? {
            kicker: "تتبع تنفيذ الوكيل الذكي",
            heading: "شاهد الـ AI يعمل بأدوات حقيقية.",
            badge: "وكيل تجريبي",
            task: "تحقّق من مخزون فرع المعادي وأصدر فاتورة الطلب #482",
            result: "تمت مراجعة المخزون وتأكيد الفاتورة بعد محاولة استرداد بديلة. الطلب جاهز للطباعة في المطبخ.",
            placeholder: "جرّب كتابة أمر للوكيل...",
            workspace: "بيئة تشغيل الوكيل · 7lol AI",
            footerNote: "محاكاة تفاعلية · بدون استدعاءات خارجية",
            replay: "إعادة التشغيل",
            retry: "إعادة محاولة",
            statusLabels: {
              queued: "انتظار",
              running: "جارٍ التنفيذ",
              done: "تم",
              error: "خطأ",
            },
            calls: [
              {
                id: "search",
                tool: "search",
                title: "استعلام قاعدة المنتجات والأسعار",
                status: "done" as AgentCallStatus,
                durationMs: 420,
                detail: "Matched 3 SKUs in branch_maadi (PostgreSQL Read Replica)",
              },
              {
                id: "read",
                tool: "read",
                title: "فحص صلاحيات الفرع وحد الائتمان",
                status: "done" as AgentCallStatus,
                durationMs: 510,
                detail: "RBAC: verified · tenant_id: branch_02 · stock_lock: acquired",
              },
              {
                id: "api",
                tool: "api",
                title: "إرسال فاتورة لبوابة الدفع الأساسية",
                status: "error" as AgentCallStatus,
                durationMs: 680,
                detail: "HTTP 503 Upstream gateway timeout — switching to fallback",
              },
              {
                id: "retry",
                tool: "code",
                title: "التحقق عبر البوابة الاحتياطية وتوقيع HMAC",
                status: "done" as AgentCallStatus,
                durationMs: 540,
                retryOf: "api",
                detail: "invoice_id: INV-482 · hmac: verified · kitchen_ticket: queued",
              },
            ],
          }
        : {
            kicker: "TOOL CALL TIMELINE",
            heading: "Watch production AI execute real tools.",
            badge: "Live Trace",
            task: "Verify Maadi branch stock and issue invoice for Order #482",
            result: "Inventory locked and invoice signed after one automatic fallback retry. Ticket dispatched to kitchen.",
            placeholder: "Try giving the agent a task...",
            workspace: "7lol AI Runtime",
            footerNote: "Interactive trace · deterministic simulation",
            replay: "Replay",
            retry: "Retry",
            statusLabels: {
              queued: "Queued",
              running: "Running",
              done: "Done",
              error: "Error",
            },
            calls: [
              {
                id: "search",
                tool: "search",
                title: "Query live catalog & pricing rules",
                status: "done" as AgentCallStatus,
                durationMs: 420,
                detail: "Matched 3 SKUs in branch_maadi (PostgreSQL Read Replica)",
              },
              {
                id: "read",
                tool: "read",
                title: "Verify branch RBAC & inventory lock",
                status: "done" as AgentCallStatus,
                durationMs: 510,
                detail: "RBAC: verified · tenant_id: branch_02 · stock_lock: acquired",
              },
              {
                id: "api",
                tool: "api",
                title: "Dispatch invoice to primary gateway",
                status: "error" as AgentCallStatus,
                durationMs: 680,
                detail: "HTTP 503 Upstream gateway timeout — switching to fallback",
              },
              {
                id: "retry",
                tool: "code",
                title: "Fallback gateway & HMAC signature check",
                status: "done" as AgentCallStatus,
                durationMs: 540,
                retryOf: "api",
                detail: "invoice_id: INV-482 · hmac: verified · kitchen_ticket: queued",
              },
            ],
          },
    [locale],
  );

  return <AgentToolTimelineInner key={locale} preset={preset} locale={locale} dir={dir} />;
}

interface TimelinePreset {
  kicker: string;
  heading: string;
  badge: string;
  task: string;
  result: string;
  placeholder: string;
  workspace: string;
  footerNote: string;
  replay: string;
  retry: string;
  statusLabels: Record<AgentCallStatus, string>;
  calls: AgentToolCall[];
}

function AgentToolTimelineInner({
  preset,
  locale,
  dir,
}: {
  preset: TimelinePreset;
  locale: "ar" | "en";
  dir: "rtl" | "ltr";
}) {
  const [status, setStatus] = React.useState<AgentToolStatus>("done");
  const [prompt, setPrompt] = React.useState(preset.task);
  const [calls, setCalls] = React.useState<AgentToolCall[]>(preset.calls);
  const [answer, setAnswer] = React.useState(preset.result);
  const [draft, setDraft] = React.useState("");
  const [openCall, setOpenCall] = React.useState<string | null>("retry");
  const [expanded, setExpanded] = React.useState(true);
  const timersRef = React.useRef<number[]>([]);

  const clearTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  React.useEffect(() => clearTimers, []);

  const runSimulation = (userPrompt: string) => {
    clearTimers();
    const targetAnswer =
      userPrompt === preset.task
        ? preset.result
        : locale === "ar"
          ? `تم تحليل طلبك «${userPrompt}» وتنفيذ 4 أدوات بنجاح مع التحقق التلقائي.`
          : `Processed "${userPrompt}" across 4 verified tools with automatic fallback recovery.`;

    setPrompt(userPrompt);
    setStatus("running");
    setCalls([]);
    setAnswer("");
    setExpanded(true);
    setOpenCall(null);

    const schedule = (ms: number, fn: () => void) => {
      timersRef.current.push(window.setTimeout(fn, ms));
    };

    const c = preset.calls;
    schedule(180, () => setCalls([{ ...c[0], status: "running", durationMs: undefined }]));
    schedule(700, () =>
      setCalls([
        { ...c[0], status: "done" },
        { ...c[1], status: "running", durationMs: undefined },
      ]),
    );
    schedule(1280, () =>
      setCalls([
        { ...c[0], status: "done" },
        { ...c[1], status: "done" },
        { ...c[2], status: "running", durationMs: undefined },
      ]),
    );
    schedule(1900, () =>
      setCalls([
        { ...c[0], status: "done" },
        { ...c[1], status: "done" },
        { ...c[2], status: "error" },
        { ...c[3], status: "running", durationMs: undefined },
      ]),
    );
    schedule(2500, () => {
      setCalls(c);
      setStatus("answering");
      setAnswer(targetAnswer);
    });
    schedule(2850, () => {
      setStatus("done");
      setOpenCall("retry");
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text) return;
    setDraft("");
    runSimulation(text);
  };

  const totalSec = (calls.reduce((acc, c) => acc + (c.durationMs ?? 0), 0) / 1000).toFixed(1);
  const busy = status === "running" || status === "answering";

  return (
    <div dir={dir} className="w-full">
      <div className="mb-3 flex items-end justify-between gap-3">
        <div>
          <p className="mb-1 font-mono text-[10px] font-semibold tracking-widest text-primary uppercase">
            {preset.kicker}
          </p>
          <h3 className="text-lg font-semibold tracking-tight text-foreground">{preset.heading}</h3>
        </div>
        <span className="rounded border border-border bg-muted px-2 py-0.5 font-mono text-[10px] text-muted-foreground">
          {preset.badge}
        </span>
      </div>

      <div className="flex h-[470px] w-full flex-col overflow-hidden rounded-2xl border border-border bg-card text-foreground">
        <div className="min-h-0 flex-1 overflow-y-auto p-4">
          {prompt && (
            <div className="mb-4 ms-auto w-fit max-w-[92%] rounded-xl rounded-ee-sm bg-muted px-3 py-2 text-xs leading-5 text-foreground">
              {prompt}
            </div>
          )}

          {calls.length > 0 && (
            <div>
              <button
                type="button"
                onClick={() => setExpanded((v) => !v)}
                className="mb-2.5 inline-flex cursor-pointer items-center gap-2 rounded-lg border border-border bg-muted/60 px-2.5 py-1.5 text-[11px] font-medium text-foreground hover:bg-muted"
              >
                <Workflow className="size-3.5 text-primary" aria-hidden="true" />
                <span className="font-mono" dir="ltr">
                  {calls.length} tools · {totalSec}s
                </span>
                <ChevronDown
                  className={cn("size-3 text-muted-foreground transition-transform", expanded && "rotate-180")}
                />
              </button>

              {expanded && (
                <div className="relative">
                  <div
                    aria-hidden="true"
                    className="absolute bottom-4 start-[15px] top-4 w-px bg-border"
                  />
                  <ol className="relative space-y-2">
                    {calls.map((call) => {
                      const detailOpen = openCall === call.id;
                      return (
                        <li key={call.id} className="relative flex items-start gap-3">
                          <span
                            className={cn(
                              "relative z-10 mt-2 flex size-8 shrink-0 items-center justify-center rounded-lg border bg-card",
                              call.status === "running"
                                ? "border-primary text-primary"
                                : "border-border text-muted-foreground",
                            )}
                          >
                            <ToolIcon tool={call.tool} />
                          </span>
                          <div
                            className={cn(
                              "min-w-0 flex-1 overflow-hidden rounded-lg border bg-background",
                              call.status === "error" ? "border-dashed border-foreground/40" : "border-border",
                            )}
                          >
                            <button
                              type="button"
                              disabled={!call.detail}
                              onClick={() => setOpenCall(detailOpen ? null : call.id)}
                              className="flex w-full cursor-pointer items-center gap-2 px-2.5 py-2 text-start hover:bg-muted/50 disabled:cursor-default"
                            >
                              <div className="min-w-0 flex-1">
                                <span className="flex items-center gap-1.5 font-mono text-[10px] text-muted-foreground" dir="ltr">
                                  <span>
                                    {call.tool === "search"
                                      ? "search.db"
                                      : call.tool === "read"
                                        ? "verify.rbac"
                                        : call.tool === "api"
                                          ? "call.gateway"
                                          : "run.fallback"}
                                  </span>
                                  {call.retryOf && (
                                    <span className="inline-flex items-center gap-1 text-primary">
                                      <RotateCcw className="size-2.5" />
                                      {preset.retry}
                                    </span>
                                  )}
                                </span>
                                <span className="mt-0.5 flex items-center gap-1 text-xs font-medium text-foreground">
                                  <span className="truncate">{call.title}</span>
                                  {call.detail && (
                                    <ChevronDown
                                      className={cn(
                                        "size-3 shrink-0 text-muted-foreground transition-transform",
                                        detailOpen && "rotate-180",
                                      )}
                                    />
                                  )}
                                </span>
                              </div>
                              <div className="flex shrink-0 flex-col items-end gap-1">
                                <CallState status={call.status} labels={preset.statusLabels} />
                                <span className="font-mono text-[10px] tabular-nums text-muted-foreground" dir="ltr">
                                  {call.durationMs ? `${call.durationMs}ms` : "—"}
                                </span>
                              </div>
                            </button>
                            {call.detail && detailOpen && (
                              <div className="border-t border-border bg-muted/40 px-2.5 py-2" dir="ltr">
                                <pre className="whitespace-pre-wrap break-all font-mono text-[10px] leading-4 text-muted-foreground">
                                  {call.detail}
                                </pre>
                              </div>
                            )}
                          </div>
                        </li>
                      );
                    })}
                  </ol>
                </div>
              )}
            </div>
          )}

          {answer && (
            <p className="mt-3 rounded-lg border border-border bg-muted/40 p-3 text-xs leading-6 text-foreground">
              {answer}
            </p>
          )}
        </div>

        <form onSubmit={handleSubmit} className="shrink-0 border-t border-border bg-background p-3">
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder={preset.placeholder}
              className="h-9 min-w-0 flex-1 rounded-lg border border-border bg-card px-3 text-xs text-foreground outline-none placeholder:text-muted-foreground focus-visible:border-primary"
            />
            <button
              type={busy ? "button" : "submit"}
              onClick={busy ? clearTimers : undefined}
              disabled={!busy && !draft.trim()}
              aria-label={busy ? "Stop" : "Send"}
              className="flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-lg bg-primary text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-40"
            >
              {busy ? <Square className="size-3.5 fill-current" /> : <ArrowUp className="size-4" />}
            </button>
          </div>
          <div className="mt-2 flex items-center justify-between text-[10px] text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <Workflow className="size-3 text-primary" />
              {preset.workspace}
            </span>
            <button
              type="button"
              onClick={() => runSimulation(preset.task)}
              className="inline-flex cursor-pointer items-center gap-1 font-medium text-foreground hover:text-primary"
            >
              <RotateCcw className="size-3" />
              {preset.replay}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default AgentToolTimelineShowcase;

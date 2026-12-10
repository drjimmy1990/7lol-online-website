"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { QUESTION_MIN, normalizeContact } from "@/lib/contact-format";
import "./ask-widget.css";

type Step = "question" | "name" | "contact" | "sending" | "done" | "failed";
interface Msg {
  from: "us" | "you";
  text: string;
  link?: { href: string; label: string };
}

const HIDDEN_ON = ["/admin", "/start"];
const STARTERS = ["محتاج سيستم لشغلي", "عايز موقع أو تطبيق", "عندي سؤال عن مقال"];
// keeps a phone number or email in its own direction inside an Arabic sentence
const iso = (s: string) => `\u2066${s}\u2069`;
const FIRST: Msg = { from: "us", text: "اكتب سؤالك عن مشروعك، أو عن أي حاجة قريتها هنا." };

const PLACEHOLDER: Record<Step, string> = {
  question: "اكتب سؤالك…",
  name: "اسمك",
  contact: "رقم واتساب أو إيميل",
  sending: "",
  done: "",
  failed: "",
};

/**
 * «عندك سؤال؟»: a small chat that takes a question, a name and a way to reply, then sends it
 * to /api/ask. People on the team answer; nothing here pretends to be an assistant.
 */
export function AskWidget({ whatsapp }: { whatsapp: string | null }) {
  const pathname = usePathname() || "/";
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<Step>("question");
  const [msgs, setMsgs] = useState<Msg[]>([FIRST]);
  const [draft, setDraft] = useState("");
  const [trap, setTrap] = useState("");
  const answers = useRef({ question: "", name: "", contact: "" });
  const panelId = useId();
  const launcher = useRef<HTMLButtonElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const log = useRef<HTMLDivElement>(null);

  const say = useCallback((...m: Msg[]) => setMsgs((list) => [...list, ...m]), []);

  useEffect(() => {
    log.current?.scrollTo({ top: log.current.scrollHeight });
  }, [msgs, step]);

  useEffect(() => {
    if (!open) return;
    // a phone keyboard would cover the conversation, so only fine pointers get the focus
    if (window.matchMedia("(pointer: fine)").matches) input.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        launcher.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, step]);

  if (HIDDEN_ON.some((p) => pathname === p || pathname.startsWith(p + "/"))) return null;

  async function send() {
    const a = answers.current;
    setStep("sending");
    try {
      const res = await fetch("/api/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...a, page: pathname, website: trap }),
      });
      if (res.ok) {
        say({ from: "us", text: `وصل سؤالك. هنرد عليك على ${iso(a.contact)} في أقرب وقت.` });
        setStep("done");
        return;
      }
      if (res.status === 429) {
        say({ from: "us", text: "بعتّ أسئلة كتير ورا بعض. استنى شوية وجرّب تاني." });
        setStep("done");
        return;
      }
      throw new Error(String(res.status));
    } catch {
      const wa = whatsapp
        ? { href: `${whatsapp}?text=${encodeURIComponent(a.question)}`, label: "ابعته على الواتساب" }
        : undefined;
      say({ from: "us", text: "السؤال موصلش، فيه مشكلة عندنا. جرّب تاني بعد شوية.", link: wa });
      setStep("failed");
    }
  }

  function submit(text: string) {
    const value = text.trim();
    if (!value || step === "sending" || step === "done" || step === "failed") return;
    setDraft("");
    const a = answers.current;

    if (step === "question") {
      if (value.length < QUESTION_MIN) {
        say({ from: "us", text: "اكتب سؤالك بتفاصيل أكتر شوية." });
        setDraft(value); // keep what they typed so they can add to it
        return;
      }
      a.question = value;
      say({ from: "you", text: value });
      if (a.name && a.contact) {
        void send();
        return;
      }
      say({ from: "us", text: "تمام. اسمك إيه؟" });
      setStep("name");
      return;
    }
    if (step === "name") {
      if (value.length < 2) {
        say({ from: "us", text: "اكتب اسمك، حرفين على الأقل." });
        setDraft(value); // keep what they typed so they can add to it
        return;
      }
      a.name = value.slice(0, 80);
      say({ from: "you", text: a.name }, { from: "us", text: `أهلاً يا ${a.name}. نرد عليك فين؟ اكتب رقم واتساب أو إيميل.` });
      setStep("contact");
      return;
    }
    if (step === "contact") {
      const contact = normalizeContact(value);
      say({ from: "you", text: value });
      if (!contact) {
        say({ from: "us", text: "الرقم أو الإيميل ده مش مظبوط. اكتبه تاني." });
        return;
      }
      a.contact = contact;
      void send();
    }
  }

  function another() {
    answers.current.question = "";
    say({ from: "us", text: "اكتب سؤالك الجديد." });
    setStep("question");
  }

  const busy = step === "sending";

  return (
    <div className="ask" data-open={open || undefined}>
      {open && (
        <div className="ask-panel" id={panelId} role="dialog" aria-label="اسألنا" data-lenis-prevent>
          <div className="ask-head">
            <div>
              <b>اسألنا</b>
              <span>بيرد عليك حد من الفريق بنفسه.</span>
            </div>
            <button
              type="button"
              className="ask-x"
              aria-label="اقفل"
              onClick={() => {
                setOpen(false);
                launcher.current?.focus();
              }}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          </div>

          <div className="ask-log" ref={log} aria-live="polite" data-lenis-prevent>
            {msgs.map((m, i) => (
              <p key={i} className={`ask-msg ${m.from}`} dir={m.from === "you" ? "auto" : undefined}>
                {m.text}
                {m.link && (
                  <a href={m.link.href} target="_blank" rel="noopener noreferrer">
                    {m.link.label}
                  </a>
                )}
              </p>
            ))}
            {busy && (
              <p className="ask-msg us ask-dots" aria-label="بيتبعت">
                <i />
                <i />
                <i />
              </p>
            )}
            {step === "question" && msgs.length === 1 && (
              <div className="ask-starters">
                {STARTERS.map((s) => (
                  <button key={s} type="button" onClick={() => submit(s)}>
                    {s}
                  </button>
                ))}
              </div>
            )}
          </div>

          {step === "done" || step === "failed" ? (
            <div className="ask-foot">
              <button type="button" className="ask-again" onClick={step === "done" ? another : () => void send()}>
                {step === "done" ? "سؤال تاني" : "جرّب تاني"}
              </button>
            </div>
          ) : (
            <form
              className="ask-form"
              onSubmit={(e) => {
                e.preventDefault();
                submit(draft);
              }}
            >
              <label className="ask-sr" htmlFor={`${panelId}-in`}>
                {PLACEHOLDER[step] || "رسالتك"}
              </label>
              <textarea
                id={`${panelId}-in`}
                ref={input}
                rows={1}
                value={draft}
                disabled={busy}
                placeholder={PLACEHOLDER[step]}
                maxLength={step === "question" ? 1500 : 120}
                autoComplete={step === "name" ? "name" : "off"}
                dir="auto"
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                    e.preventDefault();
                    submit(draft);
                  }
                }}
              />
              <input
                className="ask-trap"
                tabIndex={-1}
                autoComplete="off"
                aria-hidden="true"
                name="website"
                value={trap}
                onChange={(e) => setTrap(e.target.value)}
              />
              <button type="submit" className="ask-send" aria-label="ابعت" disabled={busy || !draft.trim()}>
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M19 12H5M11 6l-6 6 6 6" />
                </svg>
              </button>
            </form>
          )}
        </div>
      )}

      <button
        ref={launcher}
        type="button"
        className="ask-fab"
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        onClick={() => setOpen((v) => !v)}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          {open ? (
            <path d="M6 6l12 12M18 6L6 18" />
          ) : (
            <path d="M20 12a8 8 0 0 1-11.6 7.1L4 20l1-4.2A8 8 0 1 1 20 12z" />
          )}
        </svg>
        <span>عندك سؤال؟</span>
      </button>
    </div>
  );
}

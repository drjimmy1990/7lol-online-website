"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { bareLink, openFullLink, track } from "@/lib/analytics";
import { QUESTION_MIN, normalizeEmail, normalizePhone } from "@/lib/contact-format";
import "./ask-widget.css";

/**
 * «اسألني»: Mohamed's face in squares on a floating button, and a chat behind it.
 * Off (the bot isn't connected): the visitor writes a question, leaves a name and a WhatsApp number,
 * and it lands in the leads inbox through /api/ask. Live (GET /api/chat says so): an assistant
 * answers through /api/chat, always labelled «رد آلي», and hands the visitor to Mohamed when needed;
 * his replies come back here, labelled «محمد».
 */

type From = "you" | "bot" | "human" | "us";
interface Msg {
  id: string;
  from: From;
  text: string;
  link?: { href: string; label: string };
}
interface Who {
  name: string;
  phone: string;
  email: string;
}
type Status = "bot" | "human" | "closed";
type FieldErr = Partial<Record<"name" | "phone" | "email", string>>;

const HIDDEN_ON = ["/admin", "/start"];
const STARTERS = ["محتاج سيستم لشغلي", "عايز موقع أو تطبيق", "عندي سؤال عن مقال"];
const SUB_OFF = "محمد بيرد عليك بنفسه";
const SUB_LIVE = "رد على طول، ومحمد بنفسه لو احتجت";
const HELLO_OFF = "اكتب سؤالك عن مشروعك، أو عن أي حاجة قريتها هنا، ومحمد هيرد عليك.";
const HELLO_LIVE = "أهلاً، أنا مساعد آلي لحلول أونلاين. اسألني عن أي حاجة، ولو محتاج محمد بنفسه هوصّلك بيه.";
const LABEL: Partial<Record<From, string>> = { bot: "رد آلي", human: "محمد" };
const TOKEN_KEY = "ask.chat";
const WHO_KEY = "ask.who";
const OPENED_KEY = "ask.opened";
const NUDGED_KEY = "ask.nudged";
/** A scene that holds the screen while the page scrolls (components/stick.js) is filling it now. */
const inScene = () => [...document.querySelectorAll(".stick-track")].some((t) => { const r = t.getBoundingClientRect(); return r.top < innerHeight * 0.4 && r.bottom > innerHeight * 0.8; });
/** ...or is about to: the nudge stays for 8 seconds, long enough to scroll into the next one. */
const nearScene = () => [...document.querySelectorAll(".stick-track")].some((t) => { const r = t.getBoundingClientRect(); return r.top < innerHeight * 2 && r.bottom > innerHeight * 0.3; });
// keeps a phone number or email in its own direction inside an Arabic sentence
const iso = (s: string) => `⁦${s}⁩`;
let uid = 0;
const mk = (from: From, text: string, link?: Msg["link"]): Msg => ({ id: `m${++uid}`, from, text, link });

const store = {
  get(k: string, session = false) {
    try {
      return (session ? sessionStorage : localStorage).getItem(k);
    } catch {
      return null;
    }
  },
  set(k: string, v: string | null, session = false) {
    try {
      const s = session ? sessionStorage : localStorage;
      if (v === null) s.removeItem(k);
      else s.setItem(k, v);
    } catch {
      /* private mode */
    }
  },
};

interface Wire {
  seq: number;
  sender: "visitor" | "bot" | "human";
  text: string;
}
const fromWire = (m: Wire): Msg => mk(m.sender === "visitor" ? "you" : m.sender, m.text);

export function AskWidget({ whatsapp }: { whatsapp: string | null }) {
  const pathname = usePathname() || "/";
  const hidden = HIDDEN_ON.some((p) => pathname === p || pathname.startsWith(p + "/"));
  const [open, setOpen] = useState(false);
  const [live, setLive] = useState<boolean | null>(null);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [draft, setDraft] = useState("");
  const [trap, setTrap] = useState("");
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState(false); // the contact card is showing
  const [retry, setRetry] = useState(false); // the last question didn't go through
  const [status, setStatus] = useState<Status>("bot");
  const [token, setToken] = useState<string | null>(null);
  const [unread, setUnread] = useState(false);
  const [nudge, setNudge] = useState(false);
  const [lift, setLift] = useState(0);
  const [mini, setMini] = useState(false);
  const [away, setAway] = useState(false);
  const [who, setWho] = useState<Who>(() => {
    const blank = { name: "", phone: "", email: "" };
    try {
      return { ...blank, ...JSON.parse(store.get(WHO_KEY, true) || "{}") };
    } catch {
      return blank;
    }
  });
  const [errs, setErrs] = useState<FieldErr>({});
  const [pending, setPending] = useState(""); // the question waiting for the contact card (off mode)
  const lastSeq = useRef(0);
  const openRef = useRef(false);
  const probing = useRef<Promise<boolean> | null>(null);
  const panelId = useId();
  const root = useRef<HTMLDivElement>(null);
  const launcher = useRef<HTMLButtonElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const log = useRef<HTMLDivElement>(null);

  const say = useCallback((...m: Msg[]) => setMsgs((list) => [...list, ...m]), []);

  /* is the assistant connected? asked once, at run time (the pages are prerendered) */
  const probe = useCallback(() => {
    if (!probing.current) {
      probing.current = fetch("/api/chat", { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : { live: false }))
        .then((j: { live?: boolean }) => j.live === true)
        .catch(() => false)
        .then((on) => {
          setLive(on);
          return on;
        });
    }
    return probing.current;
  }, []);

  useEffect(() => {
    openRef.current = open;
  }, [open]);

  /* «كلّمنا» opens the chat when the visitor's mic is off */
  useEffect(() => {
    const onOpen = () => {
      setOpen(true);
      setNudge(false);
      setUnread(false);
    };
    window.addEventListener("ask:open", onOpen);
    return () => window.removeEventListener("ask:open", onOpen);
  }, []);

  useEffect(() => {
    const t = window.setTimeout(() => void probe(), 2500);
    return () => window.clearTimeout(t);
  }, [probe]);

  /* live: bring back a conversation from an earlier visit on this device */
  useEffect(() => {
    if (!live) return;
    const saved = store.get(TOKEN_KEY);
    if (!saved) return;
    fetch("/api/chat", { headers: { "x-chat-token": saved }, cache: "no-store" })
      .then(async (r) => {
        if (r.status === 404) return store.set(TOKEN_KEY, null);
        if (!r.ok) return;
        const j = (await r.json()) as { status: Status; messages: Wire[] };
        setToken(saved);
        setStatus(j.status);
        if (j.messages.length) {
          lastSeq.current = j.messages[j.messages.length - 1].seq;
          setMsgs(j.messages.map(fromWire));
        }
      })
      .catch(() => {});
  }, [live]);

  /* live, after the handoff: look for Mohamed's replies (often while open, rarely while closed) */
  useEffect(() => {
    if (!live || status !== "human" || !token) return;
    let timer = 0;
    let stop = false;
    const tick = async () => {
      if (!document.hidden) {
        try {
          const r = await fetch(`/api/chat?after=${lastSeq.current}`, { headers: { "x-chat-token": token }, cache: "no-store" });
          if (r.status === 404) {
            store.set(TOKEN_KEY, null);
            setToken(null);
            return;
          }
          if (r.ok) {
            const j = (await r.json()) as { status: Status; messages: Wire[] };
            const fresh = j.messages.filter((m) => m.seq > lastSeq.current);
            if (fresh.length) {
              lastSeq.current = fresh[fresh.length - 1].seq;
              const theirs = fresh.filter((m) => m.sender !== "visitor");
              if (theirs.length) {
                say(...theirs.map(fromWire));
                if (!openRef.current) setUnread(true);
              }
            }
            if (j.status !== "human") setStatus(j.status);
          }
        } catch {
          /* try again next tick */
        }
      }
      if (!stop) timer = window.setTimeout(tick, openRef.current ? 4000 : 30000);
    };
    timer = window.setTimeout(tick, open ? 4000 : 30000);
    return () => {
      stop = true;
      window.clearTimeout(timer);
    };
  }, [live, status, token, open, say]);

  useEffect(() => {
    log.current?.scrollTo({ top: log.current.scrollHeight });
  }, [msgs, form, busy]);

  useEffect(() => {
    if (!open) return;
    store.set(OPENED_KEY, "1");
    void probe();
    // a phone keyboard would cover the conversation, so only fine pointers get the focus
    if (window.matchMedia("(pointer: fine)").matches && !form) input.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        launcher.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, form, probe]);

  /* keep the launcher off whatever is under it: lift it above, or step aside when there's no room */
  useEffect(() => {
    if (hidden) return;
    let raf = 0;
    let cur = 0;
    const HIT = "a, button, input, select, textarea, [role='button'], .chapter";
    // the top edge of the highest link or button the launcher's box would cover, lifted by dy. A link the size
    // of a card has plenty left to tap: climbing over it put the launcher mid-screen, or nowhere
    const blockerTop = (rest: DOMRect, dy: number, cards = false) => {
      const t = rest.top - dy - 6, btm = rest.bottom - dy + 6, l = rest.left - 6, rr = rest.right + 6;
      let top = Infinity;
      for (const el of document.querySelectorAll(HIT)) {
        if (root.current?.contains(el)) continue;
        const box = el.getBoundingClientRect();
        if (!box.width || !box.height || box.bottom <= t || box.top >= btm || box.right <= l || box.left >= rr) continue;
        if (!cards && box.height > rest.height * 2.5) continue;
        // a link that wraps is several boxes, one per line; check each
        for (const r of el.getClientRects()) {
          if (!r.width || !r.height || r.bottom <= t || r.top >= btm || r.right <= l || r.left >= rr) continue;
          // only if it is really there to tap: on screen at that spot, not hidden or covered
          const x = (Math.max(r.left, l) + Math.min(r.right, rr)) / 2, y = (Math.max(r.top, t) + Math.min(r.bottom, btm)) / 2;
          const at = document.elementsFromPoint(x, y).find((e) => !root.current?.contains(e));
          if (at && (at === el || el.contains(at))) top = Math.min(top, box.top);
        }
      }
      return top;
    };
    const check = () => {
      raf = 0;
      const fab = launcher.current, host = root.current;
      if (!fab || !host || openRef.current) return;
      // where the launcher sits with no lift, from its fixed position (the lift is a transform, and
      // mid-transition the box is somewhere in between)
      const r = fab.getBoundingClientRect(), h = fab.offsetHeight;
      const rest = new DOMRect(r.left, innerHeight - parseFloat(getComputedStyle(host).bottom) - h, r.width, h);
      let want = 0;
      for (let k = 0; k < 4; k++) {
        const top = blockerTop(rest, want);
        if (top === Infinity) break;
        want = rest.bottom - top + 12;
      }
      const gone = want > innerHeight * 0.45;
      const next = gone ? 0 : Math.round(want);
      if (next !== cur) {
        cur = next;
        setLift(next);
      }
      setAway(gone);
      setMini(scrollY > 40 && inScene());
      // the nudge is wider than the launcher: if it lands on a link or a button, it goes
      const tip = host.querySelector(".ask-nudge");
      if (tip && (gone || (innerWidth <= 760 && inScene()) || blockerTop(tip.getBoundingClientRect(), 0, true) !== Infinity)) setNudge(false);
    };
    // at most every 150 ms while scrolling (and once more after it stops): on a slow phone one check
    // can take several milliseconds, too much for every frame, and the lift eases in over 0.35 s anyway
    let wait = 0;
    const kick = () => {
      if (wait) return;
      wait = window.setTimeout(() => {
        wait = 0;
        if (!raf) raf = requestAnimationFrame(check);
      }, 150);
    };
    raf = requestAnimationFrame(check);
    window.addEventListener("scroll", kick, { passive: true });
    window.addEventListener("resize", kick);
    const every = window.setInterval(kick, 1500);
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(wait);
      window.removeEventListener("scroll", kick);
      window.removeEventListener("resize", kick);
      window.clearInterval(every);
    };
  }, [hidden, pathname]);

  /* one small nudge per visitor, once they've scrolled a little */
  useEffect(() => {
    if (hidden || store.get(NUDGED_KEY) || store.get(OPENED_KEY)) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let gone = 0, looked = 0;
    const onScroll = () => {
      // now and then, not on every scroll event: asking where a scene is makes the browser lay the page out
      const now = performance.now();
      if (now - looked < 400) return;
      looked = now;
      if (scrollY < innerHeight * 0.35) return;
      if (innerWidth <= 760 && nearScene()) return; // on a phone it would sit on the scene's own words
      window.removeEventListener("scroll", onScroll);
      store.set(NUDGED_KEY, "1");
      setNudge(true);
      // it says its line and goes; it never stays over the page
      gone = window.setTimeout(() => setNudge(false), 8000);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.clearTimeout(gone);
    };
  }, [hidden]);

  if (hidden) return null;

  const question = pending || [...msgs].reverse().find((m) => m.from === "you")?.text || "";
  const waHref = whatsapp ? `${whatsapp}?text=${encodeURIComponent(question)}` : null;

  function toggle(next: boolean) {
    setOpen(next);
    if (next) {
      track("chat_open");
      setNudge(false);
      setUnread(false);
    }
  }

  function remember(w: Who) {
    setWho(w);
    store.set(WHO_KEY, JSON.stringify(w), true);
  }

  async function sendQuestion(q: string, w: Who) {
    setBusy(true);
    setRetry(false);
    try {
      const res = await fetch("/api/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: q, name: w.name, contact: w.phone, email: w.email, page: pathname, website: trap }),
      });
      if (res.ok) {
        track("generate_lead", { lead_source: "chat" });
        setPending("");
        say(mk("us", `وصل سؤالك. محمد هيرد عليك على ${iso(w.phone)} في أقرب وقت.`));
        return;
      }
      if (res.status === 429) {
        say(mk("us", "بعتّ أسئلة كتير ورا بعض. استنى شوية وجرّب تاني."));
        return;
      }
      throw new Error(String(res.status));
    } catch {
      setRetry(true);
      say(
        mk(
          "us",
          "السؤال موصلش، فيه مشكلة عندنا. جرّب تاني بعد شوية.",
          whatsapp ? { href: `${whatsapp}?text=${encodeURIComponent(q)}`, label: "ابعته على الواتساب" } : undefined,
        ),
      );
    } finally {
      setBusy(false);
    }
  }

  async function sendLive(text: string) {
    setBusy(true);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(token ? { "x-chat-token": token } : {}) },
        body: JSON.stringify({ text, page: pathname, website: trap }),
      });
      if (res.status === 429) {
        say(mk("us", "بعتّ رسايل كتير ورا بعض. استنى شوية وجرّب تاني."));
        return;
      }
      if (!res.ok) throw new Error(String(res.status));
      const j = (await res.json()) as {
        live?: boolean;
        token?: string;
        seq?: number;
        replySeq?: number;
        reply?: string;
        handoff?: boolean;
        fallback?: boolean;
        status?: Status;
      };
      if (j.live === false) {
        // the assistant was switched off since the page loaded: back to the plain question
        setLive(false);
        offQuestion(text);
        return;
      }
      if (j.token && j.token !== token) {
        setToken(j.token);
        store.set(TOKEN_KEY, j.token);
      }
      lastSeq.current = Math.max(lastSeq.current, j.seq ?? 0, j.replySeq ?? 0);
      if (j.status) setStatus(j.status);
      if (j.reply) say(mk("bot", j.reply));
      if (j.handoff) {
        say(
          mk(
            "us",
            j.fallback
              ? "مش قادر أرد دلوقتي. سيب اسمك ورقمك، ومحمد هيرد عليك بنفسه."
              : "محمد يقدر يكمّل معاك بنفسه. سيب اسمك ورقمك، وهو هيرد عليك هنا أو على الواتساب.",
          ),
        );
        setForm(true);
      }
    } catch {
      say(mk("us", "الرسالة موصلتش، فيه مشكلة عندنا. جرّب تاني بعد شوية."));
    } finally {
      setBusy(false);
    }
  }

  function offQuestion(q: string) {
    setPending(q);
    if (who.name && who.phone) {
      void sendQuestion(q, who);
      return;
    }
    say(mk("us", "تمام. سيب اسمك ورقمك عشان محمد يرد عليك."));
    setForm(true);
  }

  function submit(text: string) {
    const value = text.trim();
    if (!value || busy) return;
    if (value.length < QUESTION_MIN) {
      say(mk("us", "اكتب سؤالك بتفاصيل أكتر شوية."));
      return;
    }
    setDraft("");
    say(mk("you", value));
    if (live) void sendLive(value);
    else offQuestion(value);
  }

  async function submitCard(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const data = new FormData(e.currentTarget);
    const name = String(data.get("name") || "").trim().slice(0, 80);
    const phone = normalizePhone(String(data.get("phone") || ""));
    const email = normalizeEmail(String(data.get("email") || ""));
    const bad: FieldErr = {};
    if (name.length < 2) bad.name = "اكتب اسمك.";
    if (!("phone" in phone))
      bad.phone =
        phone.error === "country"
          ? `اكتب الرقم بكود البلد: ${iso("+966")} للسعودية أو ${iso("+971")} للإمارات.`
          : "الرقم ده مش مظبوط. اكتب رقم الواتساب بتاعك.";
    if (email === null) bad.email = "الإيميل ده مش مظبوط، أو سيبه فاضي.";
    setErrs(bad);
    if (Object.keys(bad).length || !("phone" in phone) || email === null) return;
    const w = { name, phone: phone.phone, email };
    remember(w);

    if (!live) {
      setForm(false);
      await sendQuestion(question, w);
      return;
    }
    setBusy(true);
    try {
      const res = await fetch("/api/chat/handoff", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(token ? { "x-chat-token": token } : {}) },
        body: JSON.stringify({ name: w.name, phone: w.phone, email: w.email, page: pathname, website: trap }),
      });
      if (res.status === 429) {
        say(mk("us", "بعتّ كتير ورا بعض. استنى شوية وجرّب تاني."));
        return;
      }
      if (res.status === 409) {
        // the assistant was switched off since the page loaded: the question goes to /api/ask instead
        setLive(false);
        setForm(false);
        if (question.trim().length >= QUESTION_MIN) await sendQuestion(question, w);
        else say(mk("us", "اكتب سؤالك هنا، ومحمد هيرد عليك."));
        return;
      }
      if (!res.ok) throw new Error(String(res.status));
      track("generate_lead", { lead_source: "chat" });
      const j = (await res.json()) as { token?: string };
      if (j.token && j.token !== token) {
        setToken(j.token);
        store.set(TOKEN_KEY, j.token);
      }
      setForm(false);
      setStatus("human");
      say(mk("us", `وصّلتك بمحمد. هيرد عليك هنا، أو على الواتساب على ${iso(w.phone)}.`));
    } catch {
      say(
        mk(
          "us",
          "موصلتش لمحمد، فيه مشكلة عندنا. جرّب تاني، أو كلّمه على الواتساب.",
          waHref ? { href: waHref, label: "كلّمه على الواتساب" } : undefined,
        ),
      );
    } finally {
      setBusy(false);
    }
  }

  function close() {
    setOpen(false);
    launcher.current?.focus();
  }

  const sub = live ? SUB_LIVE : SUB_OFF;
  const avatar = (size: number) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img src="/chat/face.webp" srcSet="/chat/face.webp 1x, /chat/face@2x.webp 2x" alt="" width={size} height={size} />
  );

  return (
    <div
      ref={root}
      className="ask"
      data-open={open || undefined}
      data-away={(away && !open) || undefined}
      data-mini={(mini && !open) || undefined}
      style={{ "--a-lift": `${open ? 0 : lift}px` } as React.CSSProperties}
    >
      {open && (
        <div className="ask-panel" id={panelId} role="dialog" aria-label="اسأل محمد" data-lenis-prevent>
          <div className="ask-head">
            <span className="ask-ava">{avatar(40)}</span>
            <div>
              <b>محمد جمال</b>
              <span>{sub}</span>
            </div>
            <button
              type="button"
              className="ask-call"
              onClick={() => {
                setOpen(false);
                window.dispatchEvent(new CustomEvent("call:open"));
              }}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2" />
              </svg>
              كلّمنا
            </button>
            <button type="button" className="ask-x" aria-label="اقفل" onClick={close}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          </div>

          <div className="ask-log" ref={log} aria-live="polite" data-lenis-prevent>
            <p className={`ask-msg ${live ? "bot" : "us"}`}>
              {live && <small>{LABEL.bot}</small>}
              {live ? HELLO_LIVE : HELLO_OFF}
            </p>
            {msgs.map((m) => (
              <p key={m.id} className={`ask-msg ${m.from}`} dir={m.from === "you" ? "auto" : undefined}>
                {LABEL[m.from] && <small>{LABEL[m.from]}</small>}
                {m.text}
                {m.link && (
                  <a
                    href={bareLink(m.link.href)}
                    onClick={(e) => openFullLink(e, m.link!.href)}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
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
            {!msgs.length && !form && (
              <div className="ask-starters">
                {STARTERS.map((s) => (
                  <button key={s} type="button" onClick={() => submit(s)}>
                    {s}
                  </button>
                ))}
              </div>
            )}
            {form && (
              <form className="ask-card" onSubmit={submitCard} noValidate>
                <label>
                  <span>اسمك</span>
                  <input name="name" defaultValue={who.name} autoComplete="name" maxLength={80} aria-invalid={!!errs.name || undefined} />
                  {errs.name && <em>{errs.name}</em>}
                </label>
                <label>
                  <span>رقمك على الواتساب</span>
                  <input
                    name="phone"
                    type="tel"
                    inputMode="tel"
                    dir="ltr"
                    defaultValue={who.phone}
                    autoComplete="tel"
                    maxLength={24}
                    placeholder="01xxxxxxxxx"
                    aria-invalid={!!errs.phone || undefined}
                  />
                  {errs.phone && <em>{errs.phone}</em>}
                </label>
                <label>
                  <span>
                    إيميلك <i>(لو حابب)</i>
                  </span>
                  <input name="email" type="email" dir="ltr" defaultValue={who.email} autoComplete="email" maxLength={160} aria-invalid={!!errs.email || undefined} />
                  {errs.email && <em>{errs.email}</em>}
                </label>
                <button type="submit" className="ask-go" disabled={busy}>
                  ابعت لمحمد
                </button>
                {waHref && (
                  <a className="ask-wa" href={bareLink(waHref)} onClick={(e) => openFullLink(e, waHref)} target="_blank" rel="noopener noreferrer">
                    أو كلّمنا على الواتساب على طول
                  </a>
                )}
              </form>
            )}
          </div>

          {live && status === "human" && waHref && (
            <a
              className="ask-wa ask-wa-foot"
              href={bareLink(waHref)}
              onClick={(e) => openFullLink(e, waHref)}
              target="_blank"
              rel="noopener noreferrer"
            >
              أو كمّل مع محمد على الواتساب
            </a>
          )}
          {live && status !== "human" && !form && (
            <div className="ask-chips">
              <button type="button" onClick={() => setForm(true)}>
                عايز أكلم محمد
              </button>
            </div>
          )}
          {retry && !busy ? (
            <div className="ask-foot">
              <button type="button" className="ask-again" onClick={() => void sendQuestion(question, who)}>
                جرّب تاني
              </button>
            </div>
          ) : (
            !form && (
              <form
                className="ask-form"
                onSubmit={(e) => {
                  e.preventDefault();
                  submit(draft);
                }}
              >
                <label className="ask-sr" htmlFor={`${panelId}-in`}>
                  رسالتك
                </label>
                <textarea
                  id={`${panelId}-in`}
                  ref={input}
                  rows={1}
                  value={draft}
                  disabled={busy}
                  placeholder={live ? "اكتب رسالتك…" : "اكتب سؤالك…"}
                  maxLength={1500}
                  autoComplete="off"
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
            )
          )}
        </div>
      )}

      {nudge && !open && (
        <div className="ask-nudge" role="status">
          <button type="button" className="ask-nudge-t" onClick={() => toggle(true)}>
            عندك سؤال عن مشروعك؟ اسألني هنا.
          </button>
          <button type="button" className="ask-nudge-x" aria-label="اقفل" onClick={() => setNudge(false)}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </div>
      )}

      <button
        ref={launcher}
        type="button"
        className="ask-fab"
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        aria-label={open ? "اقفل الشات" : mini ? "اسألني" : undefined}
        tabIndex={away && !open ? -1 : undefined}
        onClick={() => toggle(!open)}
      >
        <span className="ask-ava">
          {avatar(36)}
          <i className="ask-on" aria-hidden="true" />
        </span>
        <span className="ask-fab-t">
          <b>{open ? "اقفل" : "اسألني"}</b>
          <small>{sub}</small>
        </span>
        {unread && !open && <i className="ask-badge" aria-label="محمد رد عليك" />}
      </button>
    </div>
  );
}

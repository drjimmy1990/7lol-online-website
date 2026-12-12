"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { CALL_PROMPTS, promptUrl, type PromptId } from "@/lib/call/prompts";
import { normalizeEmail, normalizePhone } from "@/lib/contact-format";
import "./call-sheet.css";

/**
 * «كلّمنا»: a short recorded menu, then a voice message for Mohamed. [1] is the assistant (off in
 * phase 1), [3] leaves a message: name and number, the mic, up to two minutes, listen, send.
 * Opened by CallMount, which made the AudioContext inside the visitor's tap (iPhone plays sound
 * only from a tap, and the prompts come after awaits).
 */

type Stage =
  | "menu"
  | "down"
  | "card"
  | "mic"
  | "recording"
  | "review"
  | "sending"
  | "sent"
  | "send_failed"
  | "mic_denied"
  | "error";

interface Take {
  blob: Blob;
  url: string;
  seconds: number;
}
type FieldErr = Partial<Record<"name" | "phone" | "email", string>>;

const MAX_SECONDS = 120;
const TYPES = ["audio/webm;codecs=opus", "audio/ogg;codecs=opus", "audio/mp4"];
// the chat's contact card keeps the same details, so a visitor types them once
const WHO_KEY = "ask.who";
const DENIED = "المايك مقفول. تقدر تكتبلنا في الشات أو تكلّمنا على الواتساب.";
const FAILED = "ماوصلتش، جرّب تاني.";
// keeps a phone number inside an Arabic sentence in its own direction
const iso = (s: string) => `⁦${s}⁩`;
const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

/* ───────── the recorded prompts ───────── */

// decoded once per page; null when the file isn't there (before the prompts are recorded)
const decoded = new Map<PromptId, Promise<AudioBuffer | null>>();
function loadPrompt(ctx: AudioContext, id: PromptId): Promise<AudioBuffer | null> {
  let p = decoded.get(id);
  if (!p) {
    p = fetch(promptUrl(id))
      .then((r) => (r.ok ? r.arrayBuffer() : null))
      .then((b) => (b ? ctx.decodeAudioData(b) : null))
      .catch(() => null);
    decoded.set(id, p);
  }
  return p;
}

function wait(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve) => {
    if (signal.aborted) return resolve();
    const done = () => {
      clearTimeout(timer);
      signal.removeEventListener("abort", done);
      resolve();
    };
    const timer = setTimeout(done, ms);
    signal.addEventListener("abort", done);
  });
}

/** Plays one prompt. Missing, blocked or silent audio waits as long as reading the line takes. */
async function playPrompt(ctx: AudioContext | null, id: PromptId, signal: AbortSignal): Promise<void> {
  const reading = Math.max(1500, 70 * CALL_PROMPTS[id].length);
  const buffer = ctx ? await loadPrompt(ctx, id) : null;
  if (signal.aborted) return;
  if (!ctx || !buffer || ctx.state === "closed") return wait(reading, signal);
  await new Promise<void>((resolve) => {
    const src = ctx.createBufferSource();
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      clearTimeout(guard);
      signal.removeEventListener("abort", stop);
      resolve();
    };
    const stop = () => {
      try {
        src.stop();
      } catch {
        /* not started */
      }
      finish();
    };
    // a context the browser keeps suspended never ends a source: don't wait on it forever
    const guard = setTimeout(finish, buffer.duration * 1000 + 1500);
    src.buffer = buffer;
    src.connect(ctx.destination);
    src.onended = finish;
    signal.addEventListener("abort", stop);
    try {
      src.start();
    } catch {
      finish();
    }
  });
}

/* ───────── the sheet ───────── */

export default function CallSheet({
  whatsapp,
  audio,
  onClose,
}: {
  whatsapp: string | null;
  audio: AudioContext | null;
  onClose: () => void;
}) {
  const pathname = usePathname() || "/";
  const [stage, setStage] = useState<Stage>("menu");
  const [line, setLine] = useState(CALL_PROMPTS.welcome);
  const [errs, setErrs] = useState<FieldErr>({});
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [take, setTake] = useState<Take | null>(null);
  const [who] = useState(() => {
    try {
      return { name: "", phone: "", email: "", ...JSON.parse(sessionStorage.getItem(WHO_KEY) || "{}") } as {
        name: string;
        phone: string;
        email: string;
      };
    } catch {
      return { name: "", phone: "", email: "" };
    }
  });

  const root = useRef<HTMLDivElement>(null);
  const stageRef = useRef<Stage>("menu");
  const token = useRef<string | null>(null);
  const sent = useRef(false);
  const closed = useRef(false);
  const seq = useRef<AbortController | null>(null);
  const stream = useRef<MediaStream | null>(null);
  const recorder = useRef<MediaRecorder | null>(null);
  const chunks = useRef<Blob[]>([]);
  const startedAt = useRef(0);
  const takeUrl = useRef<string | null>(null);

  const go = useCallback((next: Stage) => {
    stageRef.current = next;
    setStage(next);
  }, []);

  /** Plays prompts in turn, showing each line; false when something else took over. */
  const speak = useCallback(
    async (ids: PromptId[]) => {
      seq.current?.abort();
      const ctrl = new AbortController();
      seq.current = ctrl;
      for (const id of ids) {
        if (ctrl.signal.aborted) return false;
        setLine(CALL_PROMPTS[id]);
        await playPrompt(audio, id, ctrl.signal);
      }
      return !ctrl.signal.aborted;
    },
    [audio],
  );
  const hush = useCallback(() => seq.current?.abort(), []);

  const stopStream = useCallback(() => {
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null;
  }, []);

  /** An open call with a name and number but no message becomes a missed call, once. */
  const beacon = useCallback((t: string) => {
    token.current = null;
    try {
      navigator.sendBeacon("/api/call/end", JSON.stringify({ token: t }));
    } catch {
      /* the page is going away anyway */
    }
  }, []);

  // while the message is sending, send() decides once it hears back; leaving the page then
  // aborts the upload, and the server's sweep ends that call
  const endCall = useCallback(() => {
    const t = token.current;
    if (!t || sent.current || stageRef.current === "sending") return;
    beacon(t);
  }, [beacon]);

  const close = useCallback(() => {
    if (closed.current) return;
    closed.current = true;
    endCall();
    hush();
    if (recorder.current?.state === "recording") recorder.current.stop();
    stopStream();
    onClose();
  }, [endCall, hush, stopStream, onClose]);

  const fail = useCallback(() => {
    go("error");
    void speak(["error"]);
  }, [go, speak]);

  /* the menu plays once the sheet is up */
  useEffect(() => {
    const t = window.setTimeout(() => void speak(["welcome", "opt_ai", "opt_voicemail"]), 0);
    return () => {
      window.clearTimeout(t);
      seq.current?.abort();
    };
  }, [speak]);

  /* leaving the page is closing the call; and everything stops when the sheet goes */
  useEffect(() => {
    // development mounts twice; the second mount is the open sheet again
    closed.current = false;
    window.addEventListener("pagehide", endCall);
    return () => {
      window.removeEventListener("pagehide", endCall);
      closed.current = true;
      if (recorder.current?.state === "recording") recorder.current.stop();
      stream.current?.getTracks().forEach((t) => t.stop());
      if (takeUrl.current) URL.revokeObjectURL(takeUrl.current);
    };
  }, [endCall]);

  /* focus stays in the sheet: into it when it opens or when the focused part goes away */
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    if (stage === "card") el.querySelector<HTMLInputElement>('input[name="name"]')?.focus();
    else if (!el.contains(document.activeElement)) el.focus();
  }, [stage]);

  /* the counter, and the stop at two minutes */
  useEffect(() => {
    if (stage !== "recording") return;
    const timer = window.setInterval(() => {
      const s = Math.min(MAX_SECONDS, Math.floor((Date.now() - startedAt.current) / 1000));
      setElapsed(s);
      if (s >= MAX_SECONDS && recorder.current?.state === "recording") recorder.current.stop();
    }, 250);
    return () => window.clearInterval(timer);
  }, [stage]);

  const choose = useCallback(
    async (option: 1 | 3) => {
      if (option === 3) {
        hush();
        go("card");
        setLine("سيب اسمك ورقمك عشان محمد يرجعلك.");
        return;
      }
      go("down");
      if (await speak(["ai_down"])) {
        go("menu");
        void speak(["opt_ai", "opt_voicemail"]);
      }
    },
    [go, hush, speak],
  );

  function startRecording() {
    const s = stream.current;
    if (!s) return;
    const type = TYPES.find((t) => typeof MediaRecorder.isTypeSupported === "function" && MediaRecorder.isTypeSupported(t));
    let rec: MediaRecorder;
    try {
      rec = new MediaRecorder(s, { ...(type ? { mimeType: type } : {}), audioBitsPerSecond: 32000 });
    } catch {
      stopStream();
      fail();
      return;
    }
    chunks.current = [];
    rec.ondataavailable = (e) => {
      if (e.data.size) chunks.current.push(e.data);
    };
    rec.onstop = () => {
      stopStream();
      if (closed.current) return;
      const blob = new Blob(chunks.current, { type: rec.mimeType || type || "audio/webm" });
      const seconds = Math.min(MAX_SECONDS, Math.max(1, Math.round((Date.now() - startedAt.current) / 1000)));
      if (takeUrl.current) URL.revokeObjectURL(takeUrl.current);
      const url = URL.createObjectURL(blob);
      takeUrl.current = url;
      setTake({ blob, url, seconds });
      setLine("اسمع رسالتك، ولو تمام ابعتها.");
      go("review");
    };
    recorder.current = rec;
    startedAt.current = Date.now();
    setElapsed(0);
    rec.start(1000);
    setLine("بنسجّل… اتكلم براحتك، ولما تخلّص دوس «خلّصت».");
    go("recording");
  }

  async function beep() {
    if (audio && audio.state !== "closed") {
      try {
        await audio.resume();
        const osc = audio.createOscillator();
        const gain = audio.createGain();
        osc.frequency.value = 1000;
        gain.gain.value = 0.2;
        osc.connect(gain).connect(audio.destination);
        osc.start();
        osc.stop(audio.currentTime + 0.25);
      } catch {
        /* no beep, the recording still starts */
      }
    }
    await new Promise((r) => setTimeout(r, 300));
  }

  async function openMic(firstTime: boolean) {
    go("mic");
    setLine("اسمح للمتصفح يستخدم المايك.");
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      go("mic_denied");
      setLine(DENIED);
      return;
    }
    try {
      stream.current = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      if (closed.current) return;
      go("mic_denied");
      setLine(DENIED);
      return;
    }
    if (closed.current) return stopStream();
    if (firstTime && !(await speak(["after_beep"]))) return;
    if (closed.current) return;
    await beep();
    if (closed.current) return stopStream();
    startRecording();
  }

  async function submitCard(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    // a fresh tap: wake the sound again before anything is awaited (iPhone)
    void audio?.resume().catch(() => {});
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
    setNote("");
    if (Object.keys(bad).length || !("phone" in phone) || email === null) return;

    try {
      sessionStorage.setItem(WHO_KEY, JSON.stringify({ name, phone: phone.phone, email }));
    } catch {
      /* private mode */
    }
    setBusy(true);
    try {
      const res = await fetch("/api/call/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind: "voicemail", name, phone: phone.phone, email, page: pathname, website: data.get("website") || "" }),
      });
      if (closed.current) return;
      if (res.status === 429) {
        setNote("اتصلت كتير ورا بعض. استنى شوية وجرّب تاني.");
        return;
      }
      const j = (await res.json().catch(() => ({}))) as { token?: string; error?: string };
      if (res.status === 400 && (j.error === "contact" || j.error === "email")) {
        setErrs(j.error === "contact" ? { phone: "الرقم ده مش مظبوط. اكتب رقم الواتساب بتاعك." } : { email: "الإيميل ده مش مظبوط، أو سيبه فاضي." });
        return;
      }
      if (!res.ok || !j.token) throw new Error(String(res.status));
      token.current = j.token;
    } catch {
      if (!closed.current) fail();
      return;
    } finally {
      setBusy(false);
    }
    await openMic(true);
  }

  function stopRecording() {
    if (recorder.current?.state === "recording") recorder.current.stop();
  }

  function again() {
    if (takeUrl.current) URL.revokeObjectURL(takeUrl.current);
    takeUrl.current = null;
    setTake(null);
    void openMic(false);
  }

  async function send() {
    const t = token.current;
    if (!take || !t) return fail();
    hush();
    go("sending");
    setLine("بنبعت رسالتك…");
    const ext = take.blob.type.includes("mp4") ? "m4a" : take.blob.type.includes("ogg") ? "ogg" : "webm";
    const form = new FormData();
    form.append("audio", take.blob, `message.${ext}`);
    form.append("seconds", String(take.seconds));
    let status = 0;
    try {
      const res = await fetch("/api/call/voicemail", { method: "POST", headers: { "x-call-token": t }, body: form });
      status = res.status;
    } catch {
      status = 0;
    }
    const landed = status === 201 || status === 200;
    if (closed.current) {
      // closed while it was sending: if it didn't land, the call ends as a missed call now
      if (!landed && token.current === t) beacon(t);
      return;
    }
    if (landed) {
      sent.current = true;
      token.current = null;
      go("sent");
      void speak(["sent", "bye"]);
      return;
    }
    // the call is gone or closed: a retry can't help
    if (status === 404 || status === 409) return fail();
    go("send_failed");
    setLine(FAILED);
  }

  function openChat() {
    close();
    window.dispatchEvent(new CustomEvent("ask:open"));
  }

  /* Esc, keeping Tab inside, and 1 and 3 in the menu (also on an Arabic keyboard) */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        close();
        return;
      }
      const el = root.current;
      if (e.key === "Tab" && el) {
        const items = [...el.querySelectorAll<HTMLElement>("button:not([disabled]), a[href], input, audio[controls]")];
        if (!items.length) return;
        const first = items[0];
        const last = items[items.length - 1];
        if (e.shiftKey && (document.activeElement === first || document.activeElement === el)) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
        return;
      }
      if (stageRef.current !== "menu" && stageRef.current !== "down") return;
      if (e.ctrlKey || e.metaKey || e.altKey || (e.target as HTMLElement | null)?.closest?.("input, textarea")) return;
      if (e.code === "Digit1" || e.code === "Numpad1" || e.key === "1" || e.key === "١") {
        e.preventDefault();
        void choose(1);
      } else if (e.code === "Digit3" || e.code === "Numpad3" || e.key === "3" || e.key === "٣") {
        e.preventDefault();
        void choose(3);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [close, choose]);

  const wa = whatsapp ? (
    <a className="cs-wa" href={whatsapp} target="_blank" rel="noopener noreferrer">
      كلّمنا على الواتساب
    </a>
  ) : null;
  const closeBtn = (
    <button type="button" className="cs-ghost" onClick={close}>
      قفل
    </button>
  );

  return (
    <div className="callsheet" data-lenis-prevent>
      <div
        ref={root}
        className="cs-panel"
        role="dialog"
        aria-modal="true"
        aria-label="كلّمنا"
        tabIndex={-1}
        dir="rtl"
        lang="ar"
        data-stage={stage}
      >
        <div className="cs-head">
          <span className="cs-ava">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/chat/face.webp" srcSet="/chat/face.webp 1x, /chat/face@2x.webp 2x" alt="" width={40} height={40} />
          </span>
          <div>
            <b>كلّمنا</b>
            <span>حلول أونلاين · محمد جمال</span>
          </div>
          <button type="button" className="cs-x" aria-label="اقفل" onClick={close}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </div>

        <p className="cs-line" aria-live="polite">
          {line}
        </p>

        <div className="cs-body">
          {(stage === "menu" || stage === "down") && (
            <div className="cs-menu">
              {stage === "menu" && (
                <button type="button" className="cs-opt" onClick={() => void choose(1)}>
                  <kbd>1</kbd>
                  <span>
                    المساعد الذكي
                    <small>لسه بنجهّزه</small>
                  </span>
                </button>
              )}
              <button type="button" className="cs-opt" onClick={() => void choose(3)}>
                <kbd>3</kbd>
                <span>
                  سيب رسالة صوتية
                  <small>لحد دقيقتين، ومحمد يرجعلك</small>
                </span>
              </button>
              <p className="cs-hint">دوس على اختيار، أو اكتب رقمه.</p>
            </div>
          )}

          {stage === "card" && (
            <form className="cs-card" onSubmit={submitCard} noValidate>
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
              <input className="cs-trap" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" />
              {note && <em>{note}</em>}
              <button type="submit" className="cs-go" disabled={busy}>
                كمّل وسجّل رسالتك
              </button>
            </form>
          )}

          {stage === "mic" && <div className="cs-wait" aria-hidden="true" />}

          {stage === "recording" && (
            <div className="cs-rec">
              <p className="cs-clock">
                <i aria-hidden="true" />
                <span>{clock(elapsed)}</span> / {clock(MAX_SECONDS)}
              </p>
              <button type="button" className="cs-go" onClick={stopRecording}>
                خلّصت
              </button>
            </div>
          )}

          {(stage === "review" || stage === "send_failed") && take && (
            <div className="cs-review">
              <audio controls src={take.url} preload="metadata" />
              {stage === "send_failed" && <p className="cs-warn">{FAILED}</p>}
              <div className="cs-row">
                <button type="button" className="cs-go" onClick={() => void send()}>
                  {stage === "send_failed" ? "جرّب تاني" : "ابعت"}
                </button>
                <button type="button" className="cs-ghost" onClick={again}>
                  سجّل تاني
                </button>
              </div>
              {stage === "send_failed" && closeBtn}
            </div>
          )}

          {stage === "sending" && <div className="cs-wait" aria-hidden="true" />}

          {stage === "sent" && <div className="cs-row">{closeBtn}</div>}

          {stage === "mic_denied" && (
            <div className="cs-col">
              <button type="button" className="cs-go" onClick={openChat}>
                اكتبلنا في الشات
              </button>
              {wa}
            </div>
          )}

          {stage === "error" && (
            <div className="cs-col">
              {wa}
              {closeBtn}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

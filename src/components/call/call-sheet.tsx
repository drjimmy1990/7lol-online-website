"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { track } from "@/lib/analytics";
import { CALL_PROMPTS, promptUrl, type PromptId } from "@/lib/call/prompts";
import { normalizeEmail, normalizePhone } from "@/lib/contact-format";
import type { Conversation as AiConversation } from "@elevenlabs/client";
import { aiEnd } from "./ai-end";
import { ringTone, startLiveCall, type LiveCall, type LiveEvent } from "./live-call";
import "./call-sheet.css";

/**
 * «كلّمنا»: a short recorded menu. [1] is the voice assistant (ElevenLabs, over WebRTC, loaded only
 * when chosen), [2] rings Mohamed himself (WebRTC to his admin page; only when he can take a call
 * now), [3] leaves a message for Mohamed: name and number, the mic, up to two minutes, listen, send.
 * The assistant can hand the visitor to [2] (its transfer_to_mohamed tool). When Mohamed can't
 * answer, the visitor leaves a voice message on the same call.
 * Opened by CallMount, which made the AudioContext inside the visitor's tap (iPhone plays sound
 * only from a tap, and the prompts come after awaits).
 */

type Stage =
  | "menu"
  | "down"
  | "ai_wait"
  | "ai"
  | "ai_card"
  | "ai_done"
  | "live_card"
  | "live_wait"
  | "live_ring"
  | "live_talk"
  | "live_done"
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
type Who = { name: string; phone: string; email: string; website: string };

const MAX_SECONDS = 120;
const TYPES = ["audio/webm;codecs=opus", "audio/ogg;codecs=opus", "audio/mp4"];
// the chat's contact card keeps the same details, so a visitor types them once
const WHO_KEY = "ask.who";
const DENIED = "المايك مقفول. تقدر تكتبلنا في الشات أو تكلّمنا على الواتساب.";
const FAILED = "ماوصلتش، جرّب تاني.";
// keeps a phone number inside an Arabic sentence in its own direction
const iso = (s: string) => `⁦${s}⁩`;
const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
// the SDK's audio worklets, served from here so the CSP needs no blob: scripts
const WORKLETS = { rawAudioProcessor: "/elevenlabs/rawAudioProcessor.js", audioConcatProcessor: "/elevenlabs/audioConcatProcessor.js" };
// the agent waits 120 s for the card; the sheet answers a little before
const CARD_WAIT_MS = 110_000;
const PHONE_ERR = "الرقم ده مش مظبوط. اكتب رقم الواتساب بتاعك.";
const EMAIL_ERR = "الإيميل ده مش مظبوط، أو سيبه فاضي.";
const TOO_MANY = "اتصلت كتير ورا بعض. استنى شوية وجرّب تاني.";
const NO_AUDIO = "الصوت ماوصلش بينكم. سيب رسالة صوتية، ومحمد هيرجعلك.";
// what the assistant heard, as passed on to Mohamed when it hands the call over: its last part
const CONTEXT_MAX = 1500;
// the assistant's lines kept for Mohamed when it hands the visitor over
const SAID_MAX = 40;
// after transfer_to_mohamed says yes, the agent finishes its line; this long at most
const TRANSFER_WAIT_MS = 6000;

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

/* ───────── the contact card: for a voice message, and for the assistant ───────── */

function CardForm({
  onSubmit,
  submitLabel,
  extra,
  who,
  errs,
  note,
  busy,
}: {
  onSubmit: (e: React.FormEvent<HTMLFormElement>) => void;
  submitLabel: string;
  extra?: React.ReactNode;
  who: { name: string; phone: string; email: string };
  errs: FieldErr;
  note: string;
  busy: boolean;
}) {
  return (
    <form className="cs-card" onSubmit={onSubmit} noValidate>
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
                {submitLabel}
              </button>
              {extra}
            </form>
  );
}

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
  const [who, setWho] = useState(() => {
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
  // the assistant
  const [aiOn, setAiOn] = useState<boolean | null>(null);
  const [mode, setMode] = useState<"speaking" | "listening">("listening");
  const [muted, setMuted] = useState(false);
  const conv = useRef<AiConversation | null>(null);
  const connected = useRef(false);
  const cardAnswer = useRef<((result: string) => void) | null>(null);
  // the assistant's call ended with its card open: the card stays until it's sent or skipped
  const afterCall = useRef(false);
  const cardName = useRef<string | null>(null);
  // the assistant's lines so far, and its hand-over to Mohamed
  const said = useRef<string[]>([]);
  const transferring = useRef<"no" | "asked" | "done">("no");
  const transferSpoke = useRef(false);
  const transferTimer = useRef(0);
  // option 2: Mohamed live
  const [ownerOn, setOwnerOn] = useState(false);
  const ownerRef = useRef(false);
  const live = useRef<LiveCall | null>(null);
  const ringing = useRef<(() => void) | null>(null);
  const liveContext = useRef("");
  // the assistant call a hand-over comes from: its row gets the name and number typed to ring him
  const liveFrom = useRef<string | null>(null);
  // the last card's details, for a call that needs them again
  const lastWho = useRef<Who | null>(null);
  // the plain functions the memoised callbacks call, kept current
  const act = useRef({ transfer: () => {}, ring: (w: Who, context: string) => void [w, context] });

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
  const menuIds = useCallback((): PromptId[] => ["opt_ai", ...(ownerRef.current ? (["opt_owner"] as const) : []), "opt_voicemail"], []);

  /** Ends this side of a live call: the ring tone, the connection, the mic. */
  const stopLive = useCallback(() => {
    ringing.current?.();
    ringing.current = null;
    live.current?.stop();
    live.current = null;
  }, []);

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

  /** Ends the assistant's session, if any, and answers a card the agent is still waiting on. */
  const stopAi = useCallback(() => {
    cardAnswer.current?.(JSON.stringify({ status: "skipped" }));
    const c = conv.current;
    conv.current = null;
    if (c) void c.endSession().catch(() => {});
  }, []);

  const close = useCallback(() => {
    if (closed.current) return;
    closed.current = true;
    window.clearTimeout(transferTimer.current);
    endCall();
    stopAi();
    stopLive();
    hush();
    if (recorder.current?.state === "recording") recorder.current.stop();
    stopStream();
    onClose();
  }, [endCall, stopAi, stopLive, hush, stopStream, onClose]);

  const fail = useCallback(() => {
    go("error");
    void speak(["error"]);
  }, [go, speak]);

  /* the menu plays once the sheet is up */
  useEffect(() => {
    // the options are known by the time the welcome ends
    const t = window.setTimeout(async () => {
      if (await speak(["welcome"])) void speak(menuIds());
    }, 0);
    return () => {
      window.clearTimeout(t);
      seq.current?.abort();
    };
  }, [speak, menuIds]);

  /* what options 1 and 2 can do right now */
  useEffect(() => {
    let live = true;
    fetch("/api/call/options", { cache: "no-store" })
      .then((r) => r.json())
      .then((j: { ai?: unknown; owner?: unknown }) => {
        if (!live) return;
        setAiOn(j.ai === true);
        ownerRef.current = j.owner === true;
        setOwnerOn(j.owner === true);
      })
      .catch(() => live && setAiOn(null));
    return () => {
      live = false;
    };
  }, []);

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
      cardAnswer.current?.(JSON.stringify({ status: "skipped" }));
      void conv.current?.endSession().catch(() => {});
      conv.current = null;
      window.clearTimeout(transferTimer.current);
      ringing.current?.();
      live.current?.stop();
    };
  }, [endCall]);

  /* focus stays in the sheet: into it when it opens or when the focused part goes away */
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    if (stage === "card" || stage === "ai_card" || stage === "live_card") el.querySelector<HTMLInputElement>('input[name="name"]')?.focus();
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

  /* the clock while talking to Mohamed */
  useEffect(() => {
    if (stage !== "live_talk") return;
    const timer = window.setInterval(() => setElapsed(Math.floor((Date.now() - startedAt.current) / 1000)), 500);
    return () => window.clearInterval(timer);
  }, [stage]);

  /** The assistant is away: say so, end its call if one was opened, and back to the menu. */
  const aiDown = useCallback(async () => {
    stopAi();
    endCall();
    go("down");
    if (await speak(["ai_down"])) {
      go("menu");
      void speak(menuIds());
    }
  }, [stopAi, endCall, go, speak, menuIds]);

  /** The assistant's call is over: the server is told, and the visitor is thanked. */
  const endAiCall = useCallback(() => {
    afterCall.current = false;
    endCall();
    go("ai_done");
    setLine(cardName.current ? "شكراً إنك كلّمتنا. محمد هيوصله كلامك ويرجعلك." : "شكراً إنك كلّمتنا.");
  }, [endCall, go]);

  const startAi = useCallback(async () => {
    hush();
    // a fresh tap: wake the sound before anything is awaited (iPhone)
    void audio?.resume().catch(() => {});
    connected.current = false;
    afterCall.current = false;
    cardName.current = null;
    said.current = [];
    transferring.current = "no";
    setMuted(false);
    setMode("listening");
    go("ai_wait");
    setLine("بنوصّلك بالمساعد…");

    let got: { available?: boolean; token?: string; conversationToken?: string } = {};
    try {
      const res = await fetch("/api/call/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ page: pathname, website: "" }),
      });
      got = await res.json().catch(() => ({}));
    } catch {
      got = {};
    }
    if (closed.current) return;
    if (!got.available || !got.token || !got.conversationToken) return void aiDown();
    token.current = got.token;

    // the mic first, so a refusal is ours to explain
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error("no mic");
      const s = await navigator.mediaDevices.getUserMedia({ audio: true });
      s.getTracks().forEach((t) => t.stop());
    } catch {
      if (closed.current) return;
      endCall();
      go("mic_denied");
      setLine(DENIED);
      return;
    }
    if (closed.current) return endCall();

    const callToken = got.token;
    try {
      const { Conversation } = await import("@elevenlabs/client");
      if (closed.current) return endCall();
      const c = await Conversation.startSession({
        conversationToken: got.conversationToken,
        connectionType: "webrtc",
        workletPaths: WORKLETS,
        clientTools: {
          show_contact_form: () =>
            new Promise<string>((resolve) => {
              if (cardName.current) return resolve(JSON.stringify({ status: "filled", name: cardName.current }));
              cardAnswer.current?.(JSON.stringify({ status: "skipped" }));
              const timer = window.setTimeout(() => answer(JSON.stringify({ status: "skipped" })), CARD_WAIT_MS);
              const answer = (result: string) => {
                window.clearTimeout(timer);
                if (cardAnswer.current === answer) cardAnswer.current = null;
                if (stageRef.current === "ai_card" && !afterCall.current) go("ai");
                resolve(result);
              };
              cardAnswer.current = answer;
              setErrs({});
              setNote("");
              go("ai_card");
            }),
          transfer_to_mohamed: async (params: { reason?: unknown }) => {
            try {
              const res = await fetch("/api/call/transfer", {
                method: "POST",
                headers: { "Content-Type": "application/json", "x-call-token": callToken },
                body: JSON.stringify({ reason: String(params?.reason ?? "").slice(0, 300) }),
              });
              const j = (await res.json().catch(() => null)) as { ok?: unknown; reason?: unknown } | null;
              if (j?.ok === true && !closed.current) {
                // he can take it: the agent says its line, then the sheet rings him
                transferring.current = "asked";
                transferSpoke.current = false;
                window.clearTimeout(transferTimer.current);
                transferTimer.current = window.setTimeout(() => act.current.transfer(), TRANSFER_WAIT_MS);
              }
              return JSON.stringify(j && typeof j.ok === "boolean" ? j : { ok: false, reason: "busy" });
            } catch {
              return JSON.stringify({ ok: false, reason: "busy" });
            }
          },
        },
        onConnect: () => {
          connected.current = true;
          track("call_start", { call_kind: "assistant" });
          if (!closed.current) go("ai");
        },
        onMessage: ({ message, role }) => {
          if (!message) return;
          said.current = [...said.current, `${role === "agent" ? "المساعد" : "الزائر"}: ${message}`].slice(-SAID_MAX);
          if (role === "agent" && !closed.current) setLine(message);
        },
        onModeChange: ({ mode: m }) => {
          setMode(m === "speaking" ? "speaking" : "listening");
          // the hand-over waits for the agent's last line to end
          if (transferring.current !== "asked") return;
          if (m === "speaking") transferSpoke.current = true;
          else if (transferSpoke.current) act.current.transfer();
        },
        onDisconnect: (details) => {
          conv.current = null;
          // handed over to Mohamed: the sheet already moved on
          if (transferring.current === "done") return;
          const end = aiEnd(
            {
              closed: closed.current,
              connected: connected.current,
              cardOpen: stageRef.current === "ai_card",
              filled: Boolean(cardName.current),
            },
            details,
          );
          // the card stays; the call ends once it's sent or skipped (the server takes a card a
          // few minutes after the call)
          if (end === "keep-card") afterCall.current = true;
          cardAnswer.current?.(JSON.stringify({ status: "skipped" }));
          if (end === "keep-card") return setLine("المكالمة خلصت. سيب اسمك ورقمك وهو يرجعلك.");
          if (end === "away") return void aiDown();
          if (end === "done") endAiCall();
        },
        onError: () => {
          /* onDisconnect follows and decides */
        },
      });
      if (closed.current) {
        void c.endSession().catch(() => {});
        return;
      }
      conv.current = c;
    } catch {
      if (!closed.current) void aiDown();
    }
  }, [audio, hush, go, pathname, aiDown, endCall, endAiCall]);

  const choose = useCallback(
    async (option: 1 | 2 | 3) => {
      if (option === 2) {
        hush();
        liveContext.current = "";
        liveFrom.current = null;
        // the assistant's card already gave the details: ring straight away
        const w = cardName.current ? lastWho.current : null;
        if (w) return void act.current.ring(w, "");
        setErrs({});
        setNote("");
        go("live_card");
        setLine("سيب اسمك ورقمك، ونرن على محمد.");
        return;
      }
      if (option === 3) {
        hush();
        go("card");
        setLine("سيب اسمك ورقمك عشان محمد يرجعلك.");
        return;
      }
      // known to be off: no need to ask the server
      if (aiOn === false) return void aiDown();
      void startAi();
    },
    [go, hush, aiOn, aiDown, startAi],
  );

  function skipCard() {
    if (afterCall.current) return endAiCall();
    cardAnswer.current?.(JSON.stringify({ status: "skipped" }));
  }

  function toggleMute() {
    const next = !muted;
    setMuted(next);
    conv.current?.setMicMuted(next);
    live.current?.setMuted(next);
  }

  function hangUp() {
    const c = conv.current;
    if (!c) return void aiDown();
    void c.endSession().catch(() => {});
  }

  /* ───── option 2: Mohamed live ───── */

  /** The assistant's hand-over: its call ends, and Mohamed rings with what was said so far. */
  function transferNow() {
    if (transferring.current !== "asked") return;
    transferring.current = "done";
    window.clearTimeout(transferTimer.current);
    const c = conv.current;
    conv.current = null;
    cardAnswer.current?.(JSON.stringify({ status: "skipped" }));
    if (c) void c.endSession().catch(() => {});
    // the assistant's call ends here; its summary comes later
    const from = token.current;
    endCall();
    const context = said.current.join("\n").slice(-CONTEXT_MAX);
    const w = cardName.current ? lastWho.current : null;
    if (w) return void ringOwner(w, context, from);
    liveContext.current = context;
    liveFrom.current = from;
    setErrs({});
    setNote("");
    go("live_card");
    setLine("سيب اسمك ورقمك، ونرن على محمد.");
  }

  /** Rings Mohamed: the mic first (his phone rings only for a caller who can talk), then the call. */
  async function ringOwner(w: Who, context: string, from: string | null = null) {
    hush();
    setErrs({});
    setNote("");
    go("live_wait");
    setLine("اسمح للمتصفح يستخدم المايك، ونرن على محمد.");
    let mic: MediaStream;
    try {
      if (!navigator.mediaDevices?.getUserMedia || typeof RTCPeerConnection === "undefined") throw new Error("no WebRTC");
      mic = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      if (closed.current) return;
      go("mic_denied");
      setLine(DENIED);
      return;
    }
    const dropMic = () => mic.getTracks().forEach((t) => t.stop());
    if (closed.current) return dropMic();
    setLine("بنرن على محمد…");

    let status = 0;
    let got: { available?: unknown; token?: unknown; error?: unknown } = {};
    try {
      const res = await fetch("/api/call/live", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: w.name,
          phone: w.phone,
          email: w.email,
          page: pathname,
          website: w.website,
          context,
          ...(from ? { assistantToken: from } : {}),
        }),
      });
      status = res.status;
      got = (await res.json().catch(() => ({}))) ?? {};
    } catch {
      status = 0;
    }
    const callToken = typeof got.token === "string" ? got.token : null;
    if (closed.current) {
      // closed while it was ringing: the call ends as a missed call now
      dropMic();
      if (callToken) beacon(callToken);
      return;
    }
    if (status === 429 || got.error === "contact" || got.error === "email") {
      dropMic();
      go("live_card");
      if (status === 429) setNote(TOO_MANY);
      else setErrs(got.error === "email" ? { email: EMAIL_ERR } : { phone: PHONE_ERR });
      return;
    }
    if (got.available !== true || !callToken) {
      dropMic();
      return void ownerBusy(callToken);
    }
    token.current = callToken;
    sent.current = false;
    setMuted(false);
    go("live_ring");
    track("call_start", { call_kind: "owner" });
    // handed over by the assistant: those details were counted with its card
    if (!from) track("generate_lead", { lead_source: "call" });
    ringing.current = ringTone(audio);
    live.current = startLiveCall({ token: callToken, mic, onEvent: onLive });
  }

  function onLive(e: LiveEvent) {
    if (closed.current) return;
    if (e.type === "answered") {
      ringing.current?.();
      ringing.current = null;
      startedAt.current = e.at;
      setElapsed(0);
      go("live_talk");
      setLine("محمد ردّ… ثانية ونوصّلك.");
      return;
    }
    if (e.type === "talking") return setLine("انت مع محمد دلوقتي.");
    stopLive();
    if (e.type === "busy") return void ownerBusy(token.current, e.reason);
    // over (or broken): the server is told, if it doesn't know yet
    endCall();
    if (e.type === "failed") return fail();
    go("live_done");
    setLine(e.reason === "cap" ? "خلصت النص ساعة. شكراً إنك كلّمتنا." : "شكراً إنك كلّمتنا.");
  }

  /**
   * Mohamed can't answer, or he did and no audio got through ("failed"): a voice message after the
   * beep, on the same call. With no call (the ring never started), the voice-message card, filled in.
   */
  async function ownerBusy(t: string | null, reason = "") {
    stopLive();
    if (!t) {
      go("card");
      setLine("محمد مش فاضي دلوقتي. كمّل وسجّل رسالتك، وهيرجعلك.");
      return;
    }
    token.current = t;
    go("mic");
    if (reason === "failed") {
      // no recorded line says this: the words stay a moment, then the usual beep
      setLine(NO_AUDIO);
      await new Promise((r) => window.setTimeout(r, 2500));
      if (closed.current) return;
      return void openMic(true);
    }
    if (!(await speak(["owner_busy"])) || closed.current) return;
    await openMic(false);
  }

  /** «اقفل» while it rings or during the call. */
  function hangUpLive() {
    const wasRinging = stageRef.current === "live_ring";
    stopLive();
    endCall();
    go("live_done");
    setLine(wasRinging ? "اتقفلت قبل ما محمد يرد. تقدر تسيب رسالة صوتية." : "شكراً إنك كلّمتنا.");
  }

  function submitLiveCard(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    // a fresh tap: wake the sound before anything is awaited (iPhone)
    void audio?.resume().catch(() => {});
    const w = readCard(e.currentTarget);
    if (!w) return;
    const context = liveContext.current;
    const from = liveFrom.current;
    liveContext.current = "";
    void ringOwner(w, context, from);
  }

  // the memoised callbacks (the assistant's tools, the menu) reach these through act
  useEffect(() => {
    act.current = { transfer: transferNow, ring: (w, context) => void ringOwner(w, context) };
  });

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

  /** The card's fields, checked; null (with the errors shown) when something is off. */
  function readCard(form: HTMLFormElement): { name: string; phone: string; email: string; website: string } | null {
    const data = new FormData(form);
    const name = String(data.get("name") || "").trim().slice(0, 80);
    const phone = normalizePhone(String(data.get("phone") || ""));
    const email = normalizeEmail(String(data.get("email") || ""));
    const bad: FieldErr = {};
    if (name.length < 2) bad.name = "اكتب اسمك.";
    if (!("phone" in phone))
      bad.phone = phone.error === "country" ? `اكتب الرقم بكود البلد: ${iso("+966")} للسعودية أو ${iso("+971")} للإمارات.` : PHONE_ERR;
    if (email === null) bad.email = EMAIL_ERR;
    setErrs(bad);
    setNote("");
    if (Object.keys(bad).length || !("phone" in phone) || email === null) return null;
    try {
      sessionStorage.setItem(WHO_KEY, JSON.stringify({ name, phone: phone.phone, email }));
    } catch {
      /* private mode */
    }
    const w = { name, phone: phone.phone, email, website: String(data.get("website") || "") };
    lastWho.current = w;
    setWho({ name, phone: phone.phone, email });
    return w;
  }

  /** The assistant's card: saved on the call (the lead is made there), then the agent goes on. */
  async function submitAiCard(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const who = readCard(e.currentTarget);
    const t = token.current;
    if (!who || !t) return;
    setBusy(true);
    try {
      const res = await fetch("/api/call/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-call-token": t },
        body: JSON.stringify(who),
      });
      if (closed.current) return;
      const j = (await res.json().catch(() => ({}))) as { error?: string };
      if (res.status === 400 && (j.error === "contact" || j.error === "email")) {
        setErrs(j.error === "contact" ? { phone: PHONE_ERR } : { email: EMAIL_ERR });
        return;
      }
      if (res.status === 429) {
        setNote("استنى شوية وجرّب تاني.");
        return;
      }
      if (res.ok || res.status === 409) {
        if (res.ok) track("generate_lead", { lead_source: "call" });
        cardName.current = who.name;
        if (afterCall.current) return endAiCall();
        cardAnswer.current?.(JSON.stringify({ status: "filled", name: who.name }));
        return;
      }
      setNote(FAILED);
    } catch {
      if (!closed.current) setNote(FAILED);
    } finally {
      setBusy(false);
    }
  }

  async function submitCard(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    // a fresh tap: wake the sound again before anything is awaited (iPhone)
    void audio?.resume().catch(() => {});
    const who = readCard(e.currentTarget);
    if (!who) return;
    const { name, email } = who;
    const phone = { phone: who.phone };
    setBusy(true);
    try {
      const res = await fetch("/api/call/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind: "voicemail", name, phone: phone.phone, email, page: pathname, website: who.website }),
      });
      if (closed.current) return;
      if (res.status === 429) {
        setNote("اتصلت كتير ورا بعض. استنى شوية وجرّب تاني.");
        return;
      }
      const j = (await res.json().catch(() => ({}))) as { token?: string; error?: string };
      if (res.status === 400 && (j.error === "contact" || j.error === "email")) {
        setErrs(j.error === "contact" ? { phone: PHONE_ERR } : { email: EMAIL_ERR });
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
      track("generate_lead", { lead_source: "voicemail" });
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

  /* Esc, keeping Tab inside, and 1, 2 and 3 in the menu (also on an Arabic keyboard) */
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
      } else if (ownerRef.current && stageRef.current === "menu" && (e.code === "Digit2" || e.code === "Numpad2" || e.key === "2" || e.key === "٢")) {
        e.preventDefault();
        void choose(2);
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
                    <small>{aiOn === false ? "واقف دلوقتي" : "اسأله عن شغلنا، ويوصّل كلامك لمحمد"}</small>
                  </span>
                </button>
              )}
              {stage === "menu" && ownerOn && (
                <button type="button" className="cs-opt" onClick={() => void choose(2)}>
                  <kbd>2</kbd>
                  <span>
                    كلّم محمد بنفسه
                    <small>مكالمة صوت من المتصفح، لو فاضي دلوقتي</small>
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
            <CardForm onSubmit={submitCard} submitLabel="كمّل وسجّل رسالتك" who={who} errs={errs} note={note} busy={busy} />
          )}

          {stage === "live_card" && (
            <CardForm onSubmit={submitLiveCard} submitLabel="رن على محمد" who={who} errs={errs} note={note} busy={busy} />
          )}

          {stage === "live_wait" && <div className="cs-wait" aria-hidden="true" />}

          {stage === "live_ring" && (
            <div className="cs-ai">
              <p className="cs-mode" data-mode="speaking">
                <i aria-hidden="true" />
                بيرن…
              </p>
              <div className="cs-row">
                <button type="button" className="cs-go cs-hang" onClick={hangUpLive}>
                  اقفل
                </button>
              </div>
            </div>
          )}

          {stage === "live_talk" && (
            <div className="cs-ai">
              <p className="cs-clock">
                <i aria-hidden="true" />
                <span>{clock(elapsed)}</span>
              </p>
              <div className="cs-row">
                <button type="button" className="cs-ghost" aria-pressed={muted} onClick={toggleMute}>
                  {muted ? "افتح المايك" : "اقفل المايك"}
                </button>
                <button type="button" className="cs-go cs-hang" onClick={hangUpLive}>
                  اقفل المكالمة
                </button>
              </div>
            </div>
          )}

          {stage === "live_done" && (
            <div className="cs-row">
              <button type="button" className="cs-go" onClick={() => void choose(3)}>
                سيب رسالة صوتية
              </button>
              {closeBtn}
            </div>
          )}

          {stage === "ai_wait" && <div className="cs-wait" aria-hidden="true" />}

          {stage === "ai" && (
            <div className="cs-ai">
              <p className="cs-mode" data-mode={mode}>
                <i aria-hidden="true" />
                {muted ? "المايك مقفول" : mode === "speaking" ? "المساعد بيتكلم" : "سامعك… اتكلم"}
              </p>
              <div className="cs-row">
                <button type="button" className="cs-ghost" aria-pressed={muted} onClick={toggleMute}>
                  {muted ? "افتح المايك" : "اقفل المايك"}
                </button>
                <button type="button" className="cs-go cs-hang" onClick={hangUp}>
                  اقفل المكالمة
                </button>
              </div>
            </div>
          )}

          {stage === "ai_card" && (
            <CardForm
              onSubmit={submitAiCard}
              submitLabel="ابعت لمحمد"
              who={who}
              errs={errs}
              note={note}
              busy={busy}
              extra={
                <button type="button" className="cs-ghost" onClick={skipCard}>
                  مش دلوقتي
                </button>
              }
            />
          )}

          {stage === "ai_done" && (
            <div className="cs-row">
              <button type="button" className="cs-go" onClick={() => void choose(3)}>
                سيب رسالة صوتية
              </button>
              {closeBtn}
            </div>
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

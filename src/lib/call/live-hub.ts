import crypto from "node:crypto";

/**
 * The live call to Mohamed, in memory: who is ringing, which of his devices answered, and the
 * messages the two browsers trade to connect (offer, answer, ICE). One call at a time. It lives
 * on globalThis, so every route bundle in this process shares it; a restart drops the call (the
 * sweep closes its row). The database hook (`setOnEnd`) records how each call ended; the ring hook
 * (`setOnRingEnd`) hears once when the ringing stops, so paired phones can stop ringing.
 *
 * To the caller: answered {iceServers}, offer, ice, busy {reason}, hangup {reason}.
 * To the devices: hello {streamId, live, ringing}, ring {call, ms}, taken, cancel {reason}, answer, ice, hangup.
 *
 * A page that answered keeps the call through a short drop of its stream: it opens again with the
 * same tab id, and the call follows it to the new stream. Answered calls whose audio never got
 * through end as "failed": the caller is sent to a voice message on the same call.
 */

export type LiveEnd = "answered-ended" | "declined" | "timeout" | "caller-left" | "failed";
export type Send = (event: string, data: unknown) => void;
export interface LiveCallInfo {
  id: string;
  name: string;
  contact: string;
  email: string;
  /** the assistant conversation so far, when the call came from the assistant */
  context: string;
}
/** `failed`: answered, but the audio never got through on this side */
export type AdminMsg = { type: "offer"; sdp: string } | { type: "ice"; candidate: unknown } | { type: "hangup"; failed?: boolean };
export type CallerMsg = { type: "answer"; sdp: string } | { type: "ice"; candidate: unknown } | { type: "hangup"; failed?: boolean };
type OnEnd = (callId: string, how: LiveEnd, times: { answeredAt: number | null; endedAt: number }) => void;
/** How the ringing stopped: someone answered, he declined, nobody answered, or the caller left. */
export type RingEnd = "answered" | "declined" | "timeout" | "caller-left";
type OnRingEnd = (callId: string, why: RingEnd) => void;

const QUEUE_MAX = 100;
// how long an ended call's last word waits for a caller whose stream wasn't open at the end
const LAST_WORD_MS = 2 * 60 * 1000;

interface Live {
  info: LiveCallInfo;
  state: "ringing" | "answered";
  by: string | null;
  /** the answering page's tab id, so the call follows it to a new stream */
  byTab: string | null;
  answeredAt: number | null;
  ringEnds: number;
  caller: Send | null;
  toCaller: [string, unknown][];
  timer: ReturnType<typeof setTimeout> | null;
  grace: ReturnType<typeof setTimeout> | null;
  adminGrace: ReturnType<typeof setTimeout> | null;
  /** the ring hook has heard about this call */
  ringOver: boolean;
}

export function createLiveHub({ ringMs, capMs, graceMs = 15_000 }: { ringMs: number; capMs: number; graceMs?: number }) {
  const admins = new Map<string, { send: Send; tab: string | null }>();
  let call: Live | null = null;
  const lastWords = new Map<string, { words: [string, unknown][]; at: number }>();
  let onEnd: OnEnd | null = null;
  let onRingEnd: OnRingEnd | null = null;

  const safe = (send: Send, event: string, data: unknown) => {
    try {
      send(event, data);
    } catch {
      /* a closed stream: its detach cleans up */
    }
  };
  const toAdmins = (event: string, data: unknown, except?: string) => {
    for (const [id, a] of admins) if (id !== except) safe(a.send, event, data);
  };
  const toCaller = (c: Live, event: string, data: unknown) => {
    if (c.caller) safe(c.caller, event, data);
    else if (c.toCaller.length < QUEUE_MAX) c.toCaller.push([event, data]);
  };
  const clear = (c: Live) => {
    if (c.timer) clearTimeout(c.timer);
    if (c.grace) clearTimeout(c.grace);
    if (c.adminGrace) clearTimeout(c.adminGrace);
    c.timer = c.grace = c.adminGrace = null;
  };
  const end = (c: Live, how: LiveEnd) => {
    if (call !== c) return;
    clear(c);
    call = null;
    // the caller wasn't listening: keep what it was going to hear (busy, hang-up) for a while
    const now = Date.now();
    for (const [id, w] of lastWords) if (now - w.at > LAST_WORD_MS) lastWords.delete(id);
    const words = c.toCaller.filter(([event]) => event === "busy" || event === "hangup");
    if (!c.caller && words.length) lastWords.set(c.info.id, { words, at: now });
    try {
      onEnd?.(c.info.id, how, { answeredAt: c.answeredAt, endedAt: Date.now() });
    } catch {
      /* the hook logs its own errors */
    }
  };
  /** Once per call, when it stops ringing. */
  const ringOver = (c: Live, why: RingEnd) => {
    if (c.ringOver) return;
    c.ringOver = true;
    try {
      onRingEnd?.(c.info.id, why);
    } catch {
      /* the hook logs its own errors */
    }
  };
  const mine = (callId: string) => (call && call.info.id === callId ? call : null);
  const device = (c: Live) => (c.by ? admins.get(c.by)?.send : undefined);
  const ringing = (c: Live) => ({ ...c.info, ms: Math.max(0, c.ringEnds - Date.now()) });
  const timer = (ms: number, fn: () => void) => {
    const t = setTimeout(fn, ms);
    t.unref?.();
    return t;
  };

  /** The caller is gone: while ringing the devices drop the card; in a call, the device hangs up. */
  function callerLeft(callId: string): boolean {
    const c = mine(callId);
    if (!c) return false;
    if (c.state === "ringing") {
      toAdmins("cancel", { callId, reason: "caller-left" });
      ringOver(c, "caller-left");
      end(c, "caller-left");
    } else {
      const send = device(c);
      if (send) safe(send, "hangup", { callId, reason: "caller" });
      end(c, "answered-ended");
    }
    return true;
  }

  /** Answered, but no audio got through: the caller leaves a voice message on the same call. */
  function failed(c: Live) {
    toCaller(c, "busy", { reason: "failed" });
    const send = device(c);
    if (send) safe(send, "hangup", { callId: c.info.id, reason: "failed" });
    end(c, "failed");
  }

  return {
    setOnEnd(fn: OnEnd) {
      onEnd = fn;
    },
    setOnRingEnd(fn: OnRingEnd) {
      onRingEnd = fn;
    },
    /** A device of Mohamed's has the admin open right now. */
    adminOnline: () => admins.size > 0,
    busy: () => call !== null,

    ring(info: LiveCallInfo): boolean {
      if (call) return false;
      const c: Live = {
        info,
        state: "ringing",
        by: null,
        byTab: null,
        answeredAt: null,
        ringEnds: Date.now() + ringMs,
        caller: null,
        toCaller: [],
        timer: null,
        grace: null,
        adminGrace: null,
        ringOver: false,
      };
      call = c;
      c.timer = timer(ringMs, () => {
        toCaller(c, "busy", { reason: "timeout" });
        toAdmins("cancel", { callId: info.id, reason: "timeout" });
        ringOver(c, "timeout");
        end(c, "timeout");
      });
      toAdmins("ring", ringing(c));
      return true;
    },

    /** An admin page's stream. `tab` (a UUID the page keeps while it's open) lets a call it answered follow it to a new stream. */
    attachAdmin(send: Send, tab: string | null = null): { streamId: string; detach: () => void } {
      const streamId = crypto.randomUUID();
      admins.set(streamId, { send, tab });
      const c = call;
      // the page that answered is back: the call moves to this stream
      const back = !!(c && tab && c.state === "answered" && c.byTab === tab);
      if (back && c) {
        c.by = streamId;
        if (c.adminGrace) clearTimeout(c.adminGrace);
        c.adminGrace = null;
      }
      safe(send, "hello", { streamId, live: back && c ? c.info.id : null, ringing: c?.state === "ringing" ? c.info.id : null });
      if (c?.state === "ringing") safe(send, "ring", ringing(c));
      return {
        streamId,
        detach() {
          if (admins.get(streamId)?.send !== send) return;
          admins.delete(streamId);
          const c = call;
          if (!c || c.state !== "answered" || c.by !== streamId) return;
          const bye = () => {
            toCaller(c, "hangup", { reason: "owner" });
            end(c, "answered-ended");
          };
          // a page that can come back gets a moment (its real close sends a hang-up); one that can't ends it now
          if (c.byTab) c.adminGrace = timer(graceMs, () => call === c && c.by === streamId && bye());
          else bye();
        },
      };
    },

    /** The caller's stream. Null when it isn't the call in progress. */
    attachCaller(callId: string, send: Send): (() => void) | null {
      const c = mine(callId);
      if (!c) return null;
      if (c.grace) clearTimeout(c.grace);
      c.grace = null;
      c.caller = send;
      for (const [event, data] of c.toCaller.splice(0)) safe(send, event, data);
      return () => {
        if (c.caller !== send) return;
        c.caller = null;
        // a dropped stream gets a moment to come back; a killed tab doesn't
        if (call === c) c.grace = timer(graceMs, () => callerLeft(callId));
      };
    },

    /** A device takes the call; the first one wins. The caller hears of it from `answered`. */
    answer(callId: string, streamId: string): "ok" | "taken" | "gone" {
      const c = mine(callId);
      const a = admins.get(streamId);
      if (!c || !a) return "gone";
      if (c.state === "answered") return c.by === streamId ? "ok" : "taken";
      c.state = "answered";
      c.by = streamId;
      c.byTab = a.tab;
      c.answeredAt = Date.now();
      if (c.timer) clearTimeout(c.timer);
      c.timer = timer(capMs, () => {
        toCaller(c, "hangup", { reason: "cap" });
        const send = device(c);
        if (send) safe(send, "hangup", { callId, reason: "cap" });
        end(c, "answered-ended");
      });
      toAdmins("taken", { callId }, streamId);
      ringOver(c, "answered");
      return "ok";
    },

    /** Tells the caller he picked up, with the ICE servers made for this call (never before he answers). */
    answered(callId: string, streamId: string, iceServers: unknown[]): boolean {
      const c = mine(callId);
      if (!c || c.state !== "answered" || c.by !== streamId) return false;
      toCaller(c, "answered", { iceServers });
      return true;
    },

    decline(callId: string): boolean {
      const c = mine(callId);
      if (!c || c.state !== "ringing") return false;
      toCaller(c, "busy", { reason: "declined" });
      toAdmins("cancel", { callId, reason: "declined" });
      ringOver(c, "declined");
      end(c, "declined");
      return true;
    },

    /** From the device that answered: its offer, candidates, or hang-up. */
    fromAdmin(callId: string, streamId: string, msg: AdminMsg): boolean {
      const c = mine(callId);
      if (!c || c.state !== "answered" || c.by !== streamId) return false;
      if (msg.type === "hangup" && msg.failed) failed(c);
      else if (msg.type === "hangup") {
        toCaller(c, "hangup", { reason: "owner" });
        end(c, "answered-ended");
      } else if (msg.type === "offer") toCaller(c, "offer", { sdp: msg.sdp });
      else toCaller(c, "ice", { candidate: msg.candidate });
      return true;
    },

    /** From the caller: its answer, candidates, or hang-up. */
    fromCaller(callId: string, msg: CallerMsg): boolean {
      const c = mine(callId);
      if (!c) return false;
      if (msg.type === "hangup" && msg.failed && c.state === "answered") {
        failed(c);
        return true;
      }
      if (msg.type === "hangup") return callerLeft(callId);
      const send = c.state === "answered" ? device(c) : undefined;
      if (!send) return false;
      if (msg.type === "answer") safe(send, "answer", { callId, sdp: msg.sdp });
      else safe(send, "ice", { callId, candidate: msg.candidate });
      return true;
    },

    callerLeft,

    /** What an ended call was going to tell its caller, once: for a stream that opens late. */
    takeLastWords(callId: string): [string, unknown][] | null {
      const w = lastWords.get(callId);
      lastWords.delete(callId);
      return w && Date.now() - w.at <= LAST_WORD_MS ? w.words : null;
    },

    /** The call in progress, if it is this one. */
    current: (callId: string) => {
      const c = mine(callId);
      return c ? { state: c.state, answeredAt: c.answeredAt } : null;
    },
  };
}

export type LiveHub = ReturnType<typeof createLiveHub>;

const RING_SECONDS = () => {
  const n = Number(process.env.CALL_RING_SECONDS);
  return Number.isFinite(n) && n >= 3 && n <= 120 ? n : 35;
};

/** The one hub of this process, shared by every route bundle. */
export function liveHub(): LiveHub {
  const g = globalThis as { __lolLiveHub?: LiveHub };
  g.__lolLiveHub ??= createLiveHub({ ringMs: RING_SECONDS() * 1000, capMs: 30 * 60 * 1000 });
  return g.__lolLiveHub;
}

export const ringSeconds = RING_SECONDS;

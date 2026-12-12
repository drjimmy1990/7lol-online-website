import crypto from "node:crypto";

/**
 * The live call to Mohamed, in memory: who is ringing, which of his devices answered, and the
 * messages the two browsers trade to connect (offer, answer, ICE). One call at a time. It lives
 * on globalThis, so every route bundle in this process shares it; a restart drops the call (the
 * sweep closes its row). The database hook (`setOnEnd`) records how each call ended.
 *
 * To the caller: answered, offer, ice, busy {reason}, hangup {reason}.
 * To the devices: hello {streamId}, ring {call}, taken, cancel {reason}, answer, ice, hangup.
 */

export type LiveEnd = "answered-ended" | "declined" | "timeout" | "caller-left";
export type Send = (event: string, data: unknown) => void;
export interface LiveCallInfo {
  id: string;
  name: string;
  contact: string;
  email: string;
  /** the assistant conversation so far, when the call came from the assistant */
  context: string;
}
export type AdminMsg = { type: "offer"; sdp: string } | { type: "ice"; candidate: unknown } | { type: "hangup" };
export type CallerMsg = { type: "answer"; sdp: string } | { type: "ice"; candidate: unknown } | { type: "hangup" };
type OnEnd = (callId: string, how: LiveEnd, times: { answeredAt: number | null; endedAt: number }) => void;

const QUEUE_MAX = 100;
// how long an ended call's last word waits for a caller whose stream wasn't open at the end
const LAST_WORD_MS = 2 * 60 * 1000;

interface Live {
  info: LiveCallInfo;
  state: "ringing" | "answered";
  by: string | null;
  answeredAt: number | null;
  caller: Send | null;
  toCaller: [string, unknown][];
  timer: ReturnType<typeof setTimeout> | null;
  grace: ReturnType<typeof setTimeout> | null;
}

export function createLiveHub({ ringMs, capMs, graceMs = 15_000 }: { ringMs: number; capMs: number; graceMs?: number }) {
  const admins = new Map<string, Send>();
  let call: Live | null = null;
  const lastWords = new Map<string, { words: [string, unknown][]; at: number }>();
  let onEnd: OnEnd | null = null;

  const safe = (send: Send, event: string, data: unknown) => {
    try {
      send(event, data);
    } catch {
      /* a closed stream: its detach cleans up */
    }
  };
  const toAdmins = (event: string, data: unknown, except?: string) => {
    for (const [id, send] of admins) if (id !== except) safe(send, event, data);
  };
  const toCaller = (c: Live, event: string, data: unknown) => {
    if (c.caller) safe(c.caller, event, data);
    else if (c.toCaller.length < QUEUE_MAX) c.toCaller.push([event, data]);
  };
  const clear = (c: Live) => {
    if (c.timer) clearTimeout(c.timer);
    if (c.grace) clearTimeout(c.grace);
    c.timer = c.grace = null;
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
  const mine = (callId: string) => (call && call.info.id === callId ? call : null);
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
      end(c, "caller-left");
    } else {
      const send = c.by ? admins.get(c.by) : undefined;
      if (send) safe(send, "hangup", { callId, reason: "caller" });
      end(c, "answered-ended");
    }
    return true;
  }

  return {
    setOnEnd(fn: OnEnd) {
      onEnd = fn;
    },
    /** A device of Mohamed's has the admin open right now. */
    adminOnline: () => admins.size > 0,
    busy: () => call !== null,

    ring(info: LiveCallInfo): boolean {
      if (call) return false;
      const c: Live = { info, state: "ringing", by: null, answeredAt: null, caller: null, toCaller: [], timer: null, grace: null };
      call = c;
      c.timer = timer(ringMs, () => {
        toCaller(c, "busy", { reason: "timeout" });
        toAdmins("cancel", { callId: info.id, reason: "timeout" });
        end(c, "timeout");
      });
      toAdmins("ring", info);
      return true;
    },

    attachAdmin(send: Send): { streamId: string; detach: () => void } {
      const streamId = crypto.randomUUID();
      admins.set(streamId, send);
      safe(send, "hello", { streamId });
      if (call?.state === "ringing") safe(send, "ring", call.info);
      return {
        streamId,
        detach() {
          admins.delete(streamId);
          const c = call;
          // the device in the call closed its page: the caller hears the hang-up
          if (c && c.state === "answered" && c.by === streamId) {
            toCaller(c, "hangup", { reason: "owner" });
            end(c, "answered-ended");
          }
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

    answer(callId: string, streamId: string): "ok" | "taken" | "gone" {
      const c = mine(callId);
      if (!c || !admins.has(streamId)) return "gone";
      if (c.state === "answered") return c.by === streamId ? "ok" : "taken";
      c.state = "answered";
      c.by = streamId;
      c.answeredAt = Date.now();
      if (c.timer) clearTimeout(c.timer);
      c.timer = timer(capMs, () => {
        toCaller(c, "hangup", { reason: "cap" });
        const send = c.by ? admins.get(c.by) : undefined;
        if (send) safe(send, "hangup", { callId, reason: "cap" });
        end(c, "answered-ended");
      });
      toAdmins("taken", { callId }, streamId);
      toCaller(c, "answered", {});
      return "ok";
    },

    decline(callId: string): boolean {
      const c = mine(callId);
      if (!c || c.state !== "ringing") return false;
      toCaller(c, "busy", { reason: "declined" });
      toAdmins("cancel", { callId, reason: "declined" });
      end(c, "declined");
      return true;
    },

    /** From the device that answered: its offer, candidates, or hang-up. */
    fromAdmin(callId: string, streamId: string, msg: AdminMsg): boolean {
      const c = mine(callId);
      if (!c || c.state !== "answered" || c.by !== streamId) return false;
      if (msg.type === "hangup") {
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
      if (msg.type === "hangup") return callerLeft(callId);
      const send = c.state === "answered" && c.by ? admins.get(c.by) : undefined;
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

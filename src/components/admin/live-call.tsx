"use client";

import * as React from "react";
import { Mic, MicOff, Phone, PhoneOff, X } from "lucide-react";
import { ringTone } from "@/components/call/live-call";
import { cn } from "@/lib/utils";

/**
 * Live calls from the site's «كلّمنا» (option 2), on every admin page while it's open. An open page
 * is also how the site knows a device can ring. A call rings here with the caller's name, number
 * and, from the assistant, what they said so far; the first device to answer takes it. This side
 * makes the WebRTC offer; the caller's browser answers. Nothing is recorded.
 *
 * The page keeps one tab id while it's open, so a call it answered survives its stream dropping for
 * a moment (the server waits for it); closing the page hangs up at once. A ring card that missed
 * its cancel (the stream was away) clears when the stream comes back, or when the ring's time is up.
 * If no sound ever gets through, the caller is sent to a voice message instead.
 */

interface Ring {
  id: string;
  name: string;
  contact: string;
  email: string;
  context: string;
}

type Phase =
  | { kind: "idle" }
  | { kind: "ringing"; ring: Ring }
  | { kind: "connecting"; ring: Ring }
  | { kind: "talking"; ring: Ring; since: number }
  | { kind: "note"; text: string };

const btn =
  "inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors disabled:opacity-50";

const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

// the ring's own time, if the server didn't say (its longest is 120 s), and a margin for the network
const RING_FALLBACK_MS = 120_000;
const RING_MARGIN_MS = 5000;

async function post(body: Record<string, unknown>, keepalive = false): Promise<Response | null> {
  try {
    return await fetch("/api/admin/calls/live", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      keepalive,
    });
  } catch {
    return null;
  }
}

export function LiveCallDock() {
  const [phase, setPhase] = React.useState<Phase>({ kind: "idle" });
  const [muted, setMuted] = React.useState(false);
  const [elapsed, setElapsed] = React.useState(0);

  const phaseRef = React.useRef<Phase>({ kind: "idle" });
  const streamId = React.useRef<string | null>(null);
  const tab = React.useRef("");
  /** the call this page answered, once the server gave it to us */
  const claimed = React.useRef<string | null>(null);
  const ringTimer = React.useRef(0);
  const pc = React.useRef<RTCPeerConnection | null>(null);
  const mic = React.useRef<MediaStream | null>(null);
  const out = React.useRef<HTMLAudioElement | null>(null);
  const held = React.useRef<RTCIceCandidateInit[]>([]);
  const remoteSet = React.useRef(false);
  const ctx = React.useRef<AudioContext | null>(null);
  const stopRing = React.useRef<(() => void) | null>(null);
  const blink = React.useRef(0);
  const title = React.useRef("");

  const show = React.useCallback((next: Phase) => {
    phaseRef.current = next;
    setPhase(next);
  }, []);

  const quiet = React.useCallback(() => {
    stopRing.current?.();
    stopRing.current = null;
    window.clearTimeout(ringTimer.current);
    if (blink.current) {
      window.clearInterval(blink.current);
      blink.current = 0;
      document.title = title.current;
    }
  }, []);

  /** Ends this side of the call: the connection and the mic. */
  const drop = React.useCallback(() => {
    pc.current?.close();
    pc.current = null;
    mic.current?.getTracks().forEach((t) => t.stop());
    mic.current = null;
    if (out.current) out.current.srcObject = null;
    held.current = [];
    remoteSet.current = false;
    claimed.current = null;
    setMuted(false);
  }, []);

  const note = React.useCallback(
    (text: string) => {
      quiet();
      show({ kind: "note", text });
    },
    [quiet, show],
  );

  /* the stream: rings, answers, candidates, hang-ups */
  React.useEffect(() => {
    title.current = document.title;
    tab.current ||= crypto.randomUUID();
    const es = new EventSource(`/api/admin/calls/live?tab=${tab.current}`);
    const on = (event: string, fn: (d: Record<string, unknown>) => void) =>
      es.addEventListener(event, (e) => {
        try {
          fn(JSON.parse((e as MessageEvent<string>).data) as Record<string, unknown>);
        } catch {
          /* not ours */
        }
      });
    const current = () => {
      const p = phaseRef.current;
      return p.kind === "ringing" || p.kind === "connecting" || p.kind === "talking" ? p.ring : null;
    };

    on("hello", (d) => {
      if (typeof d.streamId !== "string") return;
      const again = streamId.current !== null;
      streamId.current = d.streamId;
      if (!again) return;
      // back after a drop: a ring card may have missed its cancel (the ring comes again if it's
      // still ringing), and a call may have ended meanwhile
      const p = phaseRef.current;
      if (p.kind === "ringing") {
        quiet();
        show({ kind: "idle" });
      } else if ((p.kind === "connecting" || p.kind === "talking") && claimed.current === p.ring.id && d.live !== p.ring.id) {
        drop();
        note(`The call with ${p.ring.name} ended while this page was reconnecting.`);
      }
    });
    on("ring", (d) => {
      if (typeof d.id !== "string" || current()) return;
      const ring: Ring = {
        id: d.id,
        name: String(d.name ?? ""),
        contact: String(d.contact ?? ""),
        email: String(d.email ?? ""),
        context: String(d.context ?? ""),
      };
      show({ kind: "ringing", ring });
      // in case its end never reaches this page
      const ms = typeof d.ms === "number" && d.ms >= 0 ? d.ms : RING_FALLBACK_MS;
      window.clearTimeout(ringTimer.current);
      ringTimer.current = window.setTimeout(() => {
        const p = phaseRef.current;
        if (p.kind === "ringing" && p.ring.id === ring.id) note(`Missed call from ${ring.name}. It's in Calls.`);
      }, ms + RING_MARGIN_MS);
      try {
        ctx.current ??= new AudioContext();
      } catch {
        ctx.current = null;
      }
      // the browser may keep the sound off until a click on the page; the card shows either way
      stopRing.current?.();
      stopRing.current = ringTone(ctx.current);
      if (!blink.current) {
        let on = false;
        blink.current = window.setInterval(() => {
          on = !on;
          document.title = on ? `📞 Incoming call · ${ring.name}` : title.current;
        }, 900);
      }
    });
    on("taken", (d) => {
      const r = current();
      if (r && r.id === d.callId && phaseRef.current.kind === "ringing") note(`${r.name}: answered on another device.`);
    });
    on("cancel", (d) => {
      const r = current();
      if (!r || r.id !== d.callId || phaseRef.current.kind !== "ringing") return;
      if (d.reason === "declined") {
        quiet();
        show({ kind: "idle" });
      } else note(d.reason === "timeout" ? `Missed call from ${r.name}. It's in Calls.` : `${r.name} hung up before you answered.`);
    });
    on("answer", (d) => {
      const r = current();
      const p = pc.current;
      if (!r || !p || r.id !== d.callId || typeof d.sdp !== "string") return;
      void p
        .setRemoteDescription({ type: "answer", sdp: d.sdp })
        .then(async () => {
          remoteSet.current = true;
          for (const c of held.current.splice(0)) await p.addIceCandidate(c).catch(() => {});
        })
        .catch(() => {});
    });
    on("ice", (d) => {
      const r = current();
      if (!r || r.id !== d.callId || !d.candidate || typeof d.candidate !== "object") return;
      const c = d.candidate as RTCIceCandidateInit;
      if (pc.current && remoteSet.current) void pc.current.addIceCandidate(c).catch(() => {});
      else held.current.push(c);
    });
    on("hangup", (d) => {
      const r = current();
      if (!r || r.id !== d.callId) return;
      drop();
      note(
        d.reason === "cap"
          ? "The call reached 30 minutes and ended."
          : d.reason === "failed"
            ? `No sound got through to ${r.name}, so they're leaving a voice message.`
            : `${r.name} hung up.`,
      );
    });

    // closing the page (or signing out) hangs up at once; the server would otherwise wait for it
    const bye = () => {
      const p = phaseRef.current;
      if ((p.kind === "connecting" || p.kind === "talking") && claimed.current === p.ring.id)
        void post({ action: "hangup", callId: p.ring.id, streamId: streamId.current, failed: p.kind === "connecting" }, true);
    };
    window.addEventListener("pagehide", bye);

    return () => {
      window.removeEventListener("pagehide", bye);
      bye();
      es.close();
      quiet();
      drop();
    };
  }, [show, quiet, drop, note]);

  /* the clock during the call */
  React.useEffect(() => {
    if (phase.kind !== "talking") return;
    const since = phase.since;
    const t = window.setInterval(() => setElapsed(Math.floor((Date.now() - since) / 1000)), 500);
    return () => window.clearInterval(t);
  }, [phase]);

  async function answer() {
    const p = phaseRef.current;
    if (p.kind !== "ringing" || !streamId.current) return;
    const ring = p.ring;
    quiet();
    show({ kind: "connecting", ring });
    // the mic first: answering with no mic would leave the caller in silence
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      await post({ action: "decline", callId: ring.id });
      return note("The mic is blocked in this browser, so the call went to a voice message.");
    }
    const res = await post({ action: "answer", callId: ring.id, streamId: streamId.current });
    if (!res || !res.ok) {
      stream.getTracks().forEach((t) => t.stop());
      return note(res?.status === 409 ? `${ring.name}: answered on another device.` : `${ring.name} isn't on the line any more.`);
    }
    const { iceServers } = (await res.json().catch(() => ({}))) as { iceServers?: RTCIceServer[] };
    claimed.current = ring.id;
    mic.current = stream;
    const conn = new RTCPeerConnection({ iceServers: Array.isArray(iceServers) ? iceServers : [] });
    pc.current = conn;
    const sid = streamId.current;
    for (const t of stream.getTracks()) conn.addTrack(t, stream);
    conn.ontrack = (e) => {
      if (!out.current) return;
      out.current.srcObject = e.streams[0] ?? new MediaStream([e.track]);
      void out.current.play().catch(() => {});
    };
    conn.onicecandidate = (e) => {
      if (e.candidate) void post({ action: "ice", callId: ring.id, streamId: streamId.current ?? sid, candidate: e.candidate.toJSON() });
    };
    conn.onconnectionstatechange = () => {
      if (conn.connectionState === "connected" && phaseRef.current.kind === "connecting") {
        setElapsed(0);
        show({ kind: "talking", ring, since: Date.now() });
      } else if (conn.connectionState === "failed" && pc.current === conn) {
        // never heard each other: the caller leaves a voice message instead
        const never = phaseRef.current.kind === "connecting";
        void post({ action: "hangup", callId: ring.id, streamId: streamId.current ?? sid, failed: never });
        drop();
        note(
          never
            ? `No sound got through to ${ring.name}, so they're leaving a voice message. A TURN relay fixes this.`
            : "The connection dropped. If it keeps happening, check the TURN relay.",
        );
      }
    };
    try {
      const offer = await conn.createOffer();
      await conn.setLocalDescription(offer);
      const sent = await post({ action: "offer", callId: ring.id, streamId: sid, sdp: offer.sdp });
      if (!sent?.ok) throw new Error(sent?.status === 409 ? "gone" : "offer");
    } catch (err) {
      const gone = err instanceof Error && err.message === "gone";
      // the call is ours but couldn't start: the caller leaves a voice message instead of waiting
      if (!gone) void post({ action: "hangup", callId: ring.id, streamId: streamId.current ?? sid, failed: true });
      drop();
      note(gone ? `${ring.name} isn't on the line any more.` : `Couldn't connect the call, so ${ring.name} is leaving a voice message.`);
    }
  }

  async function decline() {
    const p = phaseRef.current;
    if (p.kind !== "ringing") return;
    quiet();
    show({ kind: "idle" });
    await post({ action: "decline", callId: p.ring.id });
  }

  async function hangUp() {
    const p = phaseRef.current;
    if (p.kind !== "connecting" && p.kind !== "talking") return;
    const took = p.kind === "talking" ? ` (${clock(elapsed)})` : "";
    const mine = claimed.current === p.ring.id;
    drop();
    note(`Call with ${p.ring.name} ended${took}.`);
    // not taken yet (still at the mic prompt): the caller leaves a voice message
    if (!mine) await post({ action: "decline", callId: p.ring.id });
    // hung up before any sound got through: the caller leaves a voice message too
    else await post({ action: "hangup", callId: p.ring.id, streamId: streamId.current, failed: p.kind === "connecting" });
  }

  function toggleMute() {
    const next = !muted;
    setMuted(next);
    mic.current?.getAudioTracks().forEach((t) => (t.enabled = !next));
  }

  const ring = phase.kind === "ringing" || phase.kind === "connecting" || phase.kind === "talking" ? phase.ring : null;

  return (
    <>
      {/* the caller's voice */}
      <audio ref={out} autoPlay playsInline className="hidden" />
      {phase.kind !== "idle" && (
        <div
          role={phase.kind === "ringing" ? "alertdialog" : "status"}
          aria-label={phase.kind === "ringing" ? "Incoming call" : "Live call"}
          className="fixed bottom-4 end-4 z-50 w-[min(92vw,360px)] space-y-3 rounded-2xl border border-border bg-card p-4 text-card-foreground shadow-2xl"
        >
          {phase.kind === "note" ? (
            <div className="flex items-start gap-3">
              <p className="flex-1 text-sm">{phase.text}</p>
              <button type="button" aria-label="Close" onClick={() => show({ kind: "idle" })} className="text-muted-foreground hover:text-foreground">
                <X className="size-4" />
              </button>
            </div>
          ) : ring ? (
            <>
              <div className="space-y-0.5">
                <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  {phase.kind === "ringing" ? "Incoming call · option 2" : phase.kind === "connecting" ? "Connecting…" : `On the call · ${clock(elapsed)}`}
                </p>
                <p className="text-base font-semibold" dir="auto">
                  {ring.name}
                </p>
                <a
                  href={`https://wa.me/${ring.contact.replace(/\D/g, "")}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  dir="ltr"
                  className="text-sm text-primary underline-offset-2 hover:underline"
                >
                  {ring.contact}
                </a>
                {ring.email && (
                  <p className="text-xs text-muted-foreground" dir="ltr">
                    {ring.email}
                  </p>
                )}
              </div>
              {ring.context && (
                <details className="rounded-lg bg-muted/40 p-2 text-xs" open={phase.kind === "ringing"}>
                  <summary className="cursor-pointer text-muted-foreground">What they told the assistant</summary>
                  <p className="mt-1 max-h-40 overflow-y-auto whitespace-pre-wrap" dir="auto">
                    {ring.context}
                  </p>
                </details>
              )}
              {phase.kind === "ringing" ? (
                <div className="flex gap-2">
                  <button type="button" onClick={() => void answer()} className={cn(btn, "flex-1 bg-emerald-600 text-white hover:bg-emerald-700")}>
                    <Phone className="size-4" /> Answer
                  </button>
                  <button type="button" onClick={() => void decline()} className={cn(btn, "flex-1 border border-border hover:bg-muted")}>
                    Not now
                  </button>
                </div>
              ) : (
                <div className="flex gap-2">
                  <button type="button" aria-pressed={muted} onClick={toggleMute} className={cn(btn, "flex-1 border border-border hover:bg-muted")}>
                    {muted ? <MicOff className="size-4" /> : <Mic className="size-4" />}
                    {muted ? "Unmute" : "Mute"}
                  </button>
                  <button type="button" onClick={() => void hangUp()} className={cn(btn, "flex-1 bg-red-600 text-white hover:bg-red-700")}>
                    <PhoneOff className="size-4" /> Hang up
                  </button>
                </div>
              )}
              {phase.kind === "ringing" && <p className="text-[11px] text-muted-foreground">Not now: they leave a voice message. Calls aren&apos;t recorded.</p>}
            </>
          ) : null}
        </div>
      )}
    </>
  );
}

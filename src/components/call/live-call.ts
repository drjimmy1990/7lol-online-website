/**
 * The caller's side of a live call to Mohamed (option 2), apart from the sheet's screens: the
 * call's event stream (read with fetch, so the call token goes in a header and never in a URL),
 * the WebRTC answer to his offer, the ICE candidates both ways, and the ring tone.
 *
 * Mohamed's browser makes the offer, this side answers, with the ICE servers that come when he
 * picks up. Candidates that arrive before his offer is set are held until it is. The stream
 * reconnects on its own; the server keeps the call for 15 s. If he picked up but no audio gets
 * through (20 s, or the connection fails before it ever worked), the server is told and the
 * caller leaves a voice message on the same call.
 */

export type LiveEvent =
  /** he picked up (at, in ms since the epoch); the audio is connecting */
  | { type: "answered"; at: number }
  /** the audio flows both ways */
  | { type: "talking" }
  /** he declined, didn't answer, or no audio got through ("failed"): a voice message next, on the same call */
  | { type: "busy"; reason: string }
  /** the call is over: he hung up, the 30 minutes ran out, or the line was lost */
  | { type: "ended"; reason: string }
  /** the call couldn't go on (no stream, no connection) */
  | { type: "failed" };

export interface LiveCall {
  setMuted(muted: boolean): void;
  /** Stops everything on this side; the sheet tells the server (its end beacon). */
  stop(): void;
}

const RETRIES = 5;
// answered, but the audio isn't flowing yet: how long before it counts as not getting through
const CONNECT_MS = 20_000;

/** Reads a Server-Sent Events body, calling `on` for each event. Resolves when the body ends. */
async function readEvents(body: ReadableStream<Uint8Array>, on: (event: string, data: unknown) => void) {
  const reader = body.getReader();
  const text = new TextDecoder();
  let buf = "";
  for (;;) {
    const { value, done } = await reader.read();
    if (done) return;
    buf += text.decode(value, { stream: true }).replace(/\r/g, "");
    let cut: number;
    while ((cut = buf.indexOf("\n\n")) >= 0) {
      const frame = buf.slice(0, cut);
      buf = buf.slice(cut + 2);
      let event = "message";
      let data = "";
      for (const line of frame.split("\n")) {
        if (line.startsWith("event:")) event = line.slice(6).trim();
        else if (line.startsWith("data:")) data += line.slice(5).trim();
      }
      if (!data && event === "message") continue;
      let parsed: unknown = null;
      try {
        parsed = data ? JSON.parse(data) : null;
      } catch {
        parsed = null;
      }
      on(event, parsed);
    }
  }
}

export function startLiveCall(opts: { token: string; mic: MediaStream; onEvent: (e: LiveEvent) => void }): LiveCall {
  const { token, mic, onEvent } = opts;
  const abort = new AbortController();
  let over = false;
  let pc: RTCPeerConnection | null = null;
  let remoteSet = false;
  const held: RTCIceCandidateInit[] = [];
  let talking = false;
  let ice: RTCIceServer[] = [];
  let connecting: ReturnType<typeof setTimeout> | null = null;
  const out = new Audio();
  out.autoplay = true;
  out.setAttribute("playsinline", "");

  const emit = (e: LiveEvent) => {
    if (over) return;
    if (e.type === "busy" || e.type === "ended" || e.type === "failed") stop();
    onEvent(e);
  };

  const signal = (body: unknown) =>
    fetch("/api/call/live/signal", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-call-token": token },
      body: JSON.stringify(body),
      signal: abort.signal,
    }).catch(() => null);

  /** Answered, but no audio got through: the server is told, and a voice message follows. */
  async function noAudio() {
    if (over || talking) return;
    const res = await signal({ type: "hangup", failed: true });
    // the server no longer has the call: it ended some other way
    if (res && !res.ok) emit({ type: "ended", reason: "lost" });
    else emit({ type: "busy", reason: "failed" });
  }

  async function onOffer(sdp: string) {
    if (pc || over) return;
    pc = new RTCPeerConnection({ iceServers: ice });
    for (const t of mic.getTracks()) pc.addTrack(t, mic);
    pc.ontrack = (e) => {
      out.srcObject = e.streams[0] ?? new MediaStream([e.track]);
      void out.play().catch(() => {});
    };
    pc.onicecandidate = (e) => {
      if (e.candidate) void signal({ type: "ice", candidate: e.candidate.toJSON() });
    };
    pc.onconnectionstatechange = () => {
      const s = pc?.connectionState;
      if (s === "connected" && !talking) {
        talking = true;
        if (connecting) clearTimeout(connecting);
        onEvent({ type: "talking" });
      } else if (s === "failed") {
        if (talking) emit({ type: "ended", reason: "lost" });
        else void noAudio();
      }
    };
    try {
      await pc.setRemoteDescription({ type: "offer", sdp });
      remoteSet = true;
      for (const c of held.splice(0)) await pc.addIceCandidate(c).catch(() => {});
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
      await signal({ type: "answer", sdp: answer.sdp });
    } catch {
      emit({ type: "failed" });
    }
  }

  function onCandidate(c: unknown) {
    if (!c || typeof c !== "object") return;
    const cand = c as RTCIceCandidateInit;
    if (pc && remoteSet) void pc.addIceCandidate(cand).catch(() => {});
    else held.push(cand);
  }

  function handle(event: string, data: unknown) {
    const d = (data ?? {}) as { sdp?: unknown; candidate?: unknown; reason?: unknown; iceServers?: unknown };
    const reason = typeof d.reason === "string" ? d.reason : "";
    if (event === "answered") {
      if (Array.isArray(d.iceServers)) ice = d.iceServers as RTCIceServer[];
      if (!connecting && !over) connecting = setTimeout(() => void noAudio(), CONNECT_MS);
      onEvent({ type: "answered", at: Date.now() });
    }
    else if (event === "offer" && typeof d.sdp === "string") void onOffer(d.sdp);
    else if (event === "ice") onCandidate(d.candidate);
    else if (event === "busy") emit({ type: "busy", reason });
    else if (event === "hangup") emit({ type: "ended", reason });
    // the call is no longer there and nothing more was said
    else if (event === "gone") emit({ type: "ended", reason: "gone" });
  }

  async function listen() {
    let tries = 0;
    while (!over) {
      try {
        const res = await fetch("/api/call/live/stream", {
          headers: { "x-call-token": token, Accept: "text/event-stream" },
          cache: "no-store",
          signal: abort.signal,
        });
        if (res.status === 404) return emit({ type: "ended", reason: "gone" });
        if (!res.ok || !res.body) throw new Error(String(res.status));
        tries = 0;
        await readEvents(res.body, handle);
      } catch {
        if (over) return;
      }
      if (over) return;
      // dropped: try again for a while (the server holds the call 15 s)
      if (++tries > RETRIES) return emit({ type: "failed" });
      await new Promise((r) => setTimeout(r, 1000 * tries));
    }
  }

  function stop() {
    if (over) return;
    over = true;
    if (connecting) clearTimeout(connecting);
    abort.abort();
    pc?.close();
    pc = null;
    mic.getTracks().forEach((t) => t.stop());
    out.srcObject = null;
  }

  void listen();
  return {
    setMuted(muted) {
      mic.getAudioTracks().forEach((t) => (t.enabled = !muted));
    },
    stop,
  };
}

/** A soft ring while it rings: two tones, one second on, two off. Returns its stop. */
export function ringTone(ctx: AudioContext | null): () => void {
  if (!ctx || ctx.state === "closed") return () => {};
  void ctx.resume().catch(() => {});
  const gain = ctx.createGain();
  gain.gain.value = 0;
  gain.connect(ctx.destination);
  const tones = [440, 480].map((f) => {
    const o = ctx.createOscillator();
    o.frequency.value = f;
    o.connect(gain);
    o.start();
    return o;
  });
  let on = false;
  const beat = () => {
    on = !on;
    gain.gain.setTargetAtTime(on ? 0.08 : 0, ctx.currentTime, 0.02);
  };
  beat();
  let timer = window.setTimeout(function next() {
    beat();
    timer = window.setTimeout(next, on ? 1000 : 2000);
  }, 1000);
  return () => {
    window.clearTimeout(timer);
    gain.gain.setTargetAtTime(0, ctx.currentTime, 0.02);
    window.setTimeout(() => {
      tones.forEach((o) => {
        try {
          o.stop();
        } catch {
          /* stopped */
        }
      });
      gain.disconnect();
    }, 100);
  };
}

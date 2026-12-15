"use client";

import * as React from "react";
import { Bell, BellOff, Bot, ExternalLink, Loader2, MessageSquare, Phone, Send, Trash2 } from "lucide-react";
import type { Call } from "@/lib/call/types";
import { cn } from "@/lib/utils";
import { PhonesPanel } from "./phones-panel";

/**
 * The admin's Calls tab: the voice messages, assistant calls and missed calls from «كلّمنا», the
 * assistant's on/off switch, and the switch that sends call notifications to this device.
 */

const KIND: Record<Call["kind"], string> = { voicemail: "Voice message", ai: "Assistant", live: "Live call" };
const TOPIC: Record<string, string> = { project: "Project", question: "Question", other: "Other" };
const STATUS_STYLE: Partial<Record<Call["status"], string>> = {
  completed: "border-emerald-accent/40 text-emerald-accent",
  missed: "border-amber-500/40 text-amber-600 dark:text-amber-400",
  failed: "border-destructive/40 text-destructive",
};

const btn =
  "inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md border border-border bg-background px-2.5 text-xs font-medium text-foreground hover:bg-accent disabled:cursor-not-allowed disabled:opacity-50";

export function CallsPanel({
  calls,
  onCallsChange,
  focusCallId,
  onOpenLead,
}: {
  calls: Call[];
  onCallsChange: (next: Call[]) => void;
  focusCallId: string | null;
  onOpenLead: (leadId: string) => void;
}) {
  const [deleting, setDeleting] = React.useState<string | null>(null);

  // a call opened from a notification: bring its row into view once it's there
  const focusedRow = calls.some((c) => c.id === focusCallId) ? focusCallId : null;
  React.useEffect(() => {
    if (!focusedRow) return;
    document.getElementById(`call-${focusedRow}`)?.scrollIntoView({ block: "center" });
  }, [focusedRow]);

  const deleteRecording = async (call: Call) => {
    if (!window.confirm(`Delete ${call.name}'s recording? This can't be undone.`)) return;
    setDeleting(call.id);
    try {
      const res = await fetch(`/api/admin/calls/${call.id}/audio`, { method: "DELETE" });
      if (res.ok) {
        onCallsChange(
          calls.map((c) => (c.id === call.id ? { ...c, voicemailPath: null, voicemailMime: null, voicemailSeconds: null } : c)),
        );
      }
    } finally {
      setDeleting(null);
    }
  };

  return (
    <div className="space-y-5">
      <PushSettings />
      <AssistantSwitch />
      <OwnerSwitch />
      <PhonesPanel />

      <div className="space-y-1">
        <h2 className="text-lg font-semibold text-foreground">Calls ({calls.length})</h2>
        <p className="text-xs text-muted-foreground">
          Voice messages, assistant calls and missed calls from the site&apos;s «كلّمنا». Each one with a number is also in
          the Leads Inbox.
        </p>
      </div>

      {calls.length === 0 ? (
        <div className="rounded-xl border border-border bg-card p-10 text-center text-sm text-muted-foreground">
          No calls yet.
        </div>
      ) : (
        <ul className="space-y-3">
          {calls.map((call) => {
            // no card: the name and number the visitor said to the assistant, marked as such
            const heard = !call.name && !call.contact && Boolean(call.heardName || call.heardContact);
            const name = call.name || call.heardName;
            const contact = call.contact || call.heardContact;
            const digits = contact.replace(/\D/g, "");
            const seconds = call.voicemailSeconds ?? call.durationSeconds;
            return (
              <li
                key={call.id}
                id={`call-${call.id}`}
                data-focused={call.id === focusCallId ? "true" : undefined}
                className={cn(
                  "scroll-mt-24 space-y-3 rounded-xl border border-border bg-card p-4",
                  call.id === focusCallId && "outline outline-2 outline-offset-2 outline-primary",
                )}
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded border border-border bg-muted px-2 py-0.5 font-mono text-[11px] text-foreground">
                    {KIND[call.kind]}
                  </span>
                  <span
                    className={cn(
                      "rounded border border-border bg-background px-2 py-0.5 font-mono text-[11px] text-muted-foreground",
                      STATUS_STYLE[call.status],
                    )}
                  >
                    {call.status}
                  </span>
                  {name ? (
                    <bdi dir="rtl" className="text-sm font-semibold text-foreground">
                      {name}
                    </bdi>
                  ) : (
                    call.kind === "ai" &&
                    call.status !== "started" && <span className="text-sm text-muted-foreground">No name given</span>
                  )}
                  {digits && (
                    <a
                      href={`https://wa.me/${digits}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      dir="ltr"
                      className="inline-flex items-center gap-1 font-mono text-xs text-primary hover:underline"
                    >
                      <MessageSquare className="size-3.5 text-emerald-accent" />
                      {contact}
                    </a>
                  )}
                  {heard && (
                    <span
                      className="rounded border border-amber-500/40 px-1.5 py-0.5 text-[10px] text-amber-600 dark:text-amber-400"
                      title="The visitor said this to the assistant; they didn't type it. Check it before you rely on it."
                    >
                      said on the call
                    </span>
                  )}
                  {call.email && (
                    <a href={`mailto:${call.email}`} dir="ltr" className="font-mono text-xs text-muted-foreground hover:underline">
                      {call.email}
                    </a>
                  )}
                  <span className="ms-auto font-mono text-[11px] text-muted-foreground tabular-nums">
                    <time dateTime={call.createdAt}>{new Date(call.createdAt).toLocaleString()}</time>
                    {seconds != null && <> · {seconds}s</>}
                  </span>
                </div>

                {call.kind === "ai" && <AssistantSummary call={call} />}

                <div className="flex flex-wrap items-center gap-2">
                  {call.voicemailPath ? (
                    <>
                      <audio controls preload="none" src={`/api/admin/calls/${call.id}/audio`} className="h-9 max-w-full" />
                      <button
                        type="button"
                        className={cn(btn, "text-muted-foreground hover:text-destructive")}
                        disabled={deleting === call.id}
                        onClick={() => void deleteRecording(call)}
                      >
                        {deleting === call.id ? <Loader2 className="size-3.5 animate-spin" /> : <Trash2 className="size-3.5" />}
                        Delete recording
                      </button>
                    </>
                  ) : (
                    call.kind === "voicemail" &&
                    call.status === "completed" && <span className="text-xs text-muted-foreground">Recording deleted.</span>
                  )}
                  {call.leadId && (
                    <button type="button" className={btn} onClick={() => onOpenLead(call.leadId!)}>
                      Open lead
                      <ExternalLink className="size-3" />
                    </button>
                  )}
                  <span className="font-mono text-[11px] text-muted-foreground" dir="ltr">
                    from {call.page}
                  </span>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

/* ───────── the assistant ───────── */

function AssistantSummary({ call }: { call: Call }) {
  if (call.aiSummary === null) {
    return (
      <p className="text-xs text-muted-foreground">
        {call.status === "started"
          ? "On the call now…"
          : call.providerConversationId
            ? "Summary on its way (it can take a few minutes after the call)."
            : "No summary for this call: ElevenLabs didn't say which conversation it was."}
      </p>
    );
  }
  return (
    <div className="space-y-2 rounded-lg border border-border bg-muted/40 p-3">
      <div className="flex items-center gap-2 text-xs font-medium text-foreground">
        <Bot className="size-3.5 text-primary" />
        Assistant summary
        {call.aiTopic && (
          <span className="rounded border border-border bg-background px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
            {TOPIC[call.aiTopic] ?? call.aiTopic}
          </span>
        )}
      </div>
      <p dir="auto" className="whitespace-pre-line text-sm text-foreground">
        {call.aiSummary || "No summary: the call was too short."}
      </p>
      {call.aiTranscript && (
        <details className="text-xs">
          <summary className="cursor-pointer text-muted-foreground hover:text-foreground">Transcript</summary>
          <p dir="rtl" lang="ar" className="mt-2 max-h-72 overflow-auto whitespace-pre-line rounded border border-border bg-background p-2 leading-relaxed">
            {call.aiTranscript}
          </p>
        </details>
      )}
    </div>
  );
}

interface CallSettingsState {
  aiEnabled: boolean;
  ownerAvailable: boolean;
  aiConfigured: boolean;
  /** a TURN relay is set up (Cloudflare's or our own) */
  relay: boolean;
}

/** «المساعد شغّال»: option 1 answers with the voice assistant only while this is on. */
function AssistantSwitch() {
  const [s, setS] = React.useState<CallSettingsState | null>(null);
  const [saving, setSaving] = React.useState(false);
  const [failed, setFailed] = React.useState(false);

  React.useEffect(() => {
    let live = true;
    fetch("/api/admin/calls/settings", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((j: CallSettingsState) => live && setS(j))
      .catch(() => live && setFailed(true));
    return () => {
      live = false;
    };
  }, []);

  const toggle = async () => {
    if (!s) return;
    setSaving(true);
    setFailed(false);
    try {
      const res = await fetch("/api/admin/calls/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ aiEnabled: !s.aiEnabled }),
      });
      if (!res.ok) throw new Error(String(res.status));
      setS((await res.json()) as CallSettingsState);
    } catch {
      setFailed(true);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-3 rounded-xl border border-border bg-card p-4">
      <Bot className="size-4 text-primary" />
      <div className="min-w-0 flex-1 space-y-0.5">
        <p className="text-sm font-medium text-foreground">Voice assistant (option 1)</p>
        <p className="text-xs text-muted-foreground">
          {!s
            ? failed
              ? "Couldn't read the setting."
              : "Checking…"
            : !s.aiConfigured
              ? "The agent's keys aren't set on the server, so option 1 says the assistant is away."
              : s.aiEnabled
                ? "On: visitors can talk to it (4 calls a day, up to 4 minutes each)."
                : "Off: option 1 says the assistant is away."}
        </p>
        {s && failed && <p className="text-xs text-destructive">Couldn&apos;t save. Try again.</p>}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={s?.aiEnabled ?? false}
        aria-label="Voice assistant"
        disabled={!s || saving}
        onClick={() => void toggle()}
        className={cn(btn, s?.aiEnabled && "border-emerald-accent/50 text-emerald-accent")}
      >
        {saving ? <Loader2 className="size-3.5 animate-spin" /> : null}
        {s?.aiEnabled ? "On" : "Off"}
      </button>
    </div>
  );
}

/** «رد بنفسك»: option 2 rings this page and his phone only while this is on. */
function OwnerSwitch() {
  const [on, setOn] = React.useState<boolean | null>(null);
  const [relay, setRelay] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  const [failed, setFailed] = React.useState(false);

  React.useEffect(() => {
    let live = true;
    fetch("/api/admin/calls/settings", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((j: CallSettingsState) => {
        if (!live) return;
        setOn(j.ownerAvailable);
        setRelay(j.relay !== false);
      })
      .catch(() => live && setFailed(true));
    return () => {
      live = false;
    };
  }, []);

  const toggle = async () => {
    if (on === null) return;
    setSaving(true);
    setFailed(false);
    try {
      const res = await fetch("/api/admin/calls/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ownerAvailable: !on }),
      });
      if (!res.ok) throw new Error(String(res.status));
      setOn(((await res.json()) as CallSettingsState).ownerAvailable);
    } catch {
      setFailed(true);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-3 rounded-xl border border-border bg-card p-4">
      <Phone className="size-4 text-primary" />
      <div className="min-w-0 flex-1 space-y-0.5">
        <p className="text-sm font-medium text-foreground">Take live calls (option 2)</p>
        <p className="text-xs text-muted-foreground">
          {on === null
            ? failed
              ? "Couldn't read the setting."
              : "Checking…"
            : on
              ? "On: while an admin page is open, or this phone gets notifications, visitors can ring you. One call at a time, not recorded. No answer in 35 seconds: they leave a voice message."
              : "Off: option 2 isn't shown; visitors leave a voice message."}
        </p>
        {on !== null && failed && <p className="text-xs text-destructive">Couldn&apos;t save. Try again.</p>}
        {on && !relay && (
          <p className="text-xs text-amber-600 dark:text-amber-400">
            No TURN relay is set up, so calls from phones on mobile data often won&apos;t carry sound. Add the TURN keys on the server first.
          </p>
        )}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={on ?? false}
        aria-label="Take live calls"
        disabled={on === null || saving}
        onClick={() => void toggle()}
        className={cn(btn, on && "border-emerald-accent/50 text-emerald-accent")}
      >
        {saving ? <Loader2 className="size-3.5 animate-spin" /> : null}
        {on ? "On" : "Off"}
      </button>
    </div>
  );
}

/* ───────── notifications on this device ───────── */

type PushState =
  | { kind: "loading" }
  | { kind: "no-keys" }
  | { kind: "iphone" }
  | { kind: "unsupported" }
  | { kind: "ready"; publicKey: string; devices: number; subscribed: boolean };

const SW_URL = "/admin/sw.js";
const SW_SCOPE = "/admin/";

function keyBytes(base64url: string): Uint8Array<ArrayBuffer> {
  const pad = "=".repeat((4 - (base64url.length % 4)) % 4);
  const raw = atob((base64url + pad).replace(/-/g, "+").replace(/_/g, "/"));
  const out = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

const isAppleMobile = () =>
  /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.userAgent.includes("Macintosh") && navigator.maxTouchPoints > 1);

/** The worker once it's active: pushManager.subscribe needs one. /admin is outside its scope, so `ready` never resolves here. */
async function activeRegistration(): Promise<ServiceWorkerRegistration> {
  const reg = await navigator.serviceWorker.register(SW_URL, { scope: SW_SCOPE });
  const worker = reg.installing ?? reg.waiting;
  if (!reg.active && worker) {
    await new Promise<void>((resolve, reject) => {
      worker.addEventListener("statechange", () => {
        if (worker.state === "activated") resolve();
        if (worker.state === "redundant") reject(new Error("The notification worker didn't start."));
      });
    });
  }
  return reg;
}

async function readPushState(): Promise<PushState> {
  if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) {
    return isAppleMobile() ? { kind: "iphone" } : { kind: "unsupported" };
  }
  const res = await fetch("/api/admin/push");
  const data = (await res.json()) as { publicKey?: string | null; devices?: number };
  if (!data.publicKey) return { kind: "no-keys" };
  const reg = await navigator.serviceWorker.getRegistration(SW_SCOPE);
  const sub = await reg?.pushManager.getSubscription();
  return { kind: "ready", publicKey: data.publicKey, devices: data.devices ?? 0, subscribed: Boolean(sub) };
}

function PushSettings() {
  const [state, setState] = React.useState<PushState>({ kind: "loading" });
  const [busy, setBusy] = React.useState(false);
  const [note, setNote] = React.useState<string | null>(null);

  React.useEffect(() => {
    let active = true;
    readPushState()
      .then((s) => active && setState(s))
      .catch(() => active && setState({ kind: "unsupported" }));
    return () => {
      active = false;
    };
  }, []);

  const run = async (work: () => Promise<string | null>) => {
    setBusy(true);
    setNote(null);
    try {
      setNote(await work());
      setState(await readPushState());
    } catch (err) {
      setNote(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  };

  const enable = () =>
    run(async () => {
      if (state.kind !== "ready") return null;
      const permission = await Notification.requestPermission();
      if (permission !== "granted") return "Notifications are blocked for this site in the browser's settings.";
      const reg = await activeRegistration();
      const sub =
        (await reg.pushManager.getSubscription()) ??
        (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(state.publicKey) }));
      const res = await fetch("/api/admin/push", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(sub.toJSON()),
      });
      if (!res.ok) throw new Error("The server didn't save this device. Try again.");
      return null;
    });

  const disable = () =>
    run(async () => {
      const reg = await navigator.serviceWorker.getRegistration(SW_SCOPE);
      const sub = await reg?.pushManager.getSubscription();
      if (!sub) return null;
      await fetch("/api/admin/push", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ endpoint: sub.endpoint }),
      });
      await sub.unsubscribe();
      return null;
    });

  const test = () =>
    run(async () => {
      const res = await fetch("/api/admin/push/test", { method: "POST" });
      const data = (await res.json()) as { sent?: number };
      return data.sent ? `Sent to ${data.sent} device${data.sent === 1 ? "" : "s"}.` : "No device got it.";
    });

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card p-4">
      <div className="min-w-0 space-y-1 text-sm">
        <p className="font-medium text-foreground">Call notifications</p>
        <p className="text-xs text-muted-foreground">
          {state.kind === "loading" && "Checking this browser…"}
          {state.kind === "no-keys" && "Push keys aren't set on the server."}
          {state.kind === "iphone" &&
            "On iPhone, add this page to the Home Screen first (Share → Add to Home Screen), then open it from there."}
          {state.kind === "unsupported" && "This browser can't receive notifications."}
          {state.kind === "ready" && (
            <>
              {state.subscribed ? "This device gets notifications. " : ""}
              Notifications on <span className="tabular-nums">{state.devices}</span> device{state.devices === 1 ? "" : "s"}.
            </>
          )}
        </p>
        {note && <p className="text-xs text-foreground">{note}</p>}
      </div>
      {state.kind === "ready" && (
        <div className="flex flex-wrap items-center gap-2">
          {state.subscribed ? (
            <button type="button" className={btn} disabled={busy} onClick={() => void disable()}>
              <BellOff className="size-3.5" />
              Turn off on this device
            </button>
          ) : (
            <button type="button" className={btn} disabled={busy} onClick={() => void enable()}>
              {busy ? <Loader2 className="size-3.5 animate-spin" /> : <Bell className="size-3.5" />}
              Enable notifications on this device
            </button>
          )}
          <button type="button" className={btn} disabled={busy || state.devices === 0} onClick={() => void test()}>
            <Send className="size-3.5" />
            Send a test
          </button>
        </div>
      )}
    </div>
  );
}

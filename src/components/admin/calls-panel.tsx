"use client";

import * as React from "react";
import { Bell, BellOff, ExternalLink, Loader2, MessageSquare, Send, Trash2 } from "lucide-react";
import type { Call } from "@/lib/call/types";
import { cn } from "@/lib/utils";

/**
 * The admin's Calls tab: the voice messages and missed calls from «كلّمنا», and the switch that
 * sends their notifications to this device.
 */

const KIND: Record<Call["kind"], string> = { voicemail: "Voice message", ai: "Assistant", live: "Live call" };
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

      <div className="space-y-1">
        <h2 className="text-lg font-semibold text-foreground">Calls ({calls.length})</h2>
        <p className="text-xs text-muted-foreground">
          Voice messages and missed calls from the site&apos;s «كلّمنا». Each one is also in the Leads Inbox.
        </p>
      </div>

      {calls.length === 0 ? (
        <div className="rounded-xl border border-border bg-card p-10 text-center text-sm text-muted-foreground">
          No calls yet.
        </div>
      ) : (
        <ul className="space-y-3">
          {calls.map((call) => {
            const digits = call.contact.replace(/\D/g, "");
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
                  <bdi dir="rtl" className="text-sm font-semibold text-foreground">
                    {call.name}
                  </bdi>
                  {digits && (
                    <a
                      href={`https://wa.me/${digits}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      dir="ltr"
                      className="inline-flex items-center gap-1 font-mono text-xs text-primary hover:underline"
                    >
                      <MessageSquare className="size-3.5 text-emerald-accent" />
                      {call.contact}
                    </a>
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

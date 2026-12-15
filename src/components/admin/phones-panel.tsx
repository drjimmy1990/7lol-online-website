"use client";

import * as React from "react";
import { Loader2, Plus, Smartphone, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";

type Device = { id: string; name: string; createdAt: string; lastSeenAt: string };
/** `before`: how many phones were paired when the code was made, to see when it gets used */
type Pairing = { code: string; expiresAt: number; before: number };

const btn =
  "inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md border border-border bg-background px-2.5 text-xs font-medium text-foreground hover:bg-accent disabled:cursor-not-allowed disabled:opacity-50";

function ago(iso: string, now: number): string {
  const s = Math.max(0, Math.round((now - new Date(iso).getTime()) / 1000));
  if (s < 60) return "just now";
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 48) return `${h} h ago`;
  return `${Math.round(h / 24)} days ago`;
}

async function fetchDevices(): Promise<{ devices: Device[]; fcm: boolean }> {
  const res = await fetch("/api/admin/calls/devices", { cache: "no-store" });
  if (!res.ok) throw new Error(String(res.status));
  return (await res.json()) as { devices: Device[]; fcm: boolean };
}

const day = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
const clock = (ms: number) => `${Math.floor(ms / 60000)}:${String(Math.floor((ms % 60000) / 1000)).padStart(2, "0")}`;

/**
 * The admin's «Phones»: the phones paired with the 7lol calls app (they ring like a phone call),
 * a one-time code to pair another, and Remove. Never shows a token.
 */
export function PhonesPanel() {
  const [devices, setDevices] = React.useState<Device[] | null>(null);
  const [fcm, setFcm] = React.useState(true);
  const [failed, setFailed] = React.useState(false);
  const [pairing, setPairing] = React.useState<Pairing | null>(null);
  const [busy, setBusy] = React.useState(false);
  const [now, setNow] = React.useState(() => Date.now());

  const load = React.useCallback(
    () =>
      fetchDevices().then(
        (j) => {
          setDevices(j.devices);
          setFcm(j.fcm);
          setFailed(false);
        },
        () => setFailed(true),
      ),
    [],
  );

  React.useEffect(() => {
    let live = true;
    fetchDevices()
      .then((j) => {
        if (!live) return;
        setDevices(j.devices);
        setFcm(j.fcm);
      })
      .catch(() => live && setFailed(true));
    return () => {
      live = false;
    };
  }, []);

  // while a code is open: tick its countdown, and look for the phone that uses it
  React.useEffect(() => {
    if (!pairing) return;
    const tick = setInterval(() => setNow(Date.now()), 1000);
    const look = setInterval(() => void load(), 3000);
    return () => {
      clearInterval(tick);
      clearInterval(look);
    };
  }, [pairing, load]);

  const left = pairing ? Math.max(0, pairing.expiresAt - now) : 0;
  const count = devices?.length ?? 0;
  // a new phone showed up: the code was used
  const used = pairing !== null && count > pairing.before;
  const showCode = pairing !== null && left > 0 && !used;

  const addPhone = async () => {
    setBusy(true);
    setFailed(false);
    try {
      const res = await fetch("/api/admin/calls/devices", { method: "POST" });
      if (!res.ok) throw new Error(String(res.status));
      const made = (await res.json()) as Omit<Pairing, "before">;
      setNow(Date.now());
      setPairing({ ...made, before: count });
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };

  const remove = async (d: Device) => {
    if (!window.confirm(`Remove ${d.name}? It stops ringing at once.`)) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/calls/devices?id=${encodeURIComponent(d.id)}`, { method: "DELETE" });
      if (!res.ok && res.status !== 404) throw new Error(String(res.status));
      await load();
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-3 rounded-xl border border-border bg-card p-4">
      <div className="flex flex-wrap items-center gap-3">
        <Smartphone className="size-4 text-primary" />
        <div className="min-w-0 flex-1 space-y-0.5">
          <p className="text-sm font-medium text-foreground">Phones</p>
          <p className="text-xs text-muted-foreground">Phones paired here ring like a phone call when a visitor picks «كلّم محمد».</p>
          {!fcm && <p className="text-xs text-amber-600 dark:text-amber-400">FCM isn&apos;t set up on the server, so paired phones won&apos;t ring.</p>}
          {failed && <p className="text-xs text-destructive">Something went wrong. Try again.</p>}
        </div>
        <button type="button" disabled={busy} onClick={() => void addPhone()} className={btn}>
          {busy ? <Loader2 className="size-3.5 animate-spin" /> : <Plus className="size-3.5" />}
          Add phone
        </button>
      </div>

      {showCode && pairing && (
        <div className="rounded-lg border border-dashed border-border bg-background p-3 text-center">
          <p className="font-mono text-2xl font-semibold tracking-[0.2em] text-foreground" dir="ltr">
            {pairing.code}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">Type this code in the 7lol calls app · expires in {clock(left)}</p>
        </div>
      )}

      {devices === null ? (
        !failed && <p className="text-xs text-muted-foreground">Checking…</p>
      ) : devices.length === 0 ? (
        <p className="text-xs text-muted-foreground">No phone paired yet.</p>
      ) : (
        <ul className="divide-y divide-border">
          {devices.map((d) => (
            <li key={d.id} className="flex items-center gap-3 py-2">
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm text-foreground">{d.name}</p>
                <p className="text-xs text-muted-foreground">
                  paired {day(d.createdAt)} · last seen {ago(d.lastSeenAt, now)}
                </p>
              </div>
              <button type="button" disabled={busy} onClick={() => void remove(d)} className={cn(btn, "hover:text-destructive")}>
                <Trash2 className="size-3.5" />
                Remove
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

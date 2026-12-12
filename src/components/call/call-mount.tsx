"use client";

import { lazy, Suspense, useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";

// the sheet's code loads the first time someone opens it, not with every page
const CallSheet = lazy(() => import("./call-sheet"));

type WebkitWindow = Window & { webkitAudioContext?: typeof AudioContext };

/**
 * Opens «كلّمنا» from any `<a href="#call">` (the footers) or a `call:open` event (the chat's
 * button). The AudioContext is made right here, inside the visitor's tap: iPhone Safari plays
 * sound only when it starts from a tap, and the sheet's prompts play after awaits.
 */
export function CallMount({ whatsapp }: { whatsapp: string | null }) {
  const pathname = usePathname() || "/";
  const hidden = pathname === "/admin" || pathname.startsWith("/admin/");
  const [session, setSession] = useState<{ audio: AudioContext | null } | null>(null);
  const openRef = useRef(false);
  const opener = useRef<HTMLElement | null>(null);
  const audioRef = useRef<AudioContext | null>(null);

  const open = useCallback(() => {
    if (openRef.current) return;
    openRef.current = true;
    opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    let audio: AudioContext | null = null;
    try {
      const Ctx = window.AudioContext ?? (window as WebkitWindow).webkitAudioContext;
      audio = Ctx ? new Ctx() : null;
      void audio?.resume().catch(() => {});
    } catch {
      audio = null;
    }
    audioRef.current = audio;
    setSession({ audio });
  }, []);

  const close = useCallback(() => {
    openRef.current = false;
    void audioRef.current?.close().catch(() => {});
    audioRef.current = null;
    setSession(null);
    const back = opener.current;
    opener.current = null;
    // the chat's «كلّمنا» button is gone once the chat closed: its launcher takes the focus instead
    if (back?.isConnected) back.focus();
    else document.querySelector<HTMLElement>(".ask-fab")?.focus();
  }, []);

  useEffect(() => {
    if (hidden) return;
    const onOpen = () => open();
    const onClick = (e: MouseEvent) => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const link = (e.target as Element | null)?.closest?.('a[href="#call"]');
      if (!link) return;
      e.preventDefault();
      open();
    };
    window.addEventListener("call:open", onOpen);
    // capture: before the page's own link handling (smooth scrolling, the journey)
    document.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("call:open", onOpen);
      document.removeEventListener("click", onClick, true);
    };
  }, [hidden, open]);

  if (hidden || !session) return null;
  return (
    <Suspense fallback={null}>
      <CallSheet whatsapp={whatsapp} audio={session.audio} onClose={close} />
    </Suspense>
  );
}

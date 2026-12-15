import type { MouseEvent } from "react";

/**
 * Google Analytics, through the site's Google Tag Manager container. Blank id = off, and then
 * nothing loads and track() does nothing. Only the kind of thing that happened is ever sent:
 * never a name, a number, an email, or anything the visitor wrote.
 */
const id = process.env.NEXT_PUBLIC_GTM_ID?.trim() ?? "";
export const GTM_ID = /^GTM-[A-Z0-9]{4,12}$/.test(id) ? id : "";

type Events = {
  /** WhatsApp opened, from any link on the site */
  whatsapp_click: undefined;
  chat_open: undefined;
  /** a call that really began: the assistant answered, or Mohamed's phone is ringing */
  call_start: { call_kind: "assistant" | "owner" };
  /** Google's own name for a new client request: his contact details reached the site */
  generate_lead: { lead_source: "form" | "chat" | "call" | "voicemail" };
};

declare global {
  interface Window {
    dataLayer?: unknown[];
  }
}

// Google's tag reads the `arguments` object itself; a plain array is ignored
// eslint-disable-next-line @typescript-eslint/no-unused-vars
function gtag(..._args: unknown[]) {
  // eslint-disable-next-line prefer-rest-params
  (window.dataLayer ??= []).push(arguments);
}

let ready = false;
function prepare() {
  if (ready) return;
  ready = true;
  // statistics only: no ads, and no matching of visitors by their email or number
  gtag("consent", "default", {
    ad_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied",
    analytics_storage: "granted",
  });
  gtag("js", new Date());
}

let loading = false;
export function loadAnalytics() {
  if (!GTM_ID || loading) return;
  loading = true;
  prepare();
  const s = document.createElement("script");
  s.async = true;
  s.src = `https://www.googletagmanager.com/gtm.js?id=${GTM_ID}`;
  document.head.appendChild(s);
}

/** Counts something that happened. Before Google's file has loaded it waits in line. */
export function track<E extends keyof Events>(event: E, ...[params]: Events[E] extends undefined ? [] : [Events[E]]) {
  if (!GTM_ID || typeof window === "undefined") return;
  prepare();
  gtag("event", event, params ?? {});
}

/**
 * A WhatsApp link that carries the visitor's words. Analytics records the address of every outside
 * link that's clicked, so the link itself stays bare and the words join only as it opens.
 */
export const bareLink = (href: string) => href.split("?")[0];
export function openFullLink(e: MouseEvent, href: string) {
  e.preventDefault();
  window.open(href, "_blank", "noopener,noreferrer");
}

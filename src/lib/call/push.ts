import webpush from "web-push";
import { deletePushSub, listPushSubs } from "./store";

/**
 * Notifications on Mohamed's phone and laptop (Web Push), until he has an app that rings. Every
 * browser he turned them on in gets each one. Keys come from VAPID_PUBLIC_KEY / VAPID_PRIVATE_KEY
 * (made on the server by scripts/vapid-keys.mjs); without them nothing is sent. Never throws.
 */

export interface PushPayload {
  title: string;
  body: string;
  /** where a tap on the notification goes */
  url: string;
  /** a newer notification with the same tag replaces the older one */
  tag: string;
  /** an incoming call: stays on screen until tapped, and vibrates */
  requireInteraction?: boolean;
}

export type SendFn = (
  subscription: webpush.PushSubscription,
  payload: string,
  options: webpush.RequestOptions,
) => Promise<unknown>;

function keys(): { publicKey: string; privateKey: string; subject: string } | null {
  const publicKey = process.env.VAPID_PUBLIC_KEY?.trim();
  const privateKey = process.env.VAPID_PRIVATE_KEY?.trim();
  if (!publicKey || !privateKey) return null;
  const subject = process.env.VAPID_SUBJECT?.trim() || process.env.NEXT_PUBLIC_SITE_URL?.trim() || "https://7lol.online";
  return { publicKey, privateKey, subject };
}

/** The key a browser subscribes with, or null while push isn't set up on this server. */
export function pushPublicKey(): string | null {
  return keys()?.publicKey ?? null;
}

const hostOf = (endpoint: string) => {
  try {
    return new URL(endpoint).host;
  } catch {
    return "?";
  }
};

export async function sendPush(payload: PushPayload, send: SendFn = webpush.sendNotification): Promise<{ sent: number; removed: number }> {
  const vapid = keys();
  if (!vapid) return { sent: 0, removed: 0 };

  let subs;
  try {
    subs = await listPushSubs();
  } catch (err) {
    console.warn("[push] could not read the subscriptions:", err);
    return { sent: 0, removed: 0 };
  }

  const body = JSON.stringify(payload);
  const options: webpush.RequestOptions = {
    TTL: 3600,
    urgency: "high",
    vapidDetails: { subject: vapid.subject, publicKey: vapid.publicKey, privateKey: vapid.privateKey },
  };

  let sent = 0;
  let removed = 0;
  await Promise.all(
    subs.map(async (s) => {
      try {
        await send({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, body, options);
        sent++;
      } catch (err) {
        const status = err instanceof webpush.WebPushError ? err.statusCode : 0;
        if (status === 404 || status === 410) {
          // the browser dropped this subscription: forget it
          await deletePushSub(s.endpoint).catch(() => {});
          removed++;
        } else {
          console.warn(`[push] sending to ${hostOf(s.endpoint)} failed (${status || "network"})`);
        }
      }
    }),
  );
  return { sent, removed };
}

import { phonesReady, ringPhones } from "./fcm";
import { sharedPushBudget } from "./push-budget";
import { sendPush } from "./push";

/**
 * Where a ring goes besides the open admin pages: Mohamed's paired phones over FCM when one is
 * ready, otherwise the browsers' Web Push «مكالمة جاية» as before. One slot of the hour's budget
 * either way; past the budget nothing is sent (the open pages still ring).
 */
export async function notifyRing(
  call: { id: string; name: string; contact: string },
  untilMs: number,
  deps: {
    allow?: (o: "ring") => boolean;
    phonesReady?: () => Promise<boolean>;
    ringPhones?: typeof ringPhones;
    sendPush?: typeof sendPush;
  } = {},
): Promise<"fcm" | "webpush" | "budget"> {
  const allow = deps.allow ?? ((o: "ring") => sharedPushBudget()(o));
  if (!allow("ring")) return "budget";
  if (await (deps.phonesReady ?? phonesReady)()) {
    await (deps.ringPhones ?? ringPhones)(call.id, untilMs);
    return "fcm";
  }
  await (deps.sendPush ?? sendPush)({
    title: "مكالمة جاية",
    body: `${call.name} · ${call.contact}`,
    url: `/admin?tab=calls&call=${call.id}`,
    tag: `call-${call.id}`,
    requireInteraction: true,
  });
  return "webpush";
}

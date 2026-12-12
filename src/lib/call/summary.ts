import { appendLeadNotes } from "@/lib/cms/repository";
import { errorLabel } from "@/lib/error-label";
import { normalizePhone } from "@/lib/contact-format";
import { fetchConversation } from "./elevenlabs";
import { phone } from "./outcome";
import { sendPush } from "./push";
import { aiCallsAwaitingSummary, findCall, updateCall } from "./store";

/**
 * After an assistant call, our server asks ElevenLabs for the conversation's summary (no webhook to
 * set up). It asks a few times after the call ends, and again whenever the admin lists the calls or
 * the sweep runs, for a day. The summary is kept on the call, added to its lead once, and sent to
 * Mohamed's phone.
 */

const DAY_MS = 24 * 60 * 60 * 1000;
// a token that never became a conversation (the mic was refused, the tab closed) has nothing to
// fetch: after two hours it's given up, so it stops being asked about
const GIVE_UP_MS = 2 * 60 * 60 * 1000;
const LATER_MS = [20_000, 60_000, 180_000];
const TOPIC_AR = { project: "مشروع", question: "سؤال", other: "غيره" } as const;

// one fetch per call at a time: the admin list and a timer can't both append to the lead
const inFlight = new Set<string>();

export async function collectSummary(callId: string, now = Date.now()): Promise<"saved" | "pending" | "skipped"> {
  if (inFlight.has(callId)) return "skipped";
  inFlight.add(callId);
  try {
    const call = await findCall(callId);
    if (!call || call.kind !== "ai" || call.status !== "completed" || call.aiSummary !== null || !call.providerConversationId) return "skipped";
    const conv = await fetchConversation(call.providerConversationId);
    if (!conv || !conv.ready) {
      const endedAt = call.endedAt ? Date.parse(call.endedAt) : now;
      if (now - endedAt < GIVE_UP_MS) return "pending";
      await updateCall(call.id, { aiSummary: "" });
      return "saved";
    }

    const summary = [conv.summary, conv.projectSummary ? `المشروع: ${conv.projectSummary}` : ""].filter(Boolean).join("\n");
    // what the visitor said, kept apart from the card: a number that isn't one is left out
    const heardPhone = conv.heardPhone ? normalizePhone(conv.heardPhone) : null;
    const heardContact = heardPhone && "phone" in heardPhone ? heardPhone.phone : "";
    // "" means fetched and empty: it won't be asked again
    await updateCall(call.id, {
      aiSummary: summary,
      aiTopic: conv.topic,
      aiTranscript: conv.transcript || null,
      heardName: conv.heardName,
      heardContact,
      ...(conv.seconds !== null ? { durationSeconds: conv.seconds } : {}),
    });
    if (!summary) return "saved";

    if (call.leadId) {
      const topic = conv.topic ? ` (${TOPIC_AR[conv.topic]})` : "";
      await appendLeadNotes(call.leadId, `ملخص المساعد${topic}: ${summary}`);
    }
    if (phone("summary")) {
      const name = call.name || conv.heardName;
      const who = name ? `${name}: ` : "";
      void sendPush({
        title: "ملخص من المساعد",
        body: `${who}${summary}`.slice(0, 120),
        url: `/admin?tab=calls&call=${call.id}`,
        tag: `call-${call.id}`,
      }).catch(() => {});
    }
    return "saved";
  } catch (err) {
    console.error("[calls] could not collect a summary:", errorLabel(err));
    return "pending";
  } finally {
    inFlight.delete(callId);
  }
}

/** A few tries after the call ends; the admin list and the sweep pick up whatever these miss. */
export function collectSummaryLater(callId: string): void {
  for (const ms of LATER_MS) {
    const t = setTimeout(() => void collectSummary(callId), ms);
    t.unref?.();
  }
}

/** Up to 5 ended assistant calls from the last day still without a summary. Never throws. */
export async function collectPendingSummaries(now = Date.now()): Promise<void> {
  try {
    const waiting = await aiCallsAwaitingSummary(new Date(now - DAY_MS), 5);
    for (const call of waiting) await collectSummary(call.id, now);
  } catch (err) {
    console.error("[calls] could not collect summaries:", errorLabel(err));
  }
}

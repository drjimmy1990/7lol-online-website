import { createLead } from "@/lib/cms/repository";
import { notifyN8n } from "@/lib/n8n-notify";
import { rateLimiter } from "@/lib/rate-limit";
import { sendPush } from "./push";
import { updateCall } from "./store";
import type { Call } from "./types";

/**
 * What happens once a call has something for Mohamed: a lead in the inbox (once per call), a
 * notification on his devices, and `call.created` for n8n. Never throws: the caller's request
 * already succeeded.
 */

// someone switching addresses could make many missed calls: past 10 an hour, the leads still land
// but his phone stays quiet
const missedPushes = rateLimiter({ windowMs: 60 * 60 * 1000, perIp: 10 });

const SITE = () => process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/$/, "") || "https://7lol.online";

function notesFor(call: Call, outcome: "voicemail" | "missed"): string {
  const first =
    outcome === "voicemail"
      ? `رسالة صوتية (${call.voicemailSeconds ?? 0} ثانية). اسمعها من تاب Calls في الأدمن.`
      : "مكالمة فايتة: ساب اسمه ورقمه ومابعتش رسالة.";
  return [first, call.email ? `الإيميل: ${call.email}` : ""].filter(Boolean).join("\n\n");
}

export async function recordOutcome(call: Call, outcome: "voicemail" | "missed"): Promise<void> {
  let leadId = call.leadId;
  try {
    if (!leadId && call.contact) {
      const lead = await createLead({
        track: "call",
        sector: call.page.slice(0, 80) || "/",
        features: [],
        timeline: "-",
        name: call.name,
        contact: call.contact,
        notes: notesFor(call, outcome),
        locale: "ar",
      });
      leadId = lead.id;
      await updateCall(call.id, { leadId });
    }
  } catch (err) {
    console.error("[calls] could not save the lead:", err);
  }

  const url = `/admin?tab=calls&call=${call.id}`;
  const tasks: Promise<unknown>[] = [];
  if (outcome === "voicemail") {
    tasks.push(sendPush({ title: "رسالة صوتية جديدة", body: `${call.name} · ${call.voicemailSeconds ?? 0} ثانية`, url, tag: `call-${call.id}` }));
  } else if (!missedPushes("missed")) {
    tasks.push(sendPush({ title: "مكالمة فايتة", body: `${call.name} · ${call.contact}`, url, tag: `call-${call.id}` }));
  }
  tasks.push(
    notifyN8n(process.env.N8N_CALL_WEBHOOK_URL || process.env.N8N_LEAD_WEBHOOK_URL, {
      event: "call.created",
      call: { id: call.id, kind: call.kind, status: call.status, seconds: call.voicemailSeconds },
      visitor: { name: call.name, phone: call.contact, email: call.email || null },
      page: call.page,
      leadId,
      adminUrl: `${SITE()}${url}`,
    }),
  );
  // the visitor doesn't wait for Mohamed's phone or for n8n
  void Promise.allSettled(tasks);
}

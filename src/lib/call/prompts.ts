// What the «كلّمنا» menu says, recorded once with scripts/generate-call-prompts.ts into
// public/audio/call/<id>.mp3. Change a line here and the next run re-records only that one.

export type PromptId =
  | "welcome"
  | "opt_ai"
  | "opt_owner"
  | "opt_voicemail"
  | "ai_down"
  | "owner_busy"
  | "after_beep"
  | "sent"
  | "error"
  | "bye";

export const CALL_PROMPTS: Record<PromptId, string> = {
  welcome: "أهلاً بيك في حلول أونلاين. اختار اللي يناسبك.",
  opt_ai: "لو عايز تتكلم مع المساعد الذكي، اضغط واحد.",
  opt_owner: "لو عايز تكلّم محمد بنفسه، اضغط اتنين.",
  opt_voicemail: "ولو حابب تسيب رسالة صوتية، اضغط تلاتة.",
  ai_down: "المساعد الذكي واقف دلوقتي، وهيرجع قريب. تقدر تسيب رسالة صوتية ومحمد هيرجعلك.",
  owner_busy: "محمد مش فاضي دلوقتي. سيب رسالتك بعد الصفارة، وهيرجعلك في أقرب وقت.",
  after_beep: "اتكلم بعد الصفارة. معاك دقيقتين.",
  sent: "رسالتك وصلت لمحمد. شكراً إنك كلمتنا.",
  error: "حصلت مشكلة عندنا. جرّب تاني، أو كلّمنا على الواتساب.",
  bye: "مع السلامة.",
};

export function promptUrl(id: PromptId): string {
  return `/audio/call/${id}.mp3`;
}

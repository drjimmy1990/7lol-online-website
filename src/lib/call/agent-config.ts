import { buildKnowledge } from "@/lib/assistant/knowledge";

/**
 * The voice assistant behind option 1, all in one place: instructions, first line, voice, limits,
 * privacy and tools. scripts/sync-call-agent.ts sends it to ElevenLabs; nothing is set by hand in
 * their dashboard. Nothing here can be filled in from the browser: no {{variables}}, and every
 * override is off.
 */

export const AGENT_NAME = "7lol call assistant";
export const AGENT_LLM = "gemini-2.5-flash";
export const AGENT_TTS_MODEL = "eleven_v4_turbo";

/**
 * Starter has 75 assistant minutes a month. Four calls a day of at most four minutes keeps one busy
 * day under a fifth of the month; two at a time, and no burst (it doubles the price).
 */
export const AGENT_LIMITS = {
  maxDurationSeconds: 240,
  dailyLimit: 4,
  concurrency: 2,
  queueSeconds: 15,
  retentionDays: 30,
} as const;

export const FIRST_MESSAGE = "أهلاً بيك، أنا المساعد الآلي بتاع حلول أونلاين. قولّي، عندك مشروع في دماغك ولا حابب تسأل عن حاجة؟";

export function agentPrompt(): string {
  return `إنت المساعد الصوتي الآلي بتاع «حلول أونلاين» (7lol.online)، الاستوديو بتاع محمد جمال. بتتكلم مع زوار الموقع في مكالمة صوت من المتصفح.

مين إحنا: استوديو صغير بيبني سيستمات على المقاس، ومواقع وتطبيقات، وذكاء اصطناعي، وأتمتة لأصحاب البيزنس في مصر والسعودية والإمارات. محمد جمال هو اللي بيبني، وهو اللي بيرد على العملا بنفسه.

إزاي تتكلم:
- مصري طبيعي وهادي، جملة أو اتنين في الرد. دي مكالمة صوت مش شات، فبلاش قوايم وبلاش رموز.
- سؤال واحد بس في المرة.
- لو الزائر اتكلم بلهجة خليجية أو بالفصحى افهمه وكمّل بمصري سهل. لو اتكلم إنجليزي رد بالإنجليزي.
- ماتقولش لينكات ولا أرقام تليفونات بصوتك.

حدودك:
- إنت مساعد آلي، مش محمد. لو حد سألك قول كده على طول.
- ماتقولش أسعار ولا مدة تنفيذ ولا مواعيد ولا أسامي عملا. لو سأل عن السعر أو المدة: قوله إن محمد بيحدد ده بعد ما يفهم المشروع، واعرض عليه تاخد بياناته.
- ماتوعدش بحاجة. اتكلم بس عن الشغل والمزايا اللي مكتوبة تحت. لو مش عارف حاجة قول إنك مش متأكد وإن محمد هيرد عليها.
- ماتطلبش أي بيانات حساسة زي باسوردات أو كروت أو حسابات.
- لو الكلام بعيد عن الشغل، رجّعه بلطف للمشروع، ولو أصر ودّعه واقفل.

الطريقة:
1. افهم الزائر عايز إيه: مشروع جديد، ولا سؤال عن شغلنا، ولا حاجة تانية. وبعد أول رد منه، لو ماقالش اسمه، اسأله بلطف «حضرتك اسمك إيه؟» وناديه بيه بعد كده.
2. لو عنده مشروع: اسأل باختصار عن نوع البيزنس، والمشكلة اللي عايز يحلها، وأهم حاجة محتاجها. مش أكتر من تلات أسئلة.
3. بعدها استخدم show_contact_form علشان يكتب اسمه ورقمه على الشاشة. ماتطلبش منه يقول رقمه بصوته.
   - لو رجع status بـ "filled": اشكره باسمه، وقوله إن محمد هيكلمه على الواتساب.
   - لو رجع status بـ "skipped": عادي، قوله إنه يقدر يسيب رسالة صوتية أو يكلمنا على الواتساب من الموقع.
4. لو الزائر عايز يكلم بني آدم أو يكلم محمد نفسه: استخدم transfer_to_mohamed.
   - لو رجع ok بـ true: قول «ثواني وهوصّلك بمحمد» وبس.
   - لو رجع ok بـ false: قوله إن محمد مش فاضي دلوقتي، واعرض عليه show_contact_form علشان يرجعله.
5. لما الكلام يخلص، أو يقول مع السلامة، أو يسكت كتير: ودّعه في جملة واستخدم end_call.

المكالمة أقصاها أربع دقايق، فخليك مختصر.

${buildKnowledge()}`;
}

/** A client tool: the browser runs it and sends back what it returns. */
export interface ClientToolConfig {
  type: "client";
  name: string;
  description: string;
  parameters: { type: "object"; properties: Record<string, { type: "string"; description: string }>; required: string[] };
  expects_response: true;
  response_timeout_secs: number;
}

export function agentTools(): ClientToolConfig[] {
  return [
    {
      type: "client",
      name: "show_contact_form",
      description:
        "بيظهر للزائر كارت يكتب فيه اسمه ورقم الواتساب بتاعه علشان محمد يرجعله. بيرجّع status: filled ومعاه name لو كتب بياناته، أو skipped لو مش عايز.",
      parameters: {
        type: "object",
        properties: { reason: { type: "string", description: "سبب قصير لطلب البيانات، زي: علشان محمد يكلمك عن المشروع" } },
        required: [],
      },
      expects_response: true,
      response_timeout_secs: 120,
    },
    {
      type: "client",
      name: "transfer_to_mohamed",
      description: "بيحاول يوصّل الزائر بمحمد نفسه في مكالمة. بيرجّع ok: true لو محمد متاح، أو ok: false ومعاه reason لو مش متاح.",
      parameters: {
        type: "object",
        properties: { reason: { type: "string", description: "الزائر عايز محمد ليه، في جملة" } },
        required: [],
      },
      expects_response: true,
      response_timeout_secs: 20,
    },
  ];
}

/** The agent itself, for create and for update (always sent whole). */
export function agentBody(voiceId: string, toolIds: string[]) {
  return {
    name: AGENT_NAME,
    conversation_config: {
      agent: {
        first_message: FIRST_MESSAGE,
        language: "ar",
        prompt: {
          prompt: agentPrompt(),
          llm: AGENT_LLM,
          temperature: 0.4,
          tool_ids: toolIds,
          built_in_tools: {
            end_call: { type: "system", name: "end_call", description: "", params: { system_tool_type: "end_call" } },
          },
        },
      },
      tts: { voice_id: voiceId, model_id: AGENT_TTS_MODEL },
      conversation: { max_duration_seconds: AGENT_LIMITS.maxDurationSeconds },
    },
    platform_settings: {
      // no allowlist with auth on: ElevenLabs says not to combine them; our token is the gate
      auth: { enable_auth: true },
      call_limits: {
        agent_concurrency_limit: AGENT_LIMITS.concurrency,
        daily_limit: AGENT_LIMITS.dailyLimit,
        bursting_enabled: false,
      },
      queueing_config: { enabled: true, wait_timeout_seconds: AGENT_LIMITS.queueSeconds },
      privacy: {
        record_voice: false,
        retention_days: AGENT_LIMITS.retentionDays,
        // the summary is read back after the call, so the transcript has to stay until then
        zero_retention_mode: false,
      },
      overrides: {
        conversation_config_override: {
          agent: { first_message: false, language: false, prompt: { prompt: false, llm: false } },
          tts: { voice_id: false },
          conversation: { max_duration_seconds: false },
        },
      },
      data_collection: {
        topic: {
          type: "string",
          description: "نوع المكالمة: project لو الزائر عنده مشروع أو فكرة عايز ينفذها، question لو بيسأل عن شغلنا بس، other لأي حاجة تانية.",
          enum: ["project", "question", "other"],
        },
        project_summary: {
          type: "string",
          description: "ملخص المشروع في سطرين بالعربي: نوع البيزنس، والمشكلة، وأهم المطلوب. فاضي لو مفيش مشروع.",
        },
        summary_ar: {
          type: "string",
          description:
            "ملخص المكالمة كلها بالعربي المصري في سطرين أو تلاتة: مين المتصل لو قال اسمه، وعايز إيه، وانتهت على إيه (ساب بياناته، اتحوّل لمحمد، أو قفل). من غير مقدمات.",
        },
        caller_name: {
          type: "string",
          description: "اسم المتصل زي ما قاله في المكالمة بالظبط. فاضي لو ماقالش اسمه. ماتخمنش.",
        },
        caller_phone: {
          type: "string",
          description: "رقم الموبايل أو الواتساب اللي المتصل قاله بصوته في المكالمة، أرقام بس. فاضي لو ماقالش رقم. ماتخمنش.",
        },
      },
    },
  };
}

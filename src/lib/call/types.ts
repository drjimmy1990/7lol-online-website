// A call from the site's «كلّمنا»: a voice message, a talk with the assistant, or Mohamed himself.

export type CallKind = "voicemail" | "ai" | "live";
export type CallStatus = "started" | "ringing" | "answered" | "missed" | "declined" | "completed" | "failed" | "unavailable";

export interface Call {
  id: string;
  kind: CallKind;
  status: CallStatus;
  name: string;
  contact: string;
  email: string;
  page: string;
  leadId: string | null;
  /** the assistant provider's own id for the conversation, so its webhook can find the call */
  providerConversationId: string | null;
  aiTopic: string | null;
  aiSummary: string | null;
  aiTranscript: string | null;
  /** the name and number the visitor said to the assistant, read from its analysis after the call:
   * not checked like the card's, so they never make a lead. "" when nothing was said. */
  heardName: string;
  heardContact: string;
  /** relative to data/, e.g. calls/voicemail/2026/12/<id>.webm */
  voicemailPath: string | null;
  voicemailMime: string | null;
  voicemailSeconds: number | null;
  createdAt: string;
  answeredAt: string | null;
  endedAt: string | null;
  durationSeconds: number | null;
}

/** What may change on a call after it starts. null clears a field. */
export type CallPatch = Partial<
  Pick<
    Call,
    | "status"
    | "name"
    | "contact"
    | "email"
    | "leadId"
    | "voicemailPath"
    | "voicemailMime"
    | "voicemailSeconds"
    | "aiTopic"
    | "aiSummary"
    | "aiTranscript"
    | "heardName"
    | "heardContact"
    | "providerConversationId"
    | "answeredAt"
    | "durationSeconds"
  >
>;

/** Mohamed's switches in the Calls tab: the assistant, and taking live calls himself. */
export interface CallSettings {
  aiEnabled: boolean;
  ownerAvailable: boolean;
}
export type CallSettingKey = "ai_enabled" | "owner_available";

/** A browser that asked to get Mohamed's call notifications (Web Push). */
export interface PushSub {
  endpoint: string;
  p256dh: string;
  auth: string;
  userAgent: string;
  createdAt: string;
}

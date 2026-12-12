import { errorLabel } from "@/lib/error-label";

/**
 * The server's two calls to ElevenLabs for the assistant: a token for one browser call (it comes
 * with the conversation's id, so we know which conversation is ours without asking the browser),
 * and the finished conversation's summary, pulled after the call. The key never leaves the server
 * and no response body is ever logged.
 */

const TIMEOUT_MS = 8000;
const ID_RE = /^[A-Za-z0-9_-]{1,100}$/;
const TOPICS = ["project", "question", "other"] as const;
export type AiTopic = (typeof TOPICS)[number];
const MAX_TRANSCRIPT = 8000;

const base = () => (process.env.ELEVENLABS_API_BASE?.trim() || "https://api.elevenlabs.io").replace(/\/+$/, "");
const apiKey = () => process.env.ELEVENLABS_API_KEY?.trim() || "";
const agentId = () => process.env.ELEVENLABS_AGENT_ID?.trim() || "";

/** The key and the agent are both set (the agent's id comes from the sync script). */
export function aiConfigured(): boolean {
  return Boolean(apiKey()) && ID_RE.test(agentId());
}

async function get(path: string): Promise<{ status: number; body: unknown } | null> {
  try {
    const res = await fetch(`${base()}${path}`, {
      headers: { "xi-api-key": apiKey(), Accept: "application/json" },
      signal: AbortSignal.timeout(TIMEOUT_MS),
      cache: "no-store",
    });
    const body = await res.json().catch(() => null);
    return { status: res.status, body };
  } catch (err) {
    console.error("[calls] ElevenLabs didn't answer:", errorLabel(err));
    return null;
  }
}

export type TokenResult =
  | { ok: true; token: string; conversationId: string | null }
  | { ok: false; reason: "unconfigured" | "refused" | "network" };

/**
 * The conversation id inside a WebRTC token: it is a LiveKit JWT whose room name carries it, which
 * is where the SDK itself finds it (`room.name.match(/conv_…/)`). Null when it isn't there.
 */
function conversationIdIn(token: string): string | null {
  try {
    const payload = JSON.parse(Buffer.from(token.split(".")[1] ?? "", "base64url").toString("utf8")) as {
      video?: { room?: unknown };
    };
    const room = typeof payload?.video?.room === "string" ? payload.video.room : "";
    return room.match(/conv_[A-Za-z0-9]+/)?.[0] ?? null;
  } catch {
    return null;
  }
}

/**
 * A WebRTC token for one call. Refused covers no minutes left, the daily limit, and anything odd.
 * The conversation id (for the summary afterwards) comes with the answer or inside the token;
 * without one the call still goes, only its summary is lost.
 */
export async function mintConversationToken(): Promise<TokenResult> {
  if (!aiConfigured()) return { ok: false, reason: "unconfigured" };
  const res = await get(`/v1/convai/conversation/token?agent_id=${encodeURIComponent(agentId())}`);
  if (!res) return { ok: false, reason: "network" };
  const b = res.body as { token?: unknown; conversation_id?: unknown } | null;
  if (res.status !== 200 || typeof b?.token !== "string" || !b.token) {
    console.warn(`[calls] ElevenLabs refused a token (${res.status})`);
    return { ok: false, reason: "refused" };
  }
  const given = typeof b.conversation_id === "string" && ID_RE.test(b.conversation_id) ? b.conversation_id : null;
  const conversationId = given ?? conversationIdIn(b.token);
  if (!conversationId) console.warn("[calls] an assistant call without a conversation id: no summary for it");
  return { ok: true, token: b.token, conversationId };
}

export interface AiConversation {
  /** done or failed: nothing more will come */
  ready: boolean;
  summary: string;
  topic: AiTopic | null;
  projectSummary: string;
  /** one line a turn, «المساعد: …» or «الزائر: …» */
  transcript: string;
  seconds: number | null;
  /** the name and number the visitor said, as the analysis wrote them; "" when none */
  heardName: string;
  heardPhone: string;
}

const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");
// what the analysis writes when nothing was said
const NOTHING = new Set(["null", "none", "n/a", "na", "unknown", "-", "غير معروف", "مش معروف", "لا يوجد", "مفيش", "لم يذكر", "مقالش"]);
const said = (v: unknown, max: number) => {
  const s = str(v);
  return NOTHING.has(s.toLowerCase()) ? "" : s.slice(0, max);
};

function transcriptText(items: unknown): string {
  if (!Array.isArray(items)) return "";
  const lines: string[] = [];
  for (const it of items as { role?: unknown; message?: unknown }[]) {
    const msg = str(it?.message);
    if (!msg) continue;
    lines.push(`${it.role === "agent" ? "المساعد" : "الزائر"}: ${msg}`);
  }
  const text = lines.join("\n");
  return text.length > MAX_TRANSCRIPT ? `${text.slice(0, MAX_TRANSCRIPT - 1)}…` : text;
}

/** One of our agent's conversations, or null: not found, not ours, or no answer. */
export async function fetchConversation(id: string): Promise<AiConversation | null> {
  if (!ID_RE.test(id) || !aiConfigured()) return null;
  const res = await get(`/v1/convai/conversations/${id}`);
  if (!res || res.status !== 200) return null;
  const b = res.body as {
    agent_id?: unknown;
    status?: unknown;
    transcript?: unknown;
    metadata?: { call_duration_secs?: unknown } | null;
    analysis?: { transcript_summary?: unknown; data_collection_results?: Record<string, { value?: unknown }> | null } | null;
  } | null;
  // someone else's conversation id can't attach someone else's text to our calls
  if (!b || b.agent_id !== agentId()) return null;
  const results = b.analysis?.data_collection_results ?? {};
  const topic = str(results?.topic?.value);
  const secs = b.metadata?.call_duration_secs;
  return {
    ready: b.status === "done" || b.status === "failed",
    // ours, asked for in Arabic; ElevenLabs' own summary comes in English
    summary: (str(results?.summary_ar?.value) || str(b.analysis?.transcript_summary)).slice(0, 1500),
    topic: (TOPICS as readonly string[]).includes(topic) ? (topic as AiTopic) : null,
    projectSummary: str(results?.project_summary?.value).slice(0, 400),
    transcript: transcriptText(b.transcript),
    seconds: typeof secs === "number" && Number.isFinite(secs) ? Math.max(0, Math.round(secs)) : null,
    heardName: said(results?.caller_name?.value, 80),
    heardPhone: said(results?.caller_phone?.value, 40),
  };
}

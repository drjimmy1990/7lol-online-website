// Sends the voice assistant's settings (src/lib/call/agent-config.ts) to ElevenLabs: creates the
// agent and its two tools the first time, updates them after that. It changes Mohamed's account,
// so it runs only with his yes. Prints the agent's id and nothing else; never the key, never a
// response body.
//
//   npx tsx --env-file-if-exists=.env.local scripts/sync-call-agent.ts [--dry-run]
//
// Needs ELEVENLABS_API_KEY (with ElevenAgents write access) and ELEVENLABS_VOICE_ID. Set
// ELEVENLABS_AGENT_ID after the first run, so the next runs update the same agent.
import { agentBody, agentPrompt, agentTools, type ClientToolConfig } from "../src/lib/call/agent-config";

const base = (process.env.ELEVENLABS_API_BASE?.trim() || "https://api.elevenlabs.io").replace(/\/+$/, "");
const key = process.env.ELEVENLABS_API_KEY?.trim() || "";
const voice = process.env.ELEVENLABS_VOICE_ID?.trim() || "";
const agentId = process.env.ELEVENLABS_AGENT_ID?.trim() || "";
const dryRun = process.argv.includes("--dry-run");

class Refused extends Error {}

/** The fields this script reads from ElevenLabs' answers; each one is checked before use. */
interface Answer {
  id?: unknown;
  agent_id?: unknown;
  tools?: unknown;
}

async function api(method: string, path: string, body?: unknown): Promise<Answer | null> {
  let res: Response;
  try {
    res = await fetch(`${base}${path}`, {
      method,
      headers: { "xi-api-key": key, "Content-Type": "application/json", Accept: "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(20_000),
    });
  } catch {
    throw new Refused(`${method} ${path.split("?")[0]}: no answer`);
  }
  if (!res.ok) throw new Refused(`${method} ${path.split("?")[0]}: HTTP ${res.status}`);
  return res.json().catch(() => ({}));
}

async function syncTools(wanted: ClientToolConfig[]): Promise<string[]> {
  const list = await api("GET", "/v1/convai/tools");
  const existing = new Map<string, string>();
  for (const t of Array.isArray(list?.tools) ? list.tools : []) {
    const name = t?.tool_config?.name;
    if (typeof name === "string" && typeof t?.id === "string") existing.set(name, t.id);
  }
  const ids: string[] = [];
  for (const tool of wanted) {
    const id = existing.get(tool.name);
    if (id) {
      await api("PATCH", `/v1/convai/tools/${encodeURIComponent(id)}`, { tool_config: tool });
      ids.push(id);
    } else {
      const made = await api("POST", "/v1/convai/tools", { tool_config: tool });
      if (typeof made?.id !== "string") throw new Refused("POST /v1/convai/tools: no id came back");
      ids.push(made.id);
    }
  }
  return ids;
}

async function main() {
  const tools = agentTools();
  if (dryRun) {
    console.log(`prompt: ${agentPrompt().length} characters`);
    console.log(`tools: ${tools.map((t) => t.name).join(", ")}`);
    console.log(`agent: ${agentId ? "update the one in ELEVENLABS_AGENT_ID" : "create a new one"}`);
    return;
  }
  if (!key) throw new Refused("ELEVENLABS_API_KEY isn't set");
  if (!voice) throw new Refused("ELEVENLABS_VOICE_ID isn't set");

  const toolIds = await syncTools(tools);
  const body = agentBody(voice, toolIds);
  let id = agentId;
  if (id) {
    await api("PATCH", `/v1/convai/agents/${encodeURIComponent(id)}`, body);
  } else {
    const made = await api("POST", "/v1/convai/agents/create", body);
    if (typeof made?.agent_id !== "string") throw new Refused("POST /v1/convai/agents/create: no agent_id came back");
    id = made.agent_id;
  }
  console.log(`agent_id=${id}`);
}

main().catch((err) => {
  console.error(err instanceof Refused ? `sync stopped: ${err.message}` : "sync stopped: unexpected error");
  process.exit(1);
});

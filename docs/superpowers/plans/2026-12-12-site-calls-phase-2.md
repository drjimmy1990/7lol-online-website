# Site calls, phase 2: the assistant (option 1)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Option 1 in «كلّمنا» connects the visitor to an ElevenLabs voice agent in Mohamed's voice. When the visitor leaves a name and number the agent takes them, and that becomes a lead straight away. After the call, the summary reaches the lead, the admin Calls tab and Mohamed's phone.

**Architecture:**
- The server mints a WebRTC conversation token for each call and keeps the `conversation_id` that comes back with it. The browser runs `@elevenlabs/client`, loaded only when option 1 is chosen.
- The agent's two client tools post to our routes. Those routes are tied to the call by its call token.
- After the call, our server pulls the summary itself with `GET /v1/convai/conversations/{id}`; no webhook. It does this:
  - a few delayed tries after the end beacon;
  - on every admin list;
  - from the sweep.
- The agent's whole configuration lives in `agent-config.ts`, and a sync script pushes it to Mohamed's account. That script runs only with his yes.

**Tech Stack:**
- `@elevenlabs/client` 1.42.0 (exact), with the audio worklets self-hosted under `public/elevenlabs/`.
- The ElevenLabs Agents REST API.
- The existing call store, rate limiter, push and n8n.

**Spec:** `docs/superpowers/specs/2026-12-12-site-calls-design.md` §5.4, §5.10, §5.11 and §5.12. API facts were checked against the ElevenLabs API reference and SDK source on 2026-12-12.

## Global Constraints

- **Copy:** natural Egyptian Arabic, real features only, and no price, delivery date or client name in the agent's instructions. Its first line says it is an automated assistant.
- **Nothing in the instructions comes from the browser:** no dynamic variables and no `{{…}}` anywhere in the prompt or the first message.
- **Agent settings:**
  - `enable_auth: true`.
  - Every override set to `false`.
  - `max_duration_seconds: 240`.
  - `call_limits`: `daily_limit: 4`, `agent_concurrency_limit: 2`, `bursting_enabled: false`.
  - Queue: on, `wait_timeout_seconds: 15`.
  - Privacy: `record_voice: false`, `retention_days: 30`.
  - Voice: `ELEVENLABS_VOICE_ID`, `eleven_v4_turbo`, language `ar`.
- **Tools:**
  - `show_contact_form`: client tool, `expects_response`, 120 s.
  - `transfer_to_mohamed`: client tool, `expects_response`, 20 s.
  - The system tool `end_call`.
  - `data_collection` holds `topic` (enum `project` | `question` | `other`) and `project_summary`.
- **Limits per IP:**
  - AI token: 2 per 24 h.
  - Contact card and transfer: 20 per 10 min.
- **Secrets:**
  - `ELEVENLABS_API_KEY` stays on the server and is never printed or logged.
  - Error logs use `errorLabel` and never contain a visitor's data or an ElevenLabs response body.
- **Spending:**
  - No test of ours opens a real agent conversation: every check runs against a fake ElevenLabs.
  - The sync script makes no calls in `--dry-run`.
  - Its real run waits for Mohamed's yes and a key with ElevenAgents access.
- **Defaults are off:**
  - `ai_enabled` starts false.
  - With it off, or the key and agent unset, option 1 plays «المساعد واقف» exactly as in phase 1.
- **Repo rules:** as in phase 1. Run impact before editing an existing symbol, use explicit `git add`, run `detect_changes` (staged) before each commit, and add the Co-Authored-By line.
  - The phase-1 symbols touched here are `staleStartedCalls`, `sweepStaleCalls`, `recordOutcome`, the `/api/call/end` POST, `CallSheet`, `CallsPanel` and `nextConfig` headers.

## Review Focus

1. **A visitor fakes the tool calls without any agent.** They post `/api/call/contact` and `/api/call/transfer` with their own call token. Each takes one lead per call, is limited, and only works on an `ai` call that is still `started`. Pinned in Task 4.
2. **The agent never connects, or drops mid-call** (no minutes left, daily limit, queue timeout, a network drop). The visitor hears «المساعد واقف» and gets the menu back. A call whose tab was killed ends in the sweep, and any contact it took has its lead already. Pinned in Tasks 4 and 6.
3. **The summary isn't ready when the call ends.** The pulls keep trying for 24 h, and one empty analysis stops them. The summary is appended to the lead once, never twice. Pinned in Task 4.
4. **A conversation id from another agent, or a fake one.** The pull compares `agent_id` with ours and ignores anything else. Pinned in Task 2.
5. **CSP in production blocks the SDK.** The hosts are in `connect-src`, the worklets come from `'self'`, and a production-build probe with a fake token shows no CSP violation. Pinned in Task 6.

---

### Task 1: Settings, and the store for assistant calls

**Files:**
- Modify: `src/lib/call/store.ts`, `src/lib/call/types.ts`, `src/db/schema.ts` (`callSettings` table)
- Test: `scripts/test-call-store.ts`

**Interfaces:**
- **Produces:**
  - `getCallSettings(): Promise<{ aiEnabled: boolean; ownerAvailable: boolean }>`; both default to false.
  - `setCallSetting(key: "ai_enabled" | "owner_available", on: boolean): Promise<void>`.
  - `createCall(input)` now takes an optional `providerConversationId`.
  - `CallPatch` adds `name`, `contact` and `email`.
  - `staleStartedCalls(before: Date, kind: CallKind, limit?)`.
  - `aiCallsAwaitingSummary(since: Date, limit?): Promise<Call[]>` returns `ai` calls with status `completed`, `ai_summary IS NULL`, a provider id, and `created_at >= since`, oldest first.
- **Table:** `call_settings (key text primary key, value text not null, updated_at timestamptz)`. The JSON fallback keeps a `settings` map in the calls file.

- [ ] Add these tests to `scripts/test-call-store.ts`:
  - Settings default to off and round-trip.
  - An `ai` call created with a provider id keeps that id.
  - `updateCall` sets name, contact and email, clipped like `createCall`.
  - `staleStartedCalls(before, "ai")` returns only `ai` calls.
  - `aiCallsAwaitingSummary` skips calls that are `started`, have a summary (`""` included), or are older than `since`.

  Run them and watch them fail.
- [ ] Implement the changes. Run `npx tsx scripts/test-call-store.ts`; it passes. Commit.

### Task 2: The ElevenLabs server calls

**Files:**
- Create: `src/lib/call/elevenlabs.ts`
- Test: `scripts/test-call-elevenlabs.ts`, which runs a fake API on `127.0.0.1` and sets `ELEVENLABS_API_BASE` to it.

**Interfaces:**
- **Produces:**
  - `aiConfigured(): boolean`: the key and `ELEVENLABS_AGENT_ID` are both set.
  - `mintConversationToken(): Promise<{ ok: true; token: string; conversationId: string } | { ok: false; reason: "unconfigured" | "refused" | "network" }>`
    - Calls `GET {base}/v1/convai/conversation/token?agent_id=…` with the `xi-api-key` header and an 8 s timeout.
    - `ok` only when the answer is 200 and both strings are present.
  - `fetchConversation(id: string): Promise<AiConversation | null>`
    - Calls `GET {base}/v1/convai/conversations/{id}`.
    - Returns null for a non-200, a network error, or an `agent_id` that isn't ours.
    - `AiConversation = { ready: boolean; summary: string; topic: string | null; projectSummary: string; transcript: string; seconds: number | null }`.
    - `ready` is true when the status is `done` or `failed`.
    - `transcript` has one line per turn, «المساعد: …» or «الزائر: …», and is cut to 8000 characters.
- `base` is `ELEVENLABS_API_BASE`, or `https://api.elevenlabs.io` when that is unset.

- [ ] Write the tests against the fake API:
  - The token's happy path, and the fake saw the right `agent_id` and the key header.
  - A 402 or 429 gives `refused`; an unset agent id gives `unconfigured`.
  - A conversation that is `done` maps every field.
  - A conversation that is `processing` gives `ready: false`.
  - A different `agent_id` gives null.
  - A 404 gives null.
  - Nothing printed contains the key.

  Run them and watch them fail.
- [ ] Implement. The tests pass. Commit.

### Task 3: The agent's configuration and the sync script

**Files:**
- Create: `src/lib/assistant/knowledge.ts`, `src/lib/call/agent-config.ts`, `scripts/sync-call-agent.ts`
- Test: `scripts/test-sync-call-agent.ts`, which runs the script against a fake API.

**Interfaces:**
- **Produces:**
  - `buildKnowledge(): string`
    - One line per project with a page: title, category label, the problem and what was built.
    - Then the four service categories.
    - Built only from `FEATURED_PROJECTS` and `CATEGORY_LABELS`.
  - `AGENT_NAME = "7lol call assistant"`
  - `agentTools(): ToolConfig[]`, the two client tools.
  - `agentBody(voiceId: string, toolIds: string[]): object`, which carries every value in Global Constraints and an `llm` of `gemini-2.5-flash`.
- **What the script does:**
  - Usage: `npx tsx --env-file-if-exists=.env.local scripts/sync-call-agent.ts [--dry-run]`.
  - `--dry-run` prints the prompt length and the tool names. It makes no network call.
  - A real run:
    - lists `GET /v1/convai/tools`;
    - for each tool, `PATCH /v1/convai/tools/{id}` when one with that name exists, otherwise `POST /v1/convai/tools`;
    - then `PATCH /v1/convai/agents/{ELEVENLABS_AGENT_ID}` when that is set, otherwise `POST /v1/convai/agents/create`;
    - prints only `agent_id=<id>`.
  - Exits 1 with the HTTP status (never the body) on failure.

- [ ] Write the test. Run the script twice against the fake, first without and then with an agent id. Check:
  - The tools are created, then patched.
  - The agent is created, then patched.
  - In the body:
    - `enable_auth === true`;
    - every leaf under `overrides` is `false`;
    - the limits, queue, privacy, voice, model, `max_duration_seconds` and language;
    - `built_in_tools.end_call`;
    - `tool_ids` match;
    - `data_collection` has `topic` with the enum, and `project_summary`;
    - no `{{` anywhere.
  - The first message names «مساعد آلي».
  - The prompt contains «محمد» and no digits followed by «ريال», «جنيه» or «$».
  - stdout never contains the key.
  - `--dry-run` makes zero requests.

  Run it and watch it fail.
- [ ] Implement. The test passes. Commit.

### Task 4: The public routes, the outcome and the summaries

**Files:**
- Create:
  - `src/app/api/call/options/route.ts`
  - `src/app/api/call/ai/route.ts`
  - `src/app/api/call/contact/route.ts`
  - `src/app/api/call/transfer/route.ts`
  - `src/lib/call/summary.ts`
- Modify:
  - `src/app/api/call/end/route.ts`: an `ai` call that is `started` ends as `completed`, then its summary is collected later.
  - `src/lib/call/outcome.ts`: adds outcome `"ai"`.
  - `src/lib/call/sweep.ts`: `ai` calls still `started` after 10 min become `completed`, and the sweep collects pending summaries.
  - `src/app/api/admin/calls/route.ts`: collects pending summaries before listing.
  - `src/lib/cms/repository.ts`: adds `appendLeadNotes(id: string, text: string): Promise<void>`.
- Test: `scripts/call-check.mjs` gets new cases. A fake ElevenLabs runs on `127.0.0.1:59793`, and the site runs with `ELEVENLABS_API_BASE` pointed at it plus test key and agent id values.

**What each route and module does:**
- **`GET /api/call/options`:** returns `{ ai, owner }`.
  - `ai` = `aiEnabled && aiConfigured()`.
  - `owner` is false in this phase.
  - `no-store`.
- **`POST /api/call/ai`:** body `{ page?, website? }`, 4 KB max.
  1. A filled honeypot returns `{ available: false }`.
  2. AI off or unconfigured returns `{ available: false }`, without counting toward the limit.
  3. Limiter of 2 per IP per 24 h. Over it returns `{ available: false }`.
  4. Mint the token. On failure, `{ available: false }`.
  5. `createCall({ kind: "ai", providerConversationId })`, then 201 `{ available: true, token, conversationToken }`.
- **`POST /api/call/contact`:** `x-call-token`; body `{ name, phone, email?, website? }`, 16 KB max, with the same checks as `/api/call/start`.
  - The token must find an `ai` call that is `started`, else 404.
  - A call that already has a contact gets 409.
  - Limiter of 20 per 10 min, shared with transfer.
  - Saves name, contact and email, then `recordOutcome(call, "ai")`, then 201 `{ ok: true }`.
- **`POST /api/call/transfer`:** `x-call-token`; an `ai` call that is `started`; the shared limiter. Returns `{ ok: false, reason: "busy" }` in this phase.
- **`recordOutcome(call, "ai")`:**
  - Lead notes: «مكالمة مع المساعد الذكي. الملخص هيتضاف هنا بعد المكالمة.», plus the email line.
  - Push title «حد ساب رقمه للمساعد», body «<name> · <contact>».
  - n8n `call.created` with `kind: "ai"`.
- **`summary.ts`:**
  - `collectSummary(callId): Promise<"saved" | "pending" | "skipped">`:
    - Not ready returns `pending`.
    - Ready saves `aiSummary` (the summary, plus «المشروع: …» when there is a project summary), `aiTopic`, `aiTranscript` and `durationSeconds`.
    - An empty analysis is saved as `""`.
    - When the call has a lead, appends «ملخص المساعد: …» to it once.
    - Pushes «ملخص من المساعد», body = the first 120 characters, through `pushBudget` key `"summary"`.
  - `collectSummaryLater(callId)`: tries after 20 s, 60 s and 180 s (unref'd timers).
  - `collectPendingSummaries()`: up to 5 of `aiCallsAwaitingSummary(24 h ago)`. Never throws.

- [ ] Add these cases to `call-check.mjs`:
  1. With AI off, `options.ai` is false, and `ai` returns `available: false` without counting.
  2. Turn AI on through `POST /api/admin/calls/settings` (that route comes in Task 5; write the case now). Then `ai` returns 201 with `conversationToken`, and the fake saw the agent id.
  3. `contact` makes one `call` lead whose notes contain «المساعد», plus a `call.created` with `kind: "ai"`. A second `contact` gets 409.
  4. `transfer` returns busy.
  5. `end`, then `GET /api/admin/calls` (the fake answers `done` with a summary): the call has `aiSummary`, and the lead's notes contain «ملخص المساعد» exactly once after two lists.
  6. The third `ai` from the same IP returns `available: false`.
  7. The fake answering 402 gives `available: false`.
  8. `contact` with a voicemail call's token gets 404.

  Run them and watch them fail.
- [ ] Implement. Build, start, and run the check; every case passes. Run the unit scripts (`test-call-store`, `test-call-sweep`, `test-rate-limit`); they pass. Commit.

### Task 5: Admin settings and the Calls tab

**Files:**
- Create: `src/app/api/admin/calls/settings/route.ts`
- Modify: `src/components/admin/calls-panel.tsx`
- Test: the `call-check.mjs` cases from Task 4 (the settings route), plus a Playwright check in the scratchpad.

**Interfaces:**
- **`GET /api/admin/calls/settings`** returns `{ aiEnabled, ownerAvailable, aiConfigured }`.
- **`POST`** takes `{ aiEnabled?: boolean }` (`ownerAvailable` is added in phase 3).
- Both use `requireAdmin` and `no-store`.
- **The panel:**
  - An «Assistant» switch with a note when `aiConfigured` is false: "Agent keys aren't set on the server".
  - `ai` rows show «Assistant», the topic, the summary, a «Transcript» `<details>`, and «Summary on its way» while the summary is null.

- [ ] Run the Task 4 check (case 2 fails until this route exists). Implement the route and the panel. The check passes.
- [ ] The Playwright check: log in to the admin on the production build, turn the switch on and off, and see an `ai` row with its summary. Commit.

### Task 6: Option 1 in the call sheet

**Files:**
- Modify:
  - `src/components/call/call-sheet.tsx` and `call-sheet.css`
  - `next.config.ts`: add `connect-src https://api.elevenlabs.io wss://livekit.rtc.elevenlabs.io https://livekit.rtc.elevenlabs.io`.
  - `src/components/legal/legal-document-view.tsx`: the assistant sentence from §5.11.
- Create: `public/elevenlabs/rawAudioProcessor.js` and `public/elevenlabs/audioConcatProcessor.js`, copied from `node_modules/@elevenlabs/client/worklets/`.
- Test:
  - `scripts/test-call-assets.ts` checks that the copied worklets are byte-identical to the installed package's.
  - A Playwright check (scratchpad) on the production build.

**Behaviour:**
- **On open:** `GET /api/call/options` sets option 1's small line: «اسأله عن شغلنا، ويوصّل كلامك لمحمد» when `ai`, otherwise «واقف دلوقتي».
- **Option 1:**
  1. Stage `ai_wait`, line «بنوصّلك بالمساعد…».
  2. `POST /api/call/ai`. Not available plays `ai_down` and returns to the menu.
  3. Ask for the mic with `getUserMedia`, then stop those tracks. A refusal goes to `mic_denied`.
  4. `import("@elevenlabs/client")`, then `Conversation.startSession({ conversationToken, connectionType: "webrtc", workletPaths: { rawAudioProcessor: "/elevenlabs/rawAudioProcessor.js", audioConcatProcessor: "/elevenlabs/audioConcatProcessor.js" }, clientTools, callbacks })`.
- **Stage `ai`:**
  - The line shows the agent's latest message.
  - A small status shows «بيتكلم» or «سامعك».
  - Buttons: «كتم» / «اتكلم» and «اقفل».
- **`show_contact_form`:**
  - Shows the card (name, phone, email, plus «ابعت» and «مش دلوقتي»).
  - Resolves `{"status":"filled","name"}` after a 201 from `/api/call/contact`.
  - A tap on «مش دلوقتي», or 110 s with no answer, resolves `{"status":"skipped"}`.
- **`transfer_to_mohamed`:** posts `/api/call/transfer` and returns its JSON as a string.
- **How the call ends:**
  - Never connected, or an error: `ai_down`, then the menu.
  - Agent or user after connecting: stage `ai_done`, line «شكراً إنك كلّمتنا. محمد هيوصله كلامك.» when a contact was given, otherwise «شكراً إنك كلّمتنا.» Buttons: «سيب رسالة صوتية» and «قفل».
  - Either way, the end beacon is sent once.
- **Closing the sheet:** `endSession()`, then the beacon.

- [ ] Write `test-call-assets.ts`; it fails until the files are copied. Copy them; it passes.
- [ ] The Playwright check on `next build && next start` with AI on and the fake ElevenLabs:
  - The sub-line reads «اسأله…».
  - Option 1 with the fake reporting `available: false` returns to the menu with «المساعد واقف».
  - With a fake token, the session fails to connect, and the visitor still gets «المساعد واقف» and the menu.
  - The console shows no CSP violation for the ElevenLabs hosts or worklets.
  - Run `npx tsc --noEmit` and `npm run lint` on the changed files.
- [ ] Commit.

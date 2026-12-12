# Site calls, phase 1: implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A visitor taps «كلّمنا», hears the recorded menu, and leaves a voice message that reaches Mohamed as a lead, a phone notification and an entry in a new admin «Calls» tab.

**Architecture:**
- One lazily loaded client sheet (`CallSheet`), opened by a small mount in both layouts, from the «اسألني» head and from `#call` footer links.
- Three public routes:
  - `/api/call/start` creates the call with the visitor's contact.
  - `/api/call/voicemail` takes the recording.
  - `/api/call/end` is a beacon that turns an abandoned call into a missed-call lead.
- A small call store (Postgres with the JSON fallback, like the chat) holds the calls and the phone push subscriptions. Recordings live as files under `data/`.
- Admin routes list calls, stream recordings and manage push.

**Tech Stack:**
- Next.js 16 route handlers; drizzle with a raw-SQL table bootstrap; zod on the server only.
- `MediaRecorder` and WebAudio in the browser.
- `web-push` 3.6.7 with a service worker under `/admin/`.
- The ElevenLabs TTS HTTP API, only in a local script.
- `tsx` script tests, and Playwright (Python, outside the repo) for UI checks.

**Spec:** `docs/superpowers/specs/2026-12-12-site-calls-design.md` (phase 1 is section 6, item 1).

## Global Constraints

- **Copy:** natural Egyptian Arabic, real features only. No price, delivery date or client name.
- **Visitor privacy:**
  - No visitor data in logs or URLs.
  - The call token travels in the `x-call-token` header. The one exception is the `/api/call/end` beacon, which carries it in the body.
- **Recordings:**
  - At most 120 seconds and 5 MB.
  - Only `audio/webm`, `audio/ogg` and `audio/mp4`, checked by MIME type and by magic bytes.
  - Stored under `data/calls/voicemail/YYYY/MM/<id>.<ext>`, never under `public/`.
  - Served only to the admin, with `Cache-Control: private, no-store`.
- **Rate limits per IP, per 10 minutes:** start 10, voicemail 5, end 20.
- **Overall caps,** so that changing IPs can't flood Mohamed's phone:
  - start: 60 from everyone per 10 minutes;
  - push for missed calls: 10 per hour. Past that, the lead is still made, but no push is sent.
- **What phase 1 shows:**
  - Option 1 always plays «المساعد واقف» and returns to the menu.
  - Option 2 is not shown.
  - The privacy page gets only the voicemail sentence. The ElevenLabs line comes in phase 2, and the live-call line in phase 3.
- **Secrets:**
  - VAPID keys are made by a script that writes them to an env file and never prints them.
  - The ElevenLabs key is read from `.env.local` by the prompt script only, never printed, and never reaches the browser.
- **Credits:**
  - The prompt script spends ElevenLabs credits.
  - It runs for real only after Mohamed has put in his key, chosen the voice, and said yes.
  - It never regenerates a prompt whose text, voice and model are unchanged.
- **Next.js:** read the relevant guide in `node_modules/next/dist/docs/` before writing route handlers or config (AGENTS.md).
- **Repo rules:**
  - Never edit `constellations.js`, `arclight.js`, `scroll-journey*.html` or the v2 prototypes.
  - Never `git add -A`.
  - Never commit `.gitignore`, `AGENTS.md` or `()`.
  - Run GitNexus `impact` before editing an existing symbol (`AskWidget`, `AdminDashboard`, `SiteFooter`, the home markup function, `readBodyText`, `LegalDocumentView`).
  - Run `detect_changes` (staged) before each commit.
  - Commits end with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- **Out of scope:**
  - the assistant, the ElevenLabs agent, CSP hosts, and the `call_settings` table with the «المساعد شغّال» toggle (phase 2);
  - availability, ringing, WebRTC and TURN (phase 3);
  - deploying (needs Mohamed's yes).

## Review Focus

1. **An iPhone visitor sends a message.** Safari records `audio/mp4`. The server accepts it, and the admin player plays it. Pinned in Task 2 (mp4 magic accepted) and Task 4 (an mp4 upload round-trips). A real iPhone check is a go-live item.
2. **The visitor fills the card, then closes the tab without sending.** Exactly one missed-call lead is made, even when the beacon arrives twice. Pinned in Task 4.
3. **The upload fails on a weak connection.** The recording stays in the sheet, with «جرّب تاني». Pinned in Task 8.
4. **The visitor refuses the microphone.** The sheet explains, and offers the chat and WhatsApp. Nothing stays stuck on «بيسجّل». Pinned in Task 8.
5. **Someone guesses a recording URL, or sends a path like `../../.env`.** Without the admin session the route answers 401. No stored path can leave `data/calls/voicemail/`. Pinned in Tasks 2 and 5.

---

### Task 1: Call store

**Files:**
- Create: `src/lib/call/types.ts`, `src/lib/call/store.ts`
- Modify: `src/db/schema.ts` (drizzle tables, for typed queries only. The tables are created by the store, as in `src/lib/chat/store.ts`.)
- Test: `scripts/test-call-store.ts`

**Produces (types.ts):**
- `CallKind = "voicemail" | "ai" | "live"`
- `CallStatus = "started" | "ringing" | "answered" | "missed" | "declined" | "completed" | "failed" | "unavailable"`
- `Call { id, kind, status, name, contact, email, page, leadId: string | null, providerConversationId: string | null, aiTopic: string | null, aiSummary: string | null, aiTranscript: string | null, voicemailPath: string | null, voicemailMime: string | null, voicemailSeconds: number | null, createdAt, answeredAt: string | null, endedAt: string | null, durationSeconds: number | null }`
- `PushSub { endpoint, p256dh, auth, userAgent, createdAt }`

**Produces (store.ts):**
- `createCall(input: { kind: CallKind; page: string; name: string; contact: string; email: string }): Promise<{ call: Call; token: string }>`. The token is 32 hex characters, and only its sha256 is stored, as `token_hash`.
- `findCallByToken(token: string): Promise<Call | null>`. A token not matching `/^[0-9a-f]{32}$/` returns null without a query.
- `findCall(id: string): Promise<Call | null>`
- `listCalls(limit = 100): Promise<Call[]>`, newest first.
- `finishCall(id: string, from: CallStatus[], to: CallStatus, patch?: CallPatch): Promise<Call | null>`
  - One conditional update (`WHERE id = $1 AND status = ANY($2)`) that also sets `ended_at`.
  - Returns null when the status was not in `from`. This is what keeps a twice-sent beacon to one lead.
- `updateCall(id: string, patch: CallPatch): Promise<Call | null>`
  - `CallPatch` = the optional fields `status`, `leadId`, `voicemailPath`, `voicemailMime`, `voicemailSeconds`, `aiTopic`, `aiSummary`, `aiTranscript`, `providerConversationId`, `answeredAt`, `durationSeconds`.
- `savePushSub(sub: Omit<PushSub, "createdAt">): Promise<void>` upserts by `endpoint`.
- `listPushSubs(): Promise<PushSub[]>`
- `deletePushSub(endpoint: string): Promise<void>`

**Tables:**
- **`calls`:** the full table from spec 5.8, created now so phases 2 and 3 need no migration.
  - `id uuid pk`
  - `token_hash char(64) unique`
  - `kind varchar(10)`, `status varchar(12)`
  - `name`, `contact`, `email`, `page`
  - `lead_id uuid null`
  - `provider_conversation_id text null`, with a unique index where it is not null
  - `ai_topic`, `ai_summary`, `ai_transcript`
  - `voicemail_path`, `voicemail_mime`, `voicemail_seconds int`
  - `created_at`, `answered_at`, `ended_at`, `duration_seconds int`
  - Index on `created_at desc`.
- **`push_subscriptions`:** `endpoint text pk`, `p256dh`, `auth`, `user_agent`, `created_at`.
- **Length caps:** the same as the chat (name 80, contact 32, email 160, page 200), plus the transcript at 8000.
- **JSON fallback:** `data/call-store.json`, with the same write queue as the chat store.

- [ ] Write the test with node:assert:
  - create a call;
  - find it by its token, and get null for a wrong token and for `"../x"`;
  - the first `finishCall(id, ["started"], "missed")` returns the call, and a second returns null;
  - `listCalls` is newest first;
  - save a push sub twice under one endpoint, and `listPushSubs` has 1;
  - delete it, and the list has 0.
- [ ] Run `npx tsx scripts/test-call-store.ts` with `DATABASE_URL` unset. It fails, then passes once the store exists.
- [ ] Run it against a throwaway Postgres: `docker run --rm -d -p 55432:5432 -e POSTGRES_PASSWORD=t postgres:16`, with `DATABASE_URL=postgresql://postgres:t@localhost:55432/postgres`. If Docker can't run, the report says "Postgres path not verified".
- [ ] Commit.

### Task 2: Recording files

**Files:**
- Create: `src/lib/call/voicemail-files.ts`
- Test: `scripts/test-voicemail-files.ts`

**Produces:**
- `VOICEMAIL_MAX_BYTES = 5 * 1024 * 1024`
- `audioKind(mime: string, head: Uint8Array): "webm" | "ogg" | "mp4" | null`
  - It strips `;codecs=…` from the MIME type.
  - It requires the magic bytes to match the type:
    - webm: `1A 45 DF A3` at byte 0;
    - ogg: `OggS` at byte 0;
    - mp4: `ftyp` at byte 4.
- `saveVoicemail(callId: string, bytes: Uint8Array, kind: "webm" | "ogg" | "mp4", now?: Date): Promise<string>`
  - Writes `data/calls/voicemail/YYYY/MM/<callId>.<kind>`, creating folders.
  - Returns the path relative to `data/`.
- `openVoicemail(relPath: string): Promise<{ stream: ReadableStream; size: number } | null>`
- `deleteVoicemail(relPath: string): Promise<void>`
- Both `openVoicemail` and `deleteVoicemail` accept only `^calls/voicemail/\d{4}/\d{2}/[0-9a-f-]{36}\.(webm|ogg|mp4)$`. Anything else returns null or does nothing.

- [ ] Write the test. Cases:
  - `audioKind("audio/webm;codecs=opus", webmHead)` is `"webm"`.
  - `("audio/mp4", bytes with "ftyp" at 4)` is `"mp4"`.
  - `("audio/webm", oggHead)` is null.
  - `("audio/mpeg", …)` is null.
  - `("audio/webm", 3 bytes)` is null.
  - A saved file opens with the right size.
  - `openVoicemail("../../.env")` is null.
  - `openVoicemail("calls/voicemail/2026/12/x.webm")` is null.
  - `deleteVoicemail` on a saved path removes the file.
  - The test writes under a temp `process.cwd()` and cleans up.
- [ ] Run `npx tsx scripts/test-voicemail-files.ts`: fail, implement, pass. Commit.

### Task 3: Phone push

**Files:**
- Modify: `package.json` (add `web-push@3.6.7` and dev `@types/web-push@3.6.4`)
- Create: `src/lib/call/push.ts`, `scripts/vapid-keys.mjs`
- Test: `scripts/test-call-push.ts`

**Consumes:** `listPushSubs` and `deletePushSub` from Task 1.

**Produces:**
- `PushPayload { title: string; body: string; url: string; tag: string }`
- `pushPublicKey(): string | null`. It reads `VAPID_PUBLIC_KEY`.
- `sendPush(payload: PushPayload, send?: SendFn): Promise<{ sent: number; removed: number }>`
  - `SendFn` defaults to `webpush.sendNotification`.
  - It uses VAPID from `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` and `VAPID_SUBJECT`, with options `{ TTL: 3600, urgency: "high" }`.
  - A 404 or 410 deletes that subscription.
  - Any other error is logged with the endpoint's host only.
  - With no keys it returns `{ sent: 0, removed: 0 }`. It never throws.
- `node scripts/vapid-keys.mjs <envFile>`:
  - appends `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` and `VAPID_SUBJECT="mailto:hello@7lol.online"` when they're missing;
  - prints only `VAPID keys added to <file>` or `already set`.

- [ ] Install with `npm install web-push@3.6.7` and `npm install -D @types/web-push@3.6.4`. Then `npm audit --omit=dev` reports 0.
- [ ] Write the test, with a fake `send` and 3 subscriptions saved through Task 1 (JSON path):
  - The fake answers 201, throws a `WebPushError` with status 410, and answers 201. The result is `{ sent: 2, removed: 1 }`, and `listPushSubs` has 2.
  - With the VAPID env unset, the result is `{ sent: 0, removed: 0 }`, and the fake was never called.
  - `webpush.generateRequestDetails` with test keys made in the test gives `Content-Encoding: aes128gcm`.
- [ ] Run, fail, implement, pass. Commit.

### Task 4: Public call routes

**Files:**
- Modify: `src/lib/request-body.ts`: add `readBodyBytes(request, maxBytes): Promise<BodyResult<Uint8Array>>`, and make `readBodyText` use it. Run impact on `readBodyText` first.
- Create: `src/lib/call/outcome.ts`
- Create: `src/app/api/call/start/route.ts`, `src/app/api/call/voicemail/route.ts`, `src/app/api/call/end/route.ts`
- Test: `scripts/call-check.mjs` (HTTP checks against a running production build, with a fake n8n on 127.0.0.1:59792)
- Modify test: `scripts/test-rate-limit.ts` (the overall cap)

**Consumes:** Tasks 1 to 3, plus `normalizePhone`, `normalizeEmail`, `createLead`, `notifyN8n`, `rateLimiter` and `clientIp`.

**Produces (outcome.ts):** `recordOutcome(call: Call, outcome: "voicemail" | "missed"): Promise<void>`. It never throws. It:
1. creates the lead once, skipping this if `call.leadId` is set:
   - `track: "call"`
   - `sector`: the page, cut to 80 characters
   - `features: []`
   - `timeline: "-"`
   - `name`
   - `contact`
   - `locale: "ar"`
   - `notes`:
     - voicemail: «رسالة صوتية (N ثانية). اسمعها من تاب Calls في الأدمن.»
     - missed: «مكالمة فايتة: ساب اسمه ورقمه ومابعتش رسالة.»
     - and «الإيميل: …» when there is one.
2. saves `leadId` on the call.
3. sends a push. Missed-call pushes pass through their own `rateLimiter({ windowMs: 60 * 60 * 1000, perIp: 10 })`, keyed `"missed"`:
   - voicemail: title «رسالة صوتية جديدة», body «<name> · N ثانية»;
   - missed: title «مكالمة فايتة», body «<name> · <contact>»;
   - `url: "/admin?tab=calls&call=<id>"`, `tag: "call-<id>"`.
4. sends n8n `{ event: "call.created", call: { id, kind, status, seconds }, visitor: { name, phone, email | null }, page, leadId, adminUrl }` to `N8N_CALL_WEBHOOK_URL`, or to `N8N_LEAD_WEBHOOK_URL` when that one is unset.

**`POST /api/call/start`:**
- Body `{ kind: "voicemail", name, phone, email?, page?, website? }` as JSON, 16 KB max.
- The same zod shape and phone/email checks as `/api/chat/handoff`.
- A filled honeypot returns 201 `{ ok: true }` and stores nothing.
- Limit: 10 per IP and 60 overall per 10 minutes.
- Returns 201 `{ token }`.
- Any `kind` but `"voicemail"` gets 400 in phase 1.

**`POST /api/call/voicemail`:** multipart with `audio` (a file) and `seconds`, plus the `x-call-token` header. In this order:
1. The token must find a `voicemail` call that is `started`, else 404.
2. A declared `content-length` over `VOICEMAIL_MAX_BYTES + 64 KB` gets 413, without counting toward the limit.
3. Limit: 5 per IP per 10 minutes, else 429.
4. `readBodyBytes` with the same cap, then `new Response(bytes, { headers: { "content-type": … } }).formData()`.
5. `audioKind` on the file's type and first 12 bytes. Null gets 400.
6. `saveVoicemail`.
7. `finishCall(id, ["started"], "completed", { voicemailPath, voicemailMime, voicemailSeconds })`, with `seconds` clamped to 1–130.
   - If that returns null, delete the file and return 409.
8. `recordOutcome(call, "voicemail")`, then 201 `{ ok: true }`.

**`POST /api/call/end`:**
- Body `{ token }`, read as text and parsed as JSON, because `sendBeacon` sends text/plain. 2 KB max.
- Limit: 20 per IP per 10 minutes.
- `finishCall(id, ["started"], "missed")`. When it returns the call, `recordOutcome(call, "missed")`.
- Always 204.

- [ ] Write `scripts/call-check.mjs` in the style of `scripts/chat-check.mjs`.
  - **Setup:** a fake n8n records events. The site runs from `next build && next start -p 3014` with:
    - `N8N_CALL_WEBHOOK_URL=http://127.0.0.1:59792/events`
    - `N8N_WEBHOOK_SECRET=test-secret`
    - test values for `ADMIN_PASSWORD`, `SESSION_SECRET` and `ADMIN_API_KEY`, made in the shell with `openssl rand -hex 32` and never echoed. The check reads `ADMIN_API_KEY` from its environment.
  - **Cases:**
    1. Start, then upload a small webm (the EBML magic plus padding). The response is 201. The fake receives `call.created` with `kind: "voicemail"`. `GET /api/admin/leads` (`x-api-key`) has a `call` lead whose notes contain «رسالة صوتية».
    2. The same with an `audio/mp4` body (`ftyp` at byte 4).
    3. A second upload to a finished call gets 404.
    4. Bad magic gets 400. A declared 6 MB body gets 413. A missing token gets 404.
    5. Start, then `end` twice. There is one `call` lead with «مكالمة فايتة», and one `call.created` event.
    6. The sixth upload in 10 minutes that reaches the limit step gets 429. Uploads stopped at steps 1 and 2 don't count, so the check counts from case 1.
    7. The site's `data/calls/voicemail/` holds exactly the files from cases 1 and 2.
    8. The overall start cap: the check sends starts with different `x-forwarded-for`. That header doesn't count locally, so the cap is tested directly in `scripts/test-rate-limit.ts` with a limiter built as `{ perIp: 10, overall: 60 }`: the 61st call, from 61 different IPs, is limited.
- [ ] Run it: it fails, then passes after the routes exist. After the build, the three routes are listed as ƒ. Commit.

### Task 5: Admin routes and the service worker

**Files:**
- Create: `src/app/api/admin/calls/route.ts`, `src/app/api/admin/calls/[id]/audio/route.ts`
- Create: `src/app/api/admin/push/route.ts`, `src/app/api/admin/push/test/route.ts`
- Create: `public/admin/sw.js`
- Test: extend `scripts/call-check.mjs`

**Consumes:** Tasks 1 to 3, and `requireAdmin`.

**Produces:**
- `GET /api/admin/calls` returns `{ calls: Call[] }` (`listCalls(100)`).
- `GET /api/admin/calls/[id]/audio`:
  - streams the recording with its MIME type, `Content-Length`, `Cache-Control: private, no-store` and `X-Content-Type-Options: nosniff`;
  - 404 when there's no file.
- `DELETE /api/admin/calls/[id]/audio` deletes the file, clears the three `voicemail*` fields, and returns 204.
- `GET /api/admin/push` returns `{ publicKey: string | null, devices: number }`.
- `POST /api/admin/push`:
  - body `{ endpoint, keys: { p256dh, auth } }`;
  - the endpoint is an https URL of up to 1000 characters, and the keys are base64url of up to 200 characters;
  - saves with the request's `user-agent` cut to 200, and returns 201.
- `DELETE /api/admin/push` with `{ endpoint }` returns 204.
- `POST /api/admin/push/test` sends «تجربة إشعار» / «الإشعارات شغالة على الجهاز ده» and returns the `sendPush` result.
- Every route calls `requireAdmin(request)` first, and sets `X-Robots-Tag` through the existing `/api/admin/:path*` header.
- `sw.js`:
  - `push`: `showNotification(title, { body, tag, data: { url }, renotify: true, requireInteraction: false })`.
  - `notificationclick`: focus an open `/admin` window and navigate it, or open `data.url`, using `clients.matchAll({ type: "window", includeUncontrolled: true })`.
  - Nothing else: no fetch handler, no caching.

- [ ] Extend the check:
  - Every admin route without a key returns 401.
  - The audio of case 1 returns 200 with the same bytes and `Cache-Control: private, no-store`.
  - Saving a push subscription twice leaves `devices` at 1.
  - A `DELETE` on the audio returns 204, and a following `GET` returns 404.
  - `GET /admin/sw.js` returns 200 as JavaScript.
- [ ] Run and pass. Commit.

### Task 6: The admin «Calls» tab

**Files:**
- Create: `src/components/admin/calls-panel.tsx`
- Modify: `src/components/admin/admin-dashboard.tsx`: a `"calls"` tab, its fetch, and reading `?tab=` and `?call=` once on mount. Run impact on `AdminDashboard` first.

**Consumes:** Task 5's routes.

- [ ] **The tab:**
  - Label `Calls`, with the phone icon from lucide. The admin is in English, so the label follows it.
  - The count is the calls from the last 7 days.
- [ ] **Top of the panel:**
  - «Enable notifications on this device»:
    1. `Notification.requestPermission()`;
    2. `navigator.serviceWorker.register("/admin/sw.js", { scope: "/admin/" })`;
    3. `pushManager.subscribe({ userVisibleOnly: true, applicationServerKey })` with the key from `GET /api/admin/push`;
    4. `POST /api/admin/push`.
  - «Send a test».
  - «Notifications on N devices».
  - With no public key: «Push keys aren't set on the server».
  - When the browser has no `PushManager` (iPhone Safari outside a home-screen app): «On iPhone, add this page to the Home Screen first (Share → Add to Home Screen), then open it from there.» The existing `src/app/manifest.ts` already has `display: "standalone"`.
- [ ] **Each row:**
  - kind and status;
  - name;
  - the contact, linked to `https://wa.me/<digits>`;
  - local date and time;
  - seconds, in `tabular-nums`;
  - `<audio controls preload="none" src="/api/admin/calls/<id>/audio">` when there's a recording;
  - «Delete recording», behind `confirm()`;
  - «Open lead», which switches to the leads tab.
- [ ] `?call=<id>` scrolls that row into view and outlines it.
- [ ] **UI check** (Playwright Chromium, logged in with the test password):
  - the case-1 call shows with a player;
  - `?tab=calls&call=<id>` lands on it;
  - the push button, with notifications granted, raises `devices` to 1.
- [ ] Commit.

### Task 7: Menu prompts and the audio script

**Files:**
- Create: `src/lib/call/prompts.ts`, `scripts/generate-call-prompts.ts`
- Create later: `public/audio/call/*.mp3` and `public/audio/call/manifest.json` (only on the real run)

**Produces:**
- `PromptId = "welcome" | "opt_ai" | "opt_owner" | "opt_voicemail" | "ai_down" | "owner_busy" | "after_beep" | "sent" | "error" | "bye"`
- `CALL_PROMPTS: Record<PromptId, string>`. The copy, as written here (Mohamed may change any line before the real run):

  | id | text |
  |---|---|
  | welcome | أهلاً بيك في حلول أونلاين. اختار اللي يناسبك. |
  | opt_ai | لو عايز تتكلم مع المساعد الذكي، اضغط واحد. |
  | opt_owner | لو عايز تكلّم محمد بنفسه، اضغط اتنين. |
  | opt_voicemail | ولو حابب تسيب رسالة صوتية، اضغط تلاتة. |
  | ai_down | المساعد الذكي واقف دلوقتي، وهيرجع قريب. تقدر تسيب رسالة صوتية ومحمد هيرجعلك. |
  | owner_busy | محمد مش فاضي دلوقتي. سيب رسالتك بعد الصفارة، وهيرجعلك في أقرب وقت. |
  | after_beep | اتكلم بعد الصفارة. معاك دقيقتين. |
  | sent | رسالتك وصلت لمحمد. شكراً إنك كلمتنا. |
  | error | حصلت مشكلة عندنا. جرّب تاني، أو كلّمنا على الواتساب. |
  | bye | مع السلامة. |

- `promptUrl(id: PromptId): string`, which is `/audio/call/<id>.mp3`.

**The script:** `npx tsx --env-file-if-exists=.env.local scripts/generate-call-prompts.ts [--dry-run] [--force]`
- It reads `ELEVENLABS_API_KEY`, `ELEVENLABS_VOICE_ID` and `ELEVENLABS_TTS_MODEL` (default `eleven_v4_turbo`), and prints none of them except the model.
- A prompt is skipped when `manifest.json` already has the same `sha256(text)`, `voiceId` and `modelId`, unless `--force`.
- For each remaining prompt: `POST https://api.elevenlabs.io/v1/text-to-speech/{voice_id}?output_format=mp3_44100_128` with `{ text, model_id, language_code: "ar" }`. It writes `<id>.mp3`, then updates the manifest.
- `--dry-run` makes no network call. It prints the prompts it would make and their total characters.
- It stops at the first non-200, printing the status and the error body's `detail.status` only.

- [ ] **Test:**
  - `--dry-run` with no manifest lists all 10 prompts and a total near 450 characters.
  - With a manifest matching every text, it lists 0.
  - Without `ELEVENLABS_API_KEY`, the real run stops before any network call, with «حط ELEVENLABS_API_KEY في .env.local».
- [ ] Commit the two source files. The real run, and committing the mp3s, wait for Mohamed (see «Before go-live»).

### Task 8: The call sheet

**Files:**
- Create: `src/components/call/call-mount.tsx`, `src/components/call/call-sheet.tsx`, `src/components/call/call-sheet.css`
- Modify: `src/app/(site)/layout.tsx` and `src/components/layout/locale-root-layout.tsx`: mount `<CallMount whatsapp={whatsappHref()} />` next to `AskWidget`.
- Modify: `src/components/ask/ask-widget.tsx`: a «كلّمنا» button in `.ask-head`, before `.ask-x`. It closes the chat panel and fires `window.dispatchEvent(new CustomEvent("call:open"))`. Run impact on `AskWidget` first.
- Modify: `src/components/ui/footer.tsx` and `src/components/home/home-markup.ts`: `<a href="#call">كلّمنا</a>` after «ابدأ» in both footer navs. Run impact first.

**Consumes:** Task 4's routes, and Task 7's `CALL_PROMPTS` and `promptUrl`.

**`CallMount`:**
- Hidden on `/admin`.
- It listens for `call:open`, and for clicks on `a[href="#call"]` with a capture listener on `document` that calls `preventDefault`.
- It loads `CallSheet` with `React.lazy` on first open only.

**`CallSheet` states:** `menu`, `down`, `card`, `mic`, `recording`, `review`, `sending`, `sent`, `send_failed`, `mic_denied`, `error`.
- **`menu`:**
  - Plays `welcome`, `opt_ai` and `opt_voicemail` in turn, and shows their text as it plays.
  - Buttons [1] and [3], and the keys `1` and `3` while in `menu`. Phase 1 has no [2].
- **[1]:** plays `ai_down`, then goes back to `menu` without repeating the welcome.
- **[3]:**
  - `card`: the same fields and checks as the chat's contact card.
  - On submit: `POST /api/call/start`, then `mic`.
  - `getUserMedia({ audio: true })`:
    - on success: `after_beep`, then a WebAudio beep (1000 Hz, 250 ms, gain 0.2), then `recording`;
    - on `NotAllowedError` or no device: `mic_denied`.
- **`recording`:**
  - `MediaRecorder` with the first supported of `audio/webm;codecs=opus`, `audio/ogg;codecs=opus` and `audio/mp4`, at `audioBitsPerSecond: 32000`.
  - A 0:00 to 2:00 counter in `tabular-nums`.
  - It stops by itself at 120 seconds.
- **`review`:** a player for the `blob:` URL, «ابعت» and «سجّل تاني».
- **`sending`:** upload with `x-call-token`.
  - Success: `sent`, which plays `sent`, then `bye`.
  - Failure: `send_failed`, which keeps the blob and shows «ماوصلتش، جرّب تاني».
- **`mic_denied`:** «المايك مقفول. تقدر تكتبلنا في الشات أو تكلّمنا على الواتساب.» The chat button fires the widget's open, and the WhatsApp link shows when `whatsapp` is set.
- **Missing audio:** when an mp3 fails to load, the sheet waits `max(1500, 70 ms × characters)` and goes on. Before the real prompt run, every prompt is missing, and the sheet must still work.
- **Ending:**
  - Closing (✕, «قفل», Esc) or `pagehide` after `start` sends `navigator.sendBeacon("/api/call/end", JSON.stringify({ token }))`, except while `sending` or after `sent`.
  - Closing stops the recorder, the tracks and any audio.
- **Dialog:** `role="dialog"`, `aria-modal="true"`, `aria-label="كلّمنا"`, focus moves in and returns to the opener, and `data-lenis-prevent`.
- **Prompt text:** in an `aria-live="polite"` line.
- **Styling:** the site's colors and fonts from `ask-widget.css`. It works at 360 px wide.

- [ ] **UI check** (Playwright Chromium with `--use-fake-ui-for-media-stream --use-fake-device-for-media-stream`, against the Task 4 build). Cases:
  1. From the footer link on `/` and on `/about`: the sheet opens and the menu text shows.
  2. [1] shows the «واقف» text and returns to the menu.
  3. [3], card, record 3 seconds, ابعت: the sheet reaches `sent`, and the admin shows the call.
  4. Fill the card, then close: the admin shows one missed-call lead.
  5. Block `/api/call/voicemail` once: «جرّب تاني» shows, and the retry succeeds.
  6. Mic refused (an init script makes `getUserMedia` reject with `NotAllowedError`): the `mic_denied` text and the chat button show.
  7. Keyboard: `1` and `3` work in the menu, and Esc closes and sends the beacon.
  8. 360×740: nothing overflows. Screenshot.
- [ ] Commit.

### Task 9: Headers, privacy and env names

**Files:**
- Modify: `next.config.ts`
- Modify: `src/components/legal/legal-document-view.tsx` (Arabic and English privacy section 1). Run impact first.
- Modify: `.env.example`

- [ ] **`Permissions-Policy`:** `microphone=()` becomes `microphone=(self)`. The rest stays.
- [ ] **CSP:**
  - `media-src 'self' https: blob:`
  - add `worker-src 'self'`
  - No ElevenLabs host until phase 2.
- [ ] **Privacy section 1** adds one sentence in each language: voicemails left through «كلّمنا» are stored on the site's server, and only Mohamed Gamal listens to them.
- [ ] **`.env.example`** gets each of these with a one-line comment:
  - `N8N_CALL_WEBHOOK_URL=""`
  - `VAPID_PUBLIC_KEY=""`
  - `VAPID_PRIVATE_KEY=""`
  - `VAPID_SUBJECT=""`
  - `ELEVENLABS_API_KEY=""`
  - `ELEVENLABS_VOICE_ID=""`
  - `ELEVENLABS_TTS_MODEL="eleven_v4_turbo"`
- [ ] **Header checks in `call-check.mjs`:**
  - `Permissions-Policy` contains `microphone=(self)` and `camera=()`;
  - the CSP contains `blob:` in `media-src` and `worker-src 'self'`.
- [ ] **Final run:**
  - `npm run lint`;
  - `next build`;
  - every `scripts/test-*.ts` still passes;
  - `call-check.mjs` passes;
  - the Task 8 UI check passes once more.
- [ ] Commit.

## Before go-live (Mohamed's steps, then ours)

1. **Mohamed:**
   - puts `ELEVENLABS_API_KEY` in `.env.local` himself;
   - picks the voice and gives its ID for `ELEVENLABS_VOICE_ID`;
   - says yes to spending the credits for about 450 characters, once.
2. **We:** run `--dry-run`, then the real run, listen to all 10 files, and commit them.
3. **On the server, with Mohamed's yes:**
   - `node scripts/vapid-keys.mjs .env`;
   - pull and rebuild;
   - Mohamed opens `/admin` on his phone, enables notifications, and taps «Send a test».
4. **Real devices:** one voicemail from an iPhone and one from Android. Both play in the admin. If Mohamed's phone is an iPhone, push is also checked from the home-screen app.

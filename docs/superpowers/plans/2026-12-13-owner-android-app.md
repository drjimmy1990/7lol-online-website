# Owner Android app: «كلّم محمد» rings like a phone — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** When a visitor picks option 2, Mohamed's Android phone (Xiaomi, Android 13) rings with a full-screen call, even locked and with the app closed. He answers or declines there, and the call's audio runs in the app.

**Architecture:**
- The server already rings first and connects after: the hub, the SSE stream and the WebRTC signaling stay as they are.
- What the server adds:
  - A paired-phone table, a pairing code, and a device token. The token opens only the calls routes and the two switches.
  - A Firebase Cloud Messaging (FCM) sender for `ring` and `cancel`.
  - A hook in the hub for when a ring ends.
  - `ownerAvailable()` counts a paired phone as a device that can ring.
- The app is native Kotlin:
  - FCM wakes it, and a `phoneCall` foreground service registers the call with Core-Telecom.
  - A CallStyle full-screen notification rings the phone.
  - On «Answer» the app opens the same admin SSE stream the admin page uses and makes the WebRTC offer, like `live-call.tsx`.

**Tech Stack:**
- **Server:** Next.js 16 route handlers (Node), zod, `node:crypto` (RS256 JWT for FCM, no new npm package), and the existing JSON or Postgres store pattern.
- **App:** Kotlin and the Android Gradle Plugin, starting from what's cached on Mohamed's PC (Gradle 8.11.1, AGP 8.7.3, Kotlin 2.0.21) and raised only when a library needs it (Task 6). Also Jetpack Compose, `androidx.core:core-telecom` 1.0.1, Firebase Messaging, `io.getstream:stream-webrtc-android`, OkHttp 4.12.0 with `okhttp-sse`, and kotlinx-serialization.

**Spec:** `docs/superpowers/specs/2026-12-13-owner-android-app-design.md`, in Egyptian Arabic. Read it with this plan. It builds on `docs/superpowers/specs/2026-12-12-site-calls-design.md` §5.5–5.6 and `docs/superpowers/plans/2026-12-12-site-calls-phase-3.md`.

## Global Constraints

- **Repo and secrets:**
  - The repo is public. These never go in a file: server IPs or TURN hostnames, client names, Mohamed's phone number, and any secret.
  - These are gitignored and never printed: `android/app/google-services.json`, `*.jks`, `*.keystore`, `android/keystore.properties`, `android/local.properties`, and the `FCM_*` values.
- **FCM:**
  - Free Spark plan only. No Blaze, no Cloud Functions, no paid service.
  - FCM data carries only `t`, `call`, and for a ring also `until`. Never a name, number, email or assistant context (spec §5.4, §5.11).
- **Device token:**
  - 32 random bytes as 64 hex characters, sent in the `X-Device-Token` header.
  - The server stores only its sha256. The phone keeps it encrypted with an Android Keystore key.
  - It opens only the routes in the API contract below. `requireAdmin` is not changed, and `ADMIN_API_KEY` never goes on the phone.
- **Pairing code:** 8 characters, shown as `XXXX-XXXX`, valid 10 minutes, single use. 5 tries per IP per 10 minutes, 20 overall.
- **When option 2 shows** (spec §5.3):
  - Not when the switch is off, and not when a live call is in progress.
  - Yes when an admin page is open.
  - Otherwise there must be room in the push budget for a ring (`phone.peek("ring")`), and then either FCM is configured with at least one phone paired, or at least one Web Push subscription exists (as today).
- **The ring:**
  - One ring takes one `pushBudget` slot, which allows 20 notifications per hour across all kinds.
  - When a phone is ready (FCM configured and at least one paired), the ring goes over FCM and the Web Push «مكالمة جاية» is skipped. Otherwise Web Push rings, as today.
  - Outcome notifications (voicemail, summary, missed) stay Web Push only, unchanged.
- **Cancel:** goes to every paired phone exactly once when a ring ends (answered, declined, timeout, caller-left), with TTL 60 s. It isn't counted in the budget.
- **Timers stay the same:** `CALL_RING_SECONDS` (default 35), the 30-minute cap, the 15-second graces, and the SSE heartbeat every 20 s. The phone stops ringing 5 s after `until` at the latest.
- **App build:**
  - `minSdk 26`, `compileSdk 35`, `targetSdk 35`, JDK 17.
  - The package `online.hlol.calls` is the same for debug and release.
  - The UI copy is English, like the admin.
- **App base URL:**
  - Release talks to `https://7lol.online` with cleartext off.
  - Debug talks to `http://localhost:3000` through `adb reverse tcp:3000 tcp:3000`. Cleartext is allowed for `localhost` in the debug build only.
- **Ringing respects the phone's mode:**
  - Normal: ringtone.
  - Vibrate: vibration only.
  - Silent, or any Do Not Disturb filter other than "all": no sound and no vibration. The notification still shows.
  - The app never bypasses DND.
- **When Mohamed is already in a call:** the phone doesn't ring and sends nothing, so another device can still answer. The check is AudioManager mode `IN_CALL`, `IN_COMMUNICATION` or `CALL_SCREENING`, which needs no permission. This replaces the `READ_PHONE_STATE` idea in spec §9.
- **The app's SSE stream** is open only while a ring or call is in progress, and closed after. An open stream counts as `adminOnline()`.
- **Never without Mohamed's fresh yes:** push, merge, deploy, installing an SDK platform, or the first Gradle build (it downloads libraries).

## API contract (used by server and app tasks)

**Header:** `X-Device-Token: <64 hex>`. Its name in code is `DEVICE_HEADER = "x-device-token"`.

| Route | Auth | Request | Response |
|---|---|---|---|
| `POST /api/app/pair` | none; 5/IP and 20 overall per 10 min | `{ code: string ≤12, name: string 1..60, fcmToken: string 20..512 }` | `201 { deviceId: uuid, token: 64hex }`. Errors: `401 {error:"code"}`, `409 {error:"too_many"}` (5 phones), `429 {error:"rate_limited"}`, `400 {error:"invalid"}` |
| `POST /api/app/device` | device | `{ name?: string 1..60, fcmToken?: string 20..512 }` | `200 { ok: true, deviceId }`. Marks it seen |
| `DELETE /api/app/device` | device | — | `200 { ok: true }`. The token stops working |
| `GET /api/admin/calls/devices` | `requireAdmin` | — | `{ devices: [{ id, name, createdAt, lastSeenAt }], fcm: boolean }`. Never a token or an `fcmToken` |
| `POST /api/admin/calls/devices` | `requireAdmin` | — | `{ code: "XXXX-XXXX", expiresAt: epochMs }`. Replaces any earlier code |
| `DELETE /api/admin/calls/devices?id=<uuid>` | `requireAdmin` | — | `{ ok: true }`, or `404 {error:"gone"}` |
| `GET /api/admin/calls/live?tab=<deviceId>` | admin or device | — | SSE, same events as today. `hello` gains `ringing: callId \| null` |
| `POST /api/admin/calls/live` | admin or device | unchanged: `answer`, `decline`, `offer`, `ice`, `hangup` | unchanged |
| `GET` and `POST /api/admin/calls/settings` | admin or device | unchanged | unchanged |

**FCM data** (every value is a string):
- `{ t: "ring", call: <callId uuid>, until: <epoch ms> }`: `android.priority "HIGH"`, `ttl` is the seconds left in the ring (at least 1).
- `{ t: "cancel", call: <callId uuid> }`: `android.priority "HIGH"`, `ttl "60s"`.

**FCM environment:**
- `FCM_PROJECT_ID`, `FCM_CLIENT_EMAIL`, and `FCM_PRIVATE_KEY` (PEM; a literal `\n` is turned into a newline).
- For tests only: `FCM_API_BASE` (default `https://fcm.googleapis.com`) and `FCM_OAUTH_URL` (default `https://oauth2.googleapis.com/token`).

## Review Focus

1. **The FCM payload reaches Google unencrypted.** `ring` and `cancel` must carry only `t`, `call` and `until`. No name, contact, email or context, not even in the request body around `data`.
   - Pinned in Task 2 (the exact data keys).
   - Pinned in Task 4's end-to-end run: the caller's name and number never appear in a body the fake FCM receives.
2. **A stolen or forgotten device token must not open the admin.** It gets 401 on every other admin route: `/api/admin/calls` (the list), `/api/admin/calls/<id>/audio`, `/api/admin/leads`, `/api/admin/posts`, `/api/admin/media`, `/api/admin/push`, and `/api/admin/calls/devices`. Pinned in Task 3's end-to-end run.
3. **Option 2 must not show when nothing will ring.** The truth table:
   - With the budget used up and no admin stream: false.
   - With a phone paired but no `FCM_*`: false, unless Web Push subscriptions exist.
   - With a phone paired and FCM configured: true.
   - With an admin stream open: true.
   - Pinned in Task 4 (`scripts/test-call-available.ts`).
  - **The budget must be one counter for the whole process.** Today `phone` in `outcome.ts` is a plain module constant. Route bundles don't share module state, which is why the hub lives on `globalThis`. So `/api/call/options` could peek at a budget that never saw the voicemail route's sends. Task 4 moves the budget to a `globalThis` singleton, like the hub.
4. **A phone must never keep ringing after the call is gone.** `cancel` goes out exactly once on timeout, decline, caller-left and taken. On the phone, a `hello` whose `ringing` isn't this call stops the ring, even when the phone's clock is wrong.
   - Pinned in Task 4 (hub and end-to-end) and Task 8 (state machine).
5. **The laptop must keep working as today.** Web Push «مكالمة جاية» is skipped only when a phone is ready. Outcome notifications are unchanged, and the admin page ignores the new `hello.ringing` field.
   - Pinned in Task 4 (`notifyRing` unit tests) and by the existing `scripts/call-check.mjs` cases still passing.

---

## Phase 1: the server

Before each server task:
- Start from the latest `main`. Another session changes `src/lib/call/*` and `calls-panel.tsx`.
- Run `node .gitnexus/run.cjs impact <symbol> --direction upstream --repo 7lol-online-website` from the main checkout, on the symbols the task names, and report the callers.

GitNexus findings as of 2026-12-13:
- `requireAdmin`: CRITICAL, 21 direct callers. That's why it isn't touched.
- `sendPush`: CRITICAL, 3 direct callers. Not touched; only its call site in `/api/call/live` changes.
- `createLiveHub`: CRITICAL, 2 direct callers. Changes are additive only.
- `ownerAvailable` (in `src/lib/call/live.ts`): 3 callers: `/api/call/live`, `/api/call/options` and `/api/call/transfer`. All three get the budget rule on purpose: the assistant's hand-over then says busy and offers a voice message.
- `pushBudget`: LOW.

Tests follow the repo's pattern: run `npx tsx scripts/test-*.ts` with `node:assert/strict`, on the JSON store in a temp folder, with no network.

### Task 1: Paired phones and pairing codes

**Files:**
- Create: `src/lib/call/devices.ts`, `src/lib/call/pairing.ts`
- Modify: `src/db/schema.ts` (the `appDevices` table, beside `pushSubscriptions`)
- Test: `scripts/test-call-devices.ts`

**Interfaces:**
- Produces in `devices.ts`:
  ```ts
  export interface AppDevice { id: string; name: string; fcmToken: string; createdAt: string; lastSeenAt: string }
  export const MAX_DEVICES = 5;
  export async function createDevice(input: { name: string; fcmToken: string }): Promise<{ device: AppDevice; token: string } | "too_many">
  export async function findDeviceByToken(token: string): Promise<AppDevice | null>
  export async function listDevices(): Promise<AppDevice[]>
  export async function updateDevice(id: string, patch: { name?: string; fcmToken?: string; seen?: boolean }): Promise<AppDevice | null>
  export async function deleteDevice(id: string): Promise<boolean>
  export async function deleteDeviceByFcmToken(fcmToken: string): Promise<void>
  ```
- Produces in `pairing.ts`:
  ```ts
  export function createPairing(now?: number): { code: string; expiresAt: number }
  export function takePairing(input: string, now?: number): boolean
  ```

- [ ] **Step 1: Write the failing tests** in `scripts/test-call-devices.ts`. Copy the header and temp-dir setup from `scripts/test-call-push.ts`.
  - `createDevice({name:"Xiaomi 13", fcmToken:"f".repeat(40)})`:
    - returns a token matching `/^[0-9a-f]{64}$/`;
    - `findDeviceByToken(token)` returns the same `id`;
    - `findDeviceByToken("x")` and `findDeviceByToken("0".repeat(64))` are `null`.
  - `fs.readFileSync("data/call-devices.json","utf8")` doesn't contain the token, and does contain its sha256 hex.
  - A second `createDevice` with the same `fcmToken` replaces the first: `listDevices().length === 1`, and the first token no longer finds a device.
  - Five devices with different `fcmToken`s, then a sixth: returns `"too_many"`.
  - `updateDevice(id, {seen:true})`: `lastSeenAt` gets later. `updateDevice(id, {fcmToken:"g".repeat(40)})`: the new token is stored. Unknown id: `null`.
  - `deleteDeviceByFcmToken(fcm)` removes that device. `deleteDevice(unknownUuid) === false`.
  - Pairing:
    - `createPairing(0).code` matches `/^[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}$/`, and `expiresAt === 600_000`.
    - `takePairing(code.toLowerCase().replace("-",""), 1000) === true`, and taking it again is `false`.
    - A fresh code at `now = 600_001` is `false`.
    - A new `createPairing` makes the earlier code `false`.
    - After 5 wrong `takePairing` calls, the right code is `false`.
- [ ] **Step 2: Run** `npx tsx scripts/test-call-devices.ts`. Expected: FAIL (module not found).
- [ ] **Step 3: Implement `devices.ts`.**
  - **Postgres:**
    - `CREATE TABLE IF NOT EXISTS app_devices` with these columns: `id uuid PK`, `name text NOT NULL`, `token_hash char(64) NOT NULL UNIQUE`, `fcm_token text NOT NULL`, `created_at timestamptz NOT NULL DEFAULT now()` and `last_seen_at timestamptz NOT NULL DEFAULT now()`.
    - Its own `ensure` promise, in the style of `ensureCallTables` in `store.ts`. Don't edit `store.ts`.
  - **JSON fallback:** `data/call-devices.json`, with the same one-write-at-a-time queue as `withLocal` in `store.ts`.
  - **Limits:** `name` is trimmed and cut to 60 characters, and `fcmToken` to 512.
  - **Token checks:** a token that isn't 64 hex never reaches a lookup.
- [ ] **Step 4: Implement `pairing.ts`.**
  - **Code:** alphabet `ABCDEFGHJKMNPQRSTUVWXYZ23456789`, picked with `crypto.randomInt`, TTL 10 minutes.
  - **Storage:** one code at a time, kept as a sha256 in a `globalThis.__lolPairing` singleton.
  - **Input:** uppercased, and everything outside `[A-Z0-9]` removed.
  - **Comparison:** `timingSafeEqual`.
  - **Wrong tries:** the 5th one burns the code.
- [ ] **Step 5: Run** the test. Expected: PASS. Also `npx tsc --noEmit`: PASS.
- [ ] **Step 6: Commit:** `feat(app): paired phones and one-time pairing codes`

### Task 2: The FCM sender

**Files:**
- Create: `src/lib/call/fcm.ts`
- Test: `scripts/test-call-fcm.ts`

**Interfaces:**
- Consumes: `listDevices` and `deleteDeviceByFcmToken` (Task 1).
- Produces:
  ```ts
  export function fcmConfigured(): boolean
  export interface FcmDeps { fetch?: typeof fetch; now?: () => number }
  export async function phonesReady(): Promise<boolean>   // fcmConfigured() && a phone is paired; false on any error
  export async function ringPhones(callId: string, untilMs: number, deps?: FcmDeps): Promise<{ sent: number; removed: number }>
  export async function cancelPhones(callId: string, deps?: FcmDeps): Promise<{ sent: number; removed: number }>
  ```

- [ ] **Step 1: Write the failing tests** in `scripts/test-call-fcm.ts`.
  - **Setup:** JSON store in a temp dir. Make a key pair with `crypto.generateKeyPairSync("rsa", {modulusLength: 2048})`. Put the PKCS8 PEM in `FCM_PRIVATE_KEY` with its newlines written as a literal `\n`, which is the usual `.env` form.
  - **Fake fetch:** records every request. It answers the OAuth URL with `{access_token:"at-1", expires_in:3600}` and the send URL with `200 {}`.
  - **No `FCM_*`:** `fcmConfigured() === false`, `ringPhones(...)` gives `{sent:0, removed:0}`, and the fake fetch is never called.
  - **With env and 2 paired phones,** `ringPhones(id, now+30_000)`:
    - **OAuth:** one POST to `FCM_OAUTH_URL` with `grant_type=urn:ietf:params:oauth:grant-type:jwt-bearer`. Its `assertion` verifies with the public key (`crypto.verify("RSA-SHA256", ...)`). Its claims: `iss === FCM_CLIENT_EMAIL`, `scope === "https://www.googleapis.com/auth/firebase.messaging"`, `aud === FCM_OAUTH_URL`, `exp - iat === 3600`.
    - **Sends:** two POSTs to `${FCM_API_BASE}/v1/projects/${FCM_PROJECT_ID}/messages:send` with `Authorization: Bearer at-1`.
    - **Message:** `Object.keys(message.data).sort()` deep-equals `["call","t","until"]`, `message.android.priority === "HIGH"`, and `message.android.ttl === "30s"`. The JSON body contains nothing but `message.token`, `message.data` and `message.android`.
  - **`cancelPhones(id)`:** data keys `["call","t"]`, `ttl === "60s"`. The OAuth token is reused: still one OAuth request in total.
  - **A send that answers `404 {error:{details:[{errorCode:"UNREGISTERED"}]}}`:** gives `removed === 1`, and that phone is gone from `listDevices()`.
  - **A fetch that throws:** the promise resolves with `{sent:0}` and never rejects.
  - **`phonesReady()`:** false without env; false with env and no phones; true with both.
- [ ] **Step 2: Run** `npx tsx scripts/test-call-fcm.ts`. Expected: FAIL.
- [ ] **Step 3: Implement `fcm.ts`.**
  - **JWT:** header `{alg:"RS256",typ:"JWT"}`, signed with `crypto.createSign("RSA-SHA256")`.
  - **Access token:** cached in memory until `expires_in − 60 s`. A 401 from a send clears the cache.
  - **Requests:** each times out after 5 s (`AbortSignal.timeout`). Sends run in parallel over the paired phones.
  - **Errors:** never throws. Logs only `[fcm] ... (<status>)`, never a key, an access token or an FCM token.
- [ ] **Step 4: Run** the test and `npx tsc --noEmit`. Expected: PASS.
- [ ] **Step 5: Commit:** `feat(app): FCM ring and cancel for paired phones`

### Task 3: Device auth and the app routes

**Files:**
- Create:
  - `src/lib/call/device-auth.ts`
  - `src/app/api/app/pair/route.ts`
  - `src/app/api/app/device/route.ts`
  - `src/app/api/admin/calls/devices/route.ts`
- Modify (swap `requireAdmin` for `requireCallsAccess`, nothing else):
  - `src/app/api/admin/calls/live/route.ts` (GET and POST)
  - `src/app/api/admin/calls/settings/route.ts` (GET and POST)
- Test: `scripts/call-check.mjs` (new cases)

**Interfaces:**
- Consumes: Task 1 (`findDeviceByToken`, `createDevice`, `updateDevice`, `deleteDevice`, `listDevices`, `createPairing`, `takePairing`) and `fcmConfigured` (Task 2).
- Produces:
  ```ts
  export const DEVICE_HEADER = "x-device-token";
  export type CallsCaller = { kind: "admin" } | { kind: "device"; device: AppDevice };
  export async function requireCallsAccess(request: Request): Promise<CallsCaller | NextResponse>
  export async function requireDevice(request: Request): Promise<AppDevice | NextResponse>
  ```
  - **Rule:** if the header is present, only the device token is checked, and an unknown token gets `401 {error:"Unauthorized"}`. If it's absent, `requireAdmin(request)` runs unchanged.
  - **On the live GET:** a device caller is marked seen (`updateDevice(id,{seen:true})`, fire and forget) before it attaches.

- [ ] **Step 1: Write the failing end-to-end cases** in `scripts/call-check.mjs`, as a new section "paired phone". Use the existing `KEY` (`x-api-key`) for admin calls.
  - **Pairing:**
    - `POST /api/app/pair` with a made-up code: 401.
    - `POST /api/admin/calls/devices`: the `code` matches the pattern.
    - Pairing with that code (lowercased, no hyphen): 201, `{deviceId, token}`.
    - The same code again: 401.
  - **The device token works on:**
    - `GET /api/admin/calls/settings`: 200.
    - `POST /api/admin/calls/settings` with `{ownerAvailable:true}`: 200, and the response says `ownerAvailable === true`.
  - **The device token gets 401 on:** `GET /api/admin/calls`, `GET /api/admin/calls/<any id>/audio`, `GET /api/admin/leads`, `GET /api/admin/posts`, `GET /api/admin/media`, `GET /api/admin/push`, `GET /api/admin/calls/devices`. A made-up 64-hex token on settings is also 401.
  - **The device list:** `GET /api/admin/calls/devices` lists the phone, and `JSON.stringify(body)` contains neither `"fcmToken"` nor the token.
  - **Updating and unpairing:**
    - `POST /api/app/device {fcmToken:"h".repeat(40)}`: 200.
    - `DELETE /api/app/device`: 200.
    - The same token on settings: 401.
  - **Pair limit:** the 6th pair attempt from this address within 10 minutes is 429. Run it last, because the limiter lives in memory.
- [ ] **Step 2: Run** `npm run build`, start the site as the `call-check.mjs` header describes, then run `node scripts/call-check.mjs`. Expected: the new cases FAIL (404 on `/api/app/*`).
- [ ] **Step 3: Implement** `device-auth.ts` and the three routes.
  - **The pair route:** `rateLimiter({windowMs: 10*60*1000, perIp: 5, overall: 20})`. The limit is checked before `takePairing`, so a limited request doesn't burn a try.
  - **Shared with the other routes:** zod and `readJsonBody` (1 KB), plus the `Cache-Control: no-store` JSON helper the other routes use.
- [ ] **Step 4: Swap** the auth call in the two calls routes. The live GET passes `tab` exactly as today; the app sends its `deviceId`, which is a uuid.
- [ ] **Step 5: Run** the build and `call-check.mjs` again. Expected: every case passes, the old ones too. Also `npx tsc --noEmit` and `npm run lint`: PASS.
- [ ] **Step 6: Commit:** `feat(app): pair a phone; its token opens the calls routes only`

### Task 4: Ring over FCM, cancel when the ring ends, and availability

**Files:**
- Modify:
  - `src/lib/call/live-hub.ts`: `setOnRingEnd`, and `hello.ringing`.
  - `src/lib/call/live.ts`: wire cancel; `ownerAvailable`.
  - `src/lib/call/push-budget.ts`: `peek`, and `sharedPushBudget()`.
  - `src/lib/call/outcome.ts`: `export const phone = sharedPushBudget()`. Its callers don't change.
  - `src/app/api/call/live/route.ts`: call `notifyRing` instead of its inline `sendPush` block.
- Create: `src/lib/call/ring-notify.ts`
- Test:
  - `scripts/test-live-hub.ts` (extend)
  - `scripts/test-call-budget.ts` (new)
  - `scripts/test-call-ring-notify.ts` (new)
  - `scripts/test-call-available.ts` (new)
  - `scripts/call-check.mjs`: a fake FCM on `127.0.0.1:59794`.

**Interfaces:**
- Consumes: `phonesReady`, `ringPhones`, `cancelPhones` (Task 2), and `phone` from `src/lib/call/outcome.ts`.
- Produces:
  ```ts
  // live-hub.ts
  export type RingEnd = "answered" | "declined" | "timeout" | "caller-left";
  setOnRingEnd(fn: (callId: string, why: RingEnd) => void): void   // its own slot; called once per call, when it leaves "ringing"
  // the hello event's data becomes { streamId, live, ringing: string | null }
  // push-budget.ts: pushBudget() returns allow, with allow.peek(outcome, now?) => boolean (records nothing)
  export function sharedPushBudget(): ReturnType<typeof pushBudget>   // one per process, on globalThis.__lolPushBudget
  // ring-notify.ts
  export async function notifyRing(
    call: { id: string; name: string; contact: string },
    untilMs: number,
    deps?: { allow?: (o: "ring") => boolean; phonesReady?: () => Promise<boolean>; ringPhones?: typeof ringPhones; sendPush?: typeof sendPush },
  ): Promise<"fcm" | "webpush" | "budget">
  ```
  - **The order inside `ownerAvailable()`:**
    1. Switch off → false.
    2. `busy()` → false.
    3. `adminOnline()` → true.
    4. `!phone.peek("ring")` → false.
    5. `await phonesReady()` → true.
    6. Otherwise, as today: `pushPublicKey()` and at least one push subscription.
  - **In `hub()`:** `h.setOnRingEnd((id) => void cancelPhones(id))`.

- [ ] **Step 1: Write the failing tests.**
  - **`test-live-hub.ts`:** a hook records `[callId, why]`. It fires exactly once for each of these:
    - the ring timer (`"timeout"`);
    - `decline` (`"declined"`);
    - `callerLeft` while ringing (`"caller-left"`);
    - the first `answer` (`"answered"`). A second device's `answer` (`"taken"`) adds nothing, and neither does a later hang-up.
    - A hook that throws doesn't stop the call from ending normally.
    - `hello.ringing` equals the call id while it rings, and is `null` when idle and after an answer.
  - **`test-call-budget.ts`:**
    - `peek("ring")` is true at the start, and calling it 50 times records nothing (`allow("ring")` is still true).
    - After 20 `allow`s, `peek("ring")` is false. At `now + 1h + 1`, it's true again.
    - `sharedPushBudget() === sharedPushBudget()`. Also, after deleting the module from the import cache and importing it again, the budget is still the same object.
  - **`test-call-ring-notify.ts`** (fakes only):
    - Budget refused: `"budget"`, and neither sender is called.
    - Phones ready: `"fcm"`. `ringPhones` gets `(id, until)`, and `sendPush` isn't called.
    - Phones not ready: `"webpush"`. `sendPush` gets the same payload as today: title «مكالمة جاية», body `name · contact`, url `/admin?tab=calls&call=<id>`, tag `call-<id>`, `requireInteraction: true`.
  - **`test-call-available.ts`:** JSON store in a temp dir, with fake `FCM_*` env (the key from a generated pair) and no VAPID keys. Assert the truth table in Review Focus 3:
    - Switch on, one paired phone: true.
    - `delete process.env.FCM_PROJECT_ID`: false.
    - FCM env back, then 20 × `phone("voicemail")`: false.
    - `hub().attachAdmin(() => {})`: true.
  - **`call-check.mjs`:** add a fake FCM server (OAuth plus send), started with `FCM_API_BASE=http://127.0.0.1:59794` and `FCM_OAUTH_URL=http://127.0.0.1:59794/token`. Document the env in the header comment, with a throwaway RSA key made by `openssl` and never echoed. Then, with a phone paired and no admin stream open:
    - `GET /api/call/options` gives `owner: true`.
    - `POST /api/call/live` with name «منى» and a test number: the fake FCM gets exactly one `ring`, with data keys exactly `t`, `call`, `until`. None of its bodies contain «منى» or the number.
    - After the ring times out (`CALL_RING_SECONDS=5`): exactly one `cancel` for that call.
    - Another ring, then an admin `decline`: exactly one `cancel`.
    - The fake answers a send with `404 UNREGISTERED`: `GET /api/admin/calls/devices` lists 0 phones.
- [ ] **Step 2: Run** each `npx tsx` test, plus the build and `call-check.mjs`. Expected: the new cases FAIL.
- [ ] **Step 3: Implement** in this order: the hub hook and `hello.ringing`, `peek`, `notifyRing`, the `ownerAvailable` order, and the wiring in `hub()` and the route.
  - **The route:** keeps creating the call and ringing the hub exactly as now, then calls `void notifyRing(...)` with `until = Date.now() + ringSeconds()*1000`.
  - **`live-call.tsx` isn't changed.** It ignores the new field.
- [ ] **Step 4: Run** all the call tests, old and new:
  ```
  for f in scripts/test-call-*.ts scripts/test-live-hub.ts; do npx tsx "$f" || exit 1; done
  ```
  Then the build and `call-check.mjs`. Expected: all PASS.
- [ ] **Step 5: Commit:** `feat(app): ring paired phones over FCM, cancel when the ring ends`

### Task 5: The admin's «Phones» section

**Files:**
- Create: `src/components/admin/phones-panel.tsx`
- Modify: `src/components/admin/calls-panel.tsx`: render `<PhonesPanel />` right after `<OwnerSwitch />`. Nothing else in that file.

**Interfaces:**
- Consumes: `/api/admin/calls/devices` (Task 3).
- Produces: `export function PhonesPanel(): JSX.Element`.

The section shows, in English, in the same card style as `OwnerSwitch`:
- The title "Phones", and the line "Phones paired here ring like a phone call when a visitor picks «كلّم محمد»."
- When `fcm === false`: "FCM isn't set up on the server, so paired phones won't ring."
- An "Add phone" button. It shows the code large, in monospace, with "Type this code in the 7lol calls app · expires in m:ss". The countdown uses `expiresAt`, and the code disappears at 0.
- One row per phone: the name, "paired <date>", "last seen <relative time>", and a "Remove" button. Remove asks `confirm("Remove <name>? It stops ringing at once.")`, then sends DELETE and refreshes the list.

- [ ] **Step 1: Implement** the component, and add the mount line.
- [ ] **Step 2: Check it in the browser.** Start the dev server with `preview_start`, sign in, and open the Calls tab.
  - "Add phone" shows a code matching `XXXX-XXXX`, and the countdown runs.
  - Pairing with `curl` adds a row. "Remove" takes it away.
  - No console errors.
  - Take a screenshot as proof.
- [ ] **Step 3: Run** `npx tsc --noEmit` and `npm run lint`. Expected: PASS.
- [ ] **Step 4: Commit:** `feat(app): the admin's Phones section`

---

## Phase 2: the app, pairing and switches

### Task 6: The Android project, build types and the protocol

**Gate, before Step 1:** ask Mohamed for a fresh yes to the first Gradle build.
- Gradle 8.11.1, AGP 8.7.3, Kotlin 2.0.21, OkHttp 4.12.0 and some androidx libraries are already in `~/.gradle`.
- The build downloads what's missing (core-telecom, WebRTC, Firebase, okhttp-sse, kotlinx-serialization, coroutines, and maybe a newer Kotlin, AGP or Gradle). That's roughly 200 MB to 1 GB.
- Stop here if he says no.

**Files:**
- Create:
  - `android/settings.gradle.kts`, `android/build.gradle.kts`, `android/gradle.properties`
  - `android/gradle/libs.versions.toml`
  - `android/gradlew`, `android/gradlew.bat`, `android/gradle/wrapper/gradle-wrapper.{jar,properties}`
  - `android/app/build.gradle.kts`, `android/app/src/main/AndroidManifest.xml`
  - `android/app/src/main/res/xml/network_security_config.xml` (cleartext off)
  - `android/app/src/debug/res/xml/network_security_config.xml` (cleartext for `localhost` only)
  - `android/app/src/main/kotlin/online/hlol/calls/call/Protocol.kt`
- Modify:
  - `.gitignore`: the files in Global Constraints, plus `android/.gradle/`, `android/build/`, `android/app/build/`.
  - `.dockerignore`: add `android`.
- Test: `android/app/src/test/kotlin/online/hlol/calls/call/ProtocolTest.kt`

**Versions:**
- **The libraries:**
  - `androidx.core:core-telecom` 1.0.1 (1.1.0 is still a release candidate).
  - OkHttp, `okhttp-sse` and `mockwebserver` 4.12.0.
  - For `stream-webrtc-android`, the Firebase BoM, the google-services plugin, Compose, core-ktx, kotlinx-serialization and coroutines: the newest stable release whose AAR metadata accepts **compileSdk 35**.
- **The toolchain:**
  - Start from what's cached: Gradle 8.11.1, AGP 8.7.3, Kotlin 2.0.21 (with the Compose compiler and serialization plugins on the same Kotlin version).
  - If a library fails with "incompatible Kotlin metadata" or asks for a newer AGP, raise Kotlin, AGP and Gradle to the lowest versions that build. Kotlin 2.0 reads metadata only one minor version ahead, and late-2026 AARs may be built with a newer Kotlin.
  - That extra download is covered by the same gate.
- **compileSdk stays 35.** If a library demands 36, take an older version of it. If there's none, stop and ask Mohamed before installing SDK Platform 36.

**The wrapper:** made offline from the cached distribution:
```
~/.gradle/wrapper/dists/gradle-8.11.1-bin/<hash>/gradle-8.11.1/bin/gradle.bat wrapper --gradle-version 8.11.1
```
Run it inside `android/`. No global Gradle is installed.

**Build config:**
- `BuildConfig.BASE_URL` is `"http://localhost:3000"` in debug and `"https://7lol.online"` in release.
- `signingConfigs.release` reads `android/keystore.properties` (`storeFile`, `storePassword`, `keyAlias`, `keyPassword`) when the file exists.
- The Firebase plugin isn't applied yet; Task 7 adds it.

**The manifest declares these permissions:**
- `INTERNET`, `POST_NOTIFICATIONS`, `RECORD_AUDIO`, `MODIFY_AUDIO_SETTINGS`
- `FOREGROUND_SERVICE`, `FOREGROUND_SERVICE_PHONE_CALL`, `FOREGROUND_SERVICE_MICROPHONE`
- `MANAGE_OWN_CALLS`, `USE_FULL_SCREEN_INTENT`, `WAKE_LOCK`, `BLUETOOTH_CONNECT`, `REQUEST_IGNORE_BATTERY_OPTIMIZATIONS`

**Interfaces** (produced in `Protocol.kt`, plain Kotlin with no Android imports):
```kotlin
sealed interface PushMsg { data class Ring(val callId: String, val untilMs: Long) : PushMsg; data class Cancel(val callId: String) : PushMsg }
fun parsePush(data: Map<String, String>): PushMsg?
data class Caller(val name: String, val contact: String, val email: String, val context: String)
data class IceCandidateJson(val candidate: String, val sdpMid: String?, val sdpMLineIndex: Int?)
data class IceServerJson(val urls: List<String>, val username: String?, val credential: String?)
sealed interface StreamEvent {
  data class Hello(val streamId: String, val live: String?, val ringing: String?) : StreamEvent
  data class Ring(val callId: String, val caller: Caller, val ms: Long) : StreamEvent
  data class Taken(val callId: String) : StreamEvent
  data class Cancel(val callId: String, val reason: String) : StreamEvent
  data class Answer(val callId: String, val sdp: String) : StreamEvent
  data class Ice(val callId: String, val candidate: IceCandidateJson) : StreamEvent
  data class Hangup(val callId: String, val reason: String) : StreamEvent
}
fun parseStream(event: String, json: String): StreamEvent?
fun candidateToJson(c: IceCandidateJson): String
fun parseIceServers(json: String): List<IceServerJson>   // the `iceServers` of the answer reply; `urls` may be a string or a list
```

- [ ] **Step 1: Write `ProtocolTest`.**
  - **`parsePush`:**
    - `{t:"ring", call:<uuid>, until:"1700000000000"}` gives `Ring`.
    - A non-numeric `until`, an unknown `t`, or a `call` that isn't a uuid gives `null`.
    - Extra keys are ignored.
  - **`parseStream`, with the payloads `live-hub.ts` sends today:**
    - `ring {id,name,contact,email,context,ms}` gives `Ring`, with the caller filled in.
    - `hello {streamId, live:null, ringing:"<id>"}`.
    - `cancel {callId, reason:"timeout"}`, `taken {callId}`, `answer {callId, sdp}`, `ice {callId, candidate:{candidate, sdpMid:"0", sdpMLineIndex:0}}`, and `hangup {callId, reason:"cap"}`.
    - An unknown event, or bad JSON, gives `null`.
  - **`candidateToJson`:** writes `candidate`, `sdpMid` and `sdpMLineIndex`, which is what `signalSchema.candidate` accepts.
  - **`parseIceServers`:** reads the `{urls, username, credential}` list that `ice.ts` returns, and accepts `urls` as a string or a list.
- [ ] **Step 2: Run** `.\gradlew.bat testDebugUnitTest` (in `android/`). Expected: FAIL (unresolved references).
- [ ] **Step 3: Implement `Protocol.kt`** with kotlinx-serialization (`Json { ignoreUnknownKeys = true }`).
- [ ] **Step 4: Run** `.\gradlew.bat testDebugUnitTest assembleDebug`. Expected: tests PASS, and the debug APK builds.
- [ ] **Step 5: Commit:** `feat(android): the project, build types and the call protocol`

### Task 7: Pairing, the switches, «Ready to ring» and the FCM token

**Gate, before Step 3:** Mohamed creates the Firebase project (spec §7, steps 1–2) and puts `google-services.json` in `android/app/`. He also puts the three `FCM_*` values in `.env.local` himself (spec §5.13). Nobody prints them.

**Files:**
- Create in `android/app/src/main/kotlin/online/hlol/calls/`:
  - `data/Api.kt`, `data/DeviceAuth.kt`, `data/TokenStore.kt`
  - `push/FcmService.kt` (`onNewToken` only, in this task)
  - `setup/Readiness.kt`
  - `ui/MainActivity.kt`, `ui/PairScreen.kt`, `ui/HomeScreen.kt`
- Modify: `android/app/build.gradle.kts` (the google-services plugin and Firebase Messaging), and the manifest (the messaging service).
- Test: `android/app/src/test/.../data/ApiTest.kt` (MockWebServer) and `.../setup/ReadinessTest.kt`

**Interfaces:**
```kotlin
interface DeviceAuth { fun token(): String?; fun deviceId(): String?; fun save(deviceId: String, token: String); fun clear() }
class TokenStore(context: Context) : DeviceAuth   // AES-256-GCM, key alias "hlol-device-token" in AndroidKeyStore; IV + ciphertext in SharedPreferences "auth"
sealed interface PairResult { data class Ok(val deviceId: String) : PairResult; data object BadCode : PairResult; data object TooMany : PairResult; data object Limited : PairResult; data object Offline : PairResult }
data class Settings(val aiEnabled: Boolean, val ownerAvailable: Boolean, val aiConfigured: Boolean, val relay: Boolean)
class Api(baseUrl: String, auth: DeviceAuth, http: OkHttpClient) {
  suspend fun pair(code: String, name: String, fcmToken: String): PairResult
  suspend fun updateDevice(fcmToken: String? = null, name: String? = null): Boolean
  suspend fun unpair(): Boolean
  suspend fun settings(): Settings?
  suspend fun setSettings(aiEnabled: Boolean? = null, ownerAvailable: Boolean? = null): Settings?
  suspend fun live(body: JsonObject): Pair<Int, JsonObject?>   // POST /api/admin/calls/live
  val unpaired: StateFlow<Boolean>   // true after any 401 with a token: auth is cleared
}
enum class Gap { NotPaired, Mic, Notifications, FullScreen, Battery, XiaomiAutostart, XiaomiLockScreen, XiaomiPopups, XiaomiLockInRecents }
data class ReadinessInputs(val paired: Boolean, val mic: Boolean, val notifications: Boolean, val fullScreen: Boolean, val batteryUnrestricted: Boolean, val xiaomiDone: Set<Gap>)
fun gaps(i: ReadinessInputs): List<Gap>   // in the enum's order; empty = "Ready to ring ✓"
```
- On a Xiaomi, `XiaomiAutostart`, `XiaomiLockScreen`, `XiaomiPopups` and `XiaomiLockInRecents` are tick boxes Mohamed confirms (spec §6); they're stored in SharedPreferences. On other makers they never appear.
- `fullScreen` is `NotificationManager.canUseFullScreenIntent()` on API 34+, and `true` below it (Android 13 grants it at install).

- [ ] **Step 1: Write the tests.**
  - **`ApiTest`:**
    - `pair` POSTs JSON `{code,name,fcmToken}` to `/api/app/pair`. A 201 saves `(deviceId, token)` through a fake `DeviceAuth` and gives `Ok`. 401 gives `BadCode`, 409 `TooMany`, 429 `Limited`, and a connection failure `Offline`.
    - `settings()` sends the header `x-device-token: <token>` and parses the four fields.
    - A 401 on `settings()` calls `auth.clear()`, and `unpaired.value` becomes `true`.
    - `live()` sends its body unchanged and returns the status code.
  - **`ReadinessTest`:**
    - Everything true and every Xiaomi step done: an empty list.
    - The mic missing: `[Mic]`.
    - Not paired plus the mic missing: `[NotPaired, Mic]`.
    - Xiaomi steps not done: listed in the enum's order.
- [ ] **Step 2: Run** `.\gradlew.bat testDebugUnitTest`. Expected: FAIL.
- [ ] **Step 3: Implement** the classes and screens (spec §5.8 sketches 1 and 2).
  - **The home screen:** reads and writes the two switches. «Open Calls in admin» opens `${BASE_URL}/admin?tab=calls` in the browser, and «Unpair this phone» calls `unpair()` then clears the auth.
  - **Every «Fix»:**
    - Mic and notifications: a runtime permission request.
    - Battery: `ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS`.
    - Xiaomi autostart: the MIUI autostart screen (`com.miui.securitycenter/com.miui.permcenter.autostart.AutoStartManagementActivity`), falling back to the app's details settings.
  - **The FCM token:** `onNewToken` calls `updateDevice(fcmToken)` when the phone is paired, and pairing sends the current token.
- [ ] **Step 4: Run** the unit tests (PASS) and `assembleDebug`. **Check on the phone:**
  - Run `adb reverse tcp:3000 tcp:3000` and `npm run dev`, and install with `adb install -r app/build/outputs/apk/debug/app-debug.apk`.
  - Pair with a code from the local admin.
  - Flipping a switch in the app shows in the admin after a refresh, and the other way round.
  - Removing the phone in the admin sends the app back to the pair screen on its next request.
- [ ] **Step 5: Commit:** `feat(android): pairing, the two switches and «Ready to ring»`

---

## Phase 3: ringing

### Task 8: The call state machine (plain Kotlin)

**Files:**
- Create: `android/app/src/main/kotlin/online/hlol/calls/call/CallMachine.kt`
- Test: `android/app/src/test/.../call/CallMachineTest.kt`

**Interfaces:**
```kotlin
sealed interface CallState {
  data object Idle : CallState
  data class Ringing(val callId: String, val untilMs: Long, val caller: Caller?, val streamId: String?, val answerAt: Long?) : CallState
  data class Connecting(val callId: String, val caller: Caller?, val streamId: String, val claimed: Boolean) : CallState
  data class Talking(val callId: String, val caller: Caller?, val streamId: String, val sinceMs: Long) : CallState
  data class Ended(val callId: String, val note: String?) : CallState
}
sealed interface Input {
  data class Push(val msg: PushMsg) : Input; data class Stream(val e: StreamEvent) : Input
  data object Answer : Input; data object Decline : Input; data object HangUp : Input
  data class AnswerReply(val status: Int, val iceServers: List<IceServerJson>) : Input
  data object OfferGone : Input; data object PeerConnected : Input; data object PeerFailed : Input; data object Tick : Input
}
sealed interface Effect {
  data object StartRinging : Effect; data object StopRinging : Effect; data class ShowCaller(val caller: Caller) : Effect
  data object OpenStream : Effect; data object CloseStream : Effect
  data class PostAnswer(val callId: String, val streamId: String) : Effect; data class PostDecline(val callId: String) : Effect
  data class PostHangup(val callId: String, val streamId: String, val failed: Boolean) : Effect
  data class StartPeer(val iceServers: List<IceServerJson>) : Effect; data object EndPeer : Effect
  data object TelecomAnswer : Effect                       // CallControlScope.answer(CALL_TYPE_AUDIO_CALL): this tells Telecom he answered
  data class TelecomEnd(val cause: EndCause) : Effect     // CallControlScope.disconnect(DisconnectCause(<the matching constant>))
  data class Note(val text: String) : Effect               // shown on the call screen
  data class QuietNote(val text: String) : Effect          // a silent local notification: why a call didn't ring
}
enum class EndCause { MISSED, REJECTED, ANSWERED_ELSEWHERE, LOCAL, REMOTE, ERROR }
class CallMachine(private val now: () -> Long, private val busyInAnotherCall: () -> Boolean) {
  var state: CallState; private set
  fun on(input: Input): List<Effect>
  companion object { const val RING_MARGIN_MS = 5_000L; const val STREAM_WAIT_MS = 5_000L; const val CLOCK_SKEW_MS = 60_000L }
}
```
**Plan call (the clock):** a `Push.Ring` is dropped only when `until < now − CLOCK_SKEW_MS`. FCM's TTL is the real gate; a wrong phone clock must not swallow a call. `hello.ringing` decides whether a ring is stale.

- [ ] **Step 1: Write `CallMachineTest`.** Each case gives the state after and the exact effect list.
  1. `Push(Ring(c, until=now+30s))` while Idle: `Ringing`, `[StartRinging, OpenStream]`.
  2. The same while `busyInAnotherCall()`: stays `Idle`, `[QuietNote("A site call came in while you were on another call. It's in Calls.")]`. No `PostDecline`, no ring.
  3. `Push(Ring(c, until=now−30s))`: still rings (within skew). With `until=now−61s`: `Idle`, `[]`.
  4. `Stream(Hello(s, live=null, ringing=c))`, then `Stream(Ring(c, caller))`: `streamId` and `caller` are set, `[ShowCaller(caller)]`.
  5. `Stream(Hello(s, null, ringing=null))` while ringing c, and also with `ringing=<another id>`: `Idle`, `[StopRinging, CloseStream, TelecomEnd(MISSED)]`.
  6. These end the ring with `Idle`, `[StopRinging, CloseStream, TelecomEnd(<cause>)]`:
     - `Stream(Cancel(c,…))`, `Push(Cancel(c))`, and a `Tick` past `until + RING_MARGIN_MS`: `MISSED`.
     - `Stream(Taken(c))`: `ANSWERED_ELSEWHERE`.
     - A cancel for another call id: `[]`.
  7. `Decline` while ringing: `Idle`, `[StopRinging, PostDecline(c), CloseStream, TelecomEnd(REJECTED)]`.
  8. `Answer` with `streamId` known: `Connecting(claimed=false)`, `[StopRinging, TelecomAnswer, PostAnswer(c, s)]`.
     - With no stream yet: `[StopRinging, TelecomAnswer]`, and `answerAt` is set. A later `Hello`: `[PostAnswer(c, s)]`.
     - A `Tick` after `STREAM_WAIT_MS` with no hello: `Ended(note="Couldn't reach the site, so they're leaving a voice message.")`, `[PostDecline(c), CloseStream, TelecomEnd(ERROR)]`.
  9. `AnswerReply(200, ice)`: `Connecting(claimed=true)`, `[StartPeer(ice)]`.
     - `AnswerReply(409, …)`: `Ended("Answered on another device.")`, `[CloseStream, TelecomEnd(ANSWERED_ELSEWHERE)]`.
     - `404`: `Ended("They're not on the line any more.")`, `[CloseStream, TelecomEnd(REMOTE)]`.
  10. `PeerConnected` while connecting: `Talking(sinceMs=now)`, `[]`. Telecom is already active from `TelecomAnswer`.
  11. `PeerFailed`:
      - While `Connecting(claimed=true)`: `[PostHangup(c, s, failed=true), EndPeer, CloseStream, TelecomEnd(ERROR)]`, with the note "No sound got through, so they're leaving a voice message."
      - While `Talking`: `failed=false`, with the note "The connection dropped."
  12. `HangUp`, each followed by `EndPeer, CloseStream, TelecomEnd(LOCAL)`:
      - In `Connecting(claimed=false)`: `PostDecline(c)`.
      - In `Connecting(claimed=true)`: `PostHangup(…, failed=true)`.
      - In `Talking`: `PostHangup(…, failed=false)`.
  13. `Stream(Hangup(c, reason))` while connecting or talking: `[EndPeer, CloseStream, TelecomEnd(REMOTE)]`, with these notes:
      - `cap`: "The call reached 30 minutes and ended."
      - `failed`: "No sound got through, so they're leaving a voice message."
      - otherwise: "<name> hung up."
  14. `Stream(Hello(s2, live=null, ringing=null))` while `Talking(c)`, after the stream reconnects: `Ended("The call ended while the phone was reconnecting.")`, `[EndPeer, CloseStream, TelecomEnd(REMOTE)]`. With `live=c`: `streamId` becomes `s2`, `[]`.
  15. `Push(Cancel(c))` while connecting or talking on c: `[]`. The phone that answered ignores its own cancel.
  16. `OfferGone`: `Ended("They're not on the line any more.")`, `[EndPeer, CloseStream, TelecomEnd(REMOTE)]`.
  17. Any `Push(Ring(c2))` while not Idle: `[]`. One call at a time.
- [ ] **Step 2: Run** `.\gradlew.bat testDebugUnitTest`. Expected: FAIL.
- [ ] **Step 3: Implement `CallMachine.on`** as one `when` over `(state, input)`. The notes are copied verbatim from the list above.
- [ ] **Step 4: Run** the tests. Expected: PASS.
- [ ] **Step 5: Commit:** `feat(android): the call state machine`

### Task 9: Ringing on the phone

**Files:**
- Create in `android/app/src/main/kotlin/online/hlol/calls/`:
  - `App.kt` (registers with Telecom at startup)
  - `call/RingService.kt`
  - `call/IncomingNotification.kt`
  - `call/Ringer.kt`
  - `data/LiveStream.kt`
  - `ui/CallActivity.kt`
- Modify:
  - `push/FcmService.kt`: `onMessageReceived` → `RingService.start(context, parsePush(data))`.
  - The manifest: `<service android:foregroundServiceType="phoneCall|microphone">`; and on `CallActivity`, `showWhenLocked` and `turnScreenOn`.

**Interfaces:**
- Consumes: `CallMachine` (Task 8), `Api` and `DeviceAuth` (Task 7), and `parseStream` (Task 6).
- Produces:
  ```kotlin
  class LiveStream(baseUrl: String, auth: DeviceAuth, http: OkHttpClient, tab: String, onEvent: (StreamEvent) -> Unit) { fun open(); fun close() }
  // GET /api/admin/calls/live?tab=<deviceId>, header x-device-token, readTimeout 60 s (the server sends :hb every 20 s), reconnect after 3 s with the same tab until close()
  class Ringer(context: Context) { fun start(); fun stop() }
  object IncomingNotification { const val CHANNEL = "incoming_calls"; fun build(context: Context, callId: String, caller: Caller?): Notification }
  class RingService : Service()   // owns one CallMachine; runs its effects; companion fun start(context: Context, msg: PushMsg?)
  ```
- **`RingService`:**
  - **Start:** `startForeground` with type `PHONE_CALL` and the incoming notification.
  - **Telecom:** `CallsManager.addCall(CallAttributesCompat(displayName = caller?.name ?: "Call from the site", address = Uri.fromParts("hlol", callId, null), direction = DIRECTION_INCOMING, callType = CALL_TYPE_AUDIO_CALL), onAnswer, onDisconnect, onSetActive, onSetInactive)`. Telecom's `onAnswer` feeds `Answer`, and `onDisconnect` feeds `Decline` or `HangUp`, depending on the state.
  - **Effects:**
    - `TelecomAnswer` → `answer(CALL_TYPE_AUDIO_CALL)`.
    - `TelecomEnd(cause)` → `disconnect(DisconnectCause(<MISSED | REJECTED | ANSWERED_ELSEWHERE | LOCAL | REMOTE | ERROR>))`, then `stopForeground` and `stopSelf`.
    - Before writing this, check both calls against the Core-Telecom 1.0.1 docs. `setActive()` is for unhold and outgoing calls, not for answering.
  - **`busyInAnotherCall`:** `AudioManager.mode in (MODE_IN_CALL, MODE_IN_COMMUNICATION, MODE_CALL_SCREENING)`.
  - **`Tick`:** every second while ringing or waiting for the stream.
  - **A ring that couldn't start leaves a trace** (spec §3: a silent phone must not go unnoticed). If `startForeground` throws `ForegroundServiceStartNotAllowedException`, or Telecom refuses the call, post a `QuietNote`: "A call came in but Android didn't let the app ring. Open the app: Ready to ring."
  - `QuietNote` uses a separate low-importance channel, `call_notes`, with no sound. Tapping it opens the app.
- **`CallActivity`** is what the full-screen intent opens on a locked phone. Android shows no call screen of its own there; CallStyle only shapes the notification when the phone is unlocked. It has two states, driven by `RingService.state` (a `StateFlow<CallState>`):
  - **Ringing:**
    - Shows the caller's name and number, or "Call from the site" until `ShowCaller` arrives, with big **Answer** and **Decline** buttons.
    - Answer takes the same path as the notification's `ANSWER` action.
    - Decline feeds `Input.Decline`.
  - **Connecting, Talking or Ended:** the in-call screen from Task 10.
  - The activity finishes itself once the state is `Idle`, or 3 s after `Ended`.
- **`IncomingNotification`:**
  - **The channel:** `IMPORTANCE_HIGH`, no channel sound (the `Ringer` plays it), lock screen visibility `PUBLIC`.
  - **The notification:** `NotificationCompat.CallStyle.forIncomingCall(person, declineIntent, answerIntent)`, with `setFullScreenIntent(callActivityIntent, true)`, category `CALL`, and ongoing.
  - **The intents:** the answer intent is an **Activity** `PendingIntent` to `CallActivity` with action `ANSWER`, so the app is in front when the mic starts (Task 10). Decline is a service intent.
- **`Ringer`:**
  - **Normal mode:** the default ringtone, looping, with `USAGE_NOTIFICATION_RINGTONE`, plus the vibration pattern `[0, 800, 800]` repeating.
  - **Vibrate mode:** vibration only.
  - **Silent mode, or `currentInterruptionFilter != INTERRUPTION_FILTER_ALL`:** nothing.

- [ ] **Step 1: Implement** the files above. There are no JVM tests here: the logic lives in `CallMachine` (Task 8), and this task is wiring.
- [ ] **Step 2: Run** `.\gradlew.bat testDebugUnitTest assembleDebug`. Expected: PASS, and the APK builds.
- [ ] **Step 3: Check on the phone.** Use the dev server with `FCM_*` in `.env.local`, `adb reverse`, and Chrome at `localhost:3000` on the PC as the caller. Close the admin tab on the PC unless a check says otherwise.
  - **Locked, with the app swiped away:** the phone rings full-screen with the caller's name, and Answer and Decline on `CallActivity`, within 5 s of «اتصل». Note the seconds; take the median of 3 tries.
  - **Unlocked:** a CallStyle heads-up with Answer and Decline.
  - **Decline:** the caller hears «محمد مش فاضي» and leaves a voice message. The Calls tab shows it.
  - **The caller hangs up while it rings:** the phone stops within 2 s.
  - **The admin tab open on the PC, answered there:** the phone stops ringing.
  - **No answer:** the phone stops when the ring times out, and the caller goes to voice message.
  - **Vibrate mode:** vibration only. **DND:** silent, and the notification still shows.
  - **During a WhatsApp or phone call:** the phone doesn't ring, and a silent note says why. With the admin tab open on the PC, it still rings there.
- [ ] **Step 4: Commit:** `feat(android): the phone rings: FCM, Core-Telecom and the full-screen call`

---

## Phase 4: the call

### Task 10: Answering and the call's audio

**Files:**
- Create:
  - `android/app/src/main/kotlin/online/hlol/calls/call/PeerSession.kt`
  - `.../call/CandidateBuffer.kt`
  - `.../ui/InCallScreen.kt`
- Modify:
  - `RingService.kt`: `StartPeer`, `EndPeer`, the offer, ICE, mute and endpoints.
  - `CallActivity.kt`: the answer action, the in-call screen and the proximity sensor.
- Test: `android/app/src/test/.../call/CandidateBufferTest.kt`

**Interfaces:**
```kotlin
class CandidateBuffer { fun add(c: IceCandidateJson): Boolean /* true: apply now */; fun remoteSet(): List<IceCandidateJson> /* held ones, in order; later adds apply now */; fun clear() }
class PeerSession(context: Context, iceServers: List<IceServerJson>, listener: Listener) {
  interface Listener { fun onLocalCandidate(c: IceCandidateJson); fun onConnected(); fun onFailed() }
  suspend fun createOffer(): String     // the local SDP, already set as the local description
  fun setRemoteAnswer(sdp: String)
  fun addRemote(c: IceCandidateJson)    // goes through CandidateBuffer
  fun setMuted(muted: Boolean)
  fun close()
}
```
- **Answering from the notification** opens `CallActivity` with `ANSWER`. While it's in front, `RingService` calls `ServiceCompat.startForeground(..., PHONE_CALL or MICROPHONE)`, and only then does `PeerSession` create its audio track.
  - This is the Android 11+ rule: a foreground service started from the background has no mic unless the user interaction brings the app forward first.
- **The offer:**
  1. `StartPeer` → `createOffer()` → `Api.live({action:"offer", callId, streamId, sdp})`. A 409 feeds `OfferGone`.
  2. Each local candidate → `Api.live({action:"ice", callId, streamId, candidate})`, built from `candidateToJson`.
  3. `Stream(Answer)` → `setRemoteAnswer`.
  4. `Stream(Ice)` → `addRemote`.
  5. `onConnected` → `PeerConnected`, and `onFailed` → `PeerFailed`.
- **`PeerSession`:**
  - `PeerConnectionFactory` with `JavaAudioDeviceModule`, hardware AEC and NS on.
  - Unified Plan, audio only (`OfferToReceiveAudio` true).
- **The in-call screen** (spec §5.8 sketch 4) shows the name, number, context, timer, and **Mute**, **Speaker** and **Hang up**.
  - Speaker and Bluetooth go through `CallControlScope.requestEndpointChange` with the endpoints Core-Telecom lists.
  - Earpiece is the default, with a `PROXIMITY_SCREEN_OFF_WAKE_LOCK` while on the earpiece.

- [ ] **Step 1: Write `CandidateBufferTest`.**
  - Two `add`s before `remoteSet()` return `false`. `remoteSet()` returns both, in order.
  - An `add` after that returns `true`.
  - `clear()` resets everything.
- [ ] **Step 2: Run** `.\gradlew.bat testDebugUnitTest`. Expected: FAIL. Then implement `CandidateBuffer`. Expected: PASS.
- [ ] **Step 3: Implement** `PeerSession`, the service wiring and `InCallScreen`.
- [ ] **Step 4: Check on the phone** (the same setup as Task 9).
  - Answer from the lock screen and keep the phone locked for 60 s: the caller in Chrome still hears Mohamed the whole time, and he hears them.
  - Turn Wi-Fi off and use mobile data: audio works both ways through the coturn relay.
  - Mute: the caller hears silence; unmute restores it.
  - Speaker toggles; a Bluetooth headset, if available, shows as an endpoint.
  - Hang up on the phone: the caller hears the hang-up. The caller hangs up: the phone's call ends within 2 s.
  - Swipe the app away during a call: the call goes on, because the service holds it.
  - Answer on the phone while the PC admin tab is open: the PC card says it was answered on another device.
- [ ] **Step 5: Commit:** `feat(android): answer and talk: WebRTC audio, mute, speaker, hang up`

---

## Phase 5: release and the checks on the live site

### Task 11: The signed APK, the deploy and the spec §10 checks

**Gates:** each of these needs Mohamed's fresh yes: the deploy, any `.env` change on the server, and installing the release APK over the debug one.

- [ ] **Step 1: The signing key.** Mohamed runs this himself and types the passwords himself; nobody prints them:
  ```
  keytool -genkeypair -v -keystore <a folder outside the repo>\hlol-calls.jks -alias calls -keyalg RSA -keysize 4096 -validity 10000
  ```
  - He writes `android/keystore.properties`, which is gitignored.
  - He backs up the `.jks` file and its password.
- [ ] **Step 2: Build** with `.\gradlew.bat assembleRelease`. Expected: `app/build/outputs/apk/release/app-release.apk`.
- [ ] **Step 3: Deploy phase 1,** with his yes, following `DEPLOYMENT-VPS.md`. He adds the three `FCM_*` values to the server `.env` himself.
  - **Check:** `/api/call/options` answers as before, and the laptop admin still rings with no phone paired.
- [ ] **Step 4: Install the release build.**
  - Run `adb uninstall online.hlol.calls`, because the debug build has a different signature, then `adb install app-release.apk`.
  - Pair it with a code from the live admin.
  - Do the Xiaomi steps (spec §6), and write the exact menu names his phone shows back into spec §6.
- [ ] **Step 5: The spec §10 checks on the live site,** at a quiet time:
  - Ring delay, locked and asleep, over 3 tries. If the median plus the time to answer gets close to 35 s, raise `CALL_RING_SECONDS` in the server `.env`, with his yes.
  - The full-screen call on the lock screen.
  - A normal phone call coming in during a site call: what Android shows, and that the site call holds or resumes.
  - Mobile-data audio.
  - POSTs from the app aren't challenged by Cloudflare. If any is challenged, Mohamed adds a rule himself (in English steps).
- [ ] **Step 6: Clean up.** Delete the test leads from the Leads Inbox by hand. Commit the spec §6 and §10 notes: `docs(app): Xiaomi menu names and the device checks`.

---

## Self-review notes

- **Spec coverage:**
  - §5.2 → Tasks 1 and 3; §5.3 → Task 4; §5.4 → Tasks 4, 8 and 9; §5.5 → Tasks 8 and 10.
  - §5.6 → Task 8's cases and the device checks in Tasks 9 and 10.
  - §5.7 → Task 4 (`notifyRing`); §5.8 → Tasks 7, 9 and 10; §5.9 → Task 5; §5.10 → Tasks 1–4.
  - §5.11 → the Global Constraints and Task 3; §5.12 → Tasks 6 and 11; §5.13 → Tasks 7, 9, 10 and 11; §6 and §10 → Task 11.
- **Departures from the spec, as plan calls:**
  - **The clock:** a ring is dropped only past a 60 s skew. `hello.ringing` decides whether it's stale.
  - **The busy check:** AudioManager mode instead of `READ_PHONE_STATE`. When the phone stays silent, it leaves a silent note saying why.
  - **The hub:** `hello` gains a `ringing` field, so a phone can tell a ring that has already ended.
  - **The budget:** `ownerAvailable` now checks it for all three of its callers. The assistant's hand-over (`/api/call/transfer`) answers busy once the budget is used up, so the assistant offers a voice message. The budget also moves to `globalThis`, so every route shares one count.
  - **The locked screen:** the incoming call on a locked phone is the app's own `CallActivity`, not a system screen. Spec §5.8 item 3 was corrected to say so.

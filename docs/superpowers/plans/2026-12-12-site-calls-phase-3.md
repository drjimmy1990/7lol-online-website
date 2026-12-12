# Site calls, phase 3: «كلّم محمد بنفسه» (live calls) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Option 2 in «كلّمنا» rings Mohamed's admin page and phone, and a tap on «رد» opens a WebRTC voice call between the two browsers. Busy or no answer leads to a voice message with the caller's details kept.

**Architecture:**
- An in-memory hub on `globalThis` holds the one live call and the open streams.
- Server → browser messages go over SSE. The caller reads its stream with `fetch`, sending `x-call-token`; the admin uses `EventSource` with its cookie. Browser → server messages are POSTs.
- ICE servers come from Cloudflare TURN, with our own TURN as the fallback, minted per call.
- The DB keeps the call record; nothing is recorded.

**Tech Stack:** Next.js 16 route handlers (Node runtime), browser `RTCPeerConnection`, Web Push (`web-push`), zod, Playwright with two Chrome contexts and fake media.

**Spec:** `docs/superpowers/specs/2026-12-12-site-calls-design.md` §5.5, 5.6, 5.7, 5.10, 5.11.

## Global Constraints

- One live call at a time. The check-and-set happens inside the hub with no `await` between them.
- **When option 2 shows:** `owner_available` is on, a device can ring (an admin stream is open, or at least one push subscription is saved), and no live call is in progress. Default off.
- **Limits:**
  - `POST /api/call/live`: 3 per IP per hour, plus a honeypot.
  - Signaling POSTs: 200 per IP per 10 minutes.
  - Admin routes: `requireAdmin`.
- **Timers (enforced by the hub on the server):**
  - The ring times out after `CALL_RING_SECONDS` (default 35).
  - A call is capped at 30 minutes.
  - SSE heartbeat (`:hb`) every 20 s.
- **SSE headers:** `Content-Type: text/event-stream`, `Cache-Control: no-cache, no-transform`, `X-Accel-Buffering: no`.
- **ICE:**
  - Cloudflare `POST https://rtc.live.cloudflare.com/v1/turn/keys/{CF_TURN_KEY_ID}/credentials/generate-ice-servers` with `Authorization: Bearer CF_TURN_API_TOKEN` and `{ttl: 7200}`. Drop URLs on port 53.
  - Fallback: `TURN_URLS` (comma-separated) with `TURN_SECRET`: `username = "<expiry>:<callId>"`, `credential = base64(HMAC-SHA1(secret, username))`.
  - Otherwise `[]`.
  - No Google STUN. Keys never leave the server, and no TURN host goes in the repo.
- **Statuses for `kind: "live"`:**
  - `ringing`, then `answered`, then `completed`.
  - `ringing`, then `unavailable` (declined or no answer: waiting for a voice message on the same token), then `completed` (voice message) or `missed` (left without one, which makes a lead).
- Copy is Egyptian Arabic for the visitor and English in the admin. No recording.

## Review Focus

1. **Two callers race for option 2.** Exactly one rings; the other gets `{available:false}` and the voicemail path. Pinned in Task 1 (hub) and Task 3 (call-check).
2. **A signaling message arrives before the other side's stream is open, or a candidate before the remote description.** The hub queues per side; each browser holds remote candidates until `setRemoteDescription` resolves. Pinned in Task 1 and Task 5 (audio flows in both directions).
3. **The caller leaves while it rings, the admin closes mid-call, or the process restarts.** The other side is told, the DB row ends (a missed lead when they left contact), and the sweep closes rows the hub no longer holds. Pinned in Tasks 1, 3 and 4.
4. **A stranger posts signaling for someone else's call.** The caller is authenticated by token for its own call only; admin actions need `requireAdmin`; sizes are capped by zod. Pinned in Task 3.
5. **Two admin devices ring at once.** The first «رد» wins; the other device's card says it was answered elsewhere, and its signaling is refused. Pinned in Task 1.

---

### Task 1: The hub, ICE and settings

**Files:**
- Create: `src/lib/call/live-hub.ts`, `src/lib/call/ice.ts`, `src/lib/call/sse.ts`
- Modify: `src/lib/call/store.ts` (`staleLiveCalls`), `src/lib/call/push.ts` (`requireInteraction`), `public/admin/sw.js`, `src/lib/call/push-budget.ts` (`"ring"`)
- Test: `scripts/test-live-hub.ts`, `scripts/test-call-ice.ts`

**Interfaces:**
- **`liveHub()`** returns the singleton (`globalThis.__lolLiveHub`):
  - `adminOnline(): boolean`
  - `busy(): boolean`
  - `ring(call: {id, name, contact, email, context}): boolean` is false if busy.
  - `attachAdmin(send): {streamId, detach}` and `attachCaller(callId, send): detach`. Both flush that side's queue.
  - `answer(callId, streamId)` returns `"ok" | "taken" | "gone"`.
  - `decline(callId)`
  - `fromAdmin(callId, streamId, msg)` and `fromCaller(callId, msg)` forward `offer`, `answer`, `ice` and `hangup`.
  - `callerLeft(callId)`
  - The `onEnd(callId, how: "answered-ended" | "declined" | "timeout" | "caller-left")` hook is set by the routes.
- **`iceServers(callId): Promise<RTCIceServer[]>`** never throws.
- **`sseResponse(request, attach)`**: the headers, a 20 s heartbeat, and cleanup on abort.
- **`staleLiveCalls(before: Date): Promise<Call[]>`** returns kind `live` with status `ringing`, `answered` or `unavailable`, created before `before`.
- **`PushPayload.requireInteraction?: boolean`.**

- [ ] **Hub test:**
  - A second `ring` while one rings is false.
  - Messages queue until a side attaches, then arrive in order.
  - The second `answer` is `"taken"`.
  - The ring timeout (set short in the test) calls `onEnd("timeout")` and tells both sides.
  - Decline ends the call and tells the caller `busy`.
  - Hang-up from either side reaches the other.
  - `callerLeft` while it rings tells the admin `cancel`.
  - The cap ends an answered call.
  - Watch it fail, implement it, watch it pass.
- [ ] **ICE test:**
  - A fake Cloudflare returns STUN, TURN and port-53 URLs; port 53 is dropped, and the token stays in the header only.
  - HMAC credentials have the documented format.
  - No env returns `[]`.
  - A failing Cloudflare falls back.
- [ ] `sw.js`: `requireInteraction: data.requireInteraction === true`, plus `vibrate` for those.
- [ ] Commit.

### Task 2: Routes

**Files:**
- Create:
  - `src/app/api/call/live/route.ts` (POST: start ringing)
  - `src/app/api/call/live/stream/route.ts` (GET: the caller's SSE)
  - `src/app/api/call/live/signal/route.ts` (POST: the caller's answer, ice, hangup)
  - `src/app/api/admin/calls/live/route.ts` (GET: the admin's SSE; POST: `answer`, `decline`, `offer`, `ice`, `hangup`)
- Modify:
  - `options` (`owner`)
  - `transfer` (`ok:true` when available)
  - `admin/calls/settings` (`ownerAvailable`)
  - `voicemail` and `end` (accept `live` + `unavailable`; `end` on `ringing` means the caller left)
  - `outcome.ts` (`"live"` outcome for an answered call: a lead, no push; notes for live missed or voicemail)
  - `sweep.ts` (live rows)
- **Behaviour:**
  - `POST /api/call/live` takes `{name, phone, email, page, website, context?}`. `context` is up to 1500 characters of the assistant conversation so far, plain text.
    - It checks availability, creates a `live` call with status `ringing`, rings the hub, and sends the push `«مكالمة جاية»` with `requireInteraction`.
    - It returns 201 `{available:true, token, iceServers, ringSeconds}`.
    - If not available, it returns 200 `{available:false}`.
  - The admin `answer` returns `{iceServers}`.
  - When the hub's `onEnd` runs:
    - answered and ended → `completed` with `durationSeconds` and `recordOutcome("live")`;
    - declined or timeout → `unavailable`;
    - caller left while ringing → `missed` with `recordOutcome("missed")`.
- [ ] Extend `scripts/call-check.mjs` (the test server runs with `CALL_RING_SECONDS=5`) and watch the new cases fail:
  - option 2 off by default;
  - the switch;
  - presence through an admin stream;
  - honeypot and limit;
  - a second caller is unavailable;
  - SSE events arrive one at a time;
  - wrong token 404;
  - decline, then a voice message on the live token;
  - timeout, then the beacon, then a missed lead;
  - transfer `ok:true`;
  - admin routes 401.
- [ ] Implement. All cases pass. Commit.

### Task 3: The call sheet (option 2 and the transfer)

**Files:** Modify `src/components/call/call-sheet.tsx` and `call-sheet.css`.

- The menu shows option 2 (key 2) only when `options.owner`, and its prompt `opt_owner` plays only then.
- **Option 2:**
  1. The card, «رن على محمد». It is skipped when an assistant card already gave the details.
  2. `POST /api/call/live`. When unavailable: `owner_busy`, then the voice message flow (`/api/call/start` with the saved details).
  3. Stage `live_ring`: a looping ring tone (WebAudio), «بنرن على محمد…», and «اقفل».
  4. On `offer`: create the peer connection with `iceServers`, add the mic, answer, and trickle ICE (holding remote candidates until the remote description is set).
  5. Stage `live_talk`: a timer, «اقفل المايك» and «اقفل المكالمة».
  6. On `busy` (declined or timeout): `owner_busy`, then record on the same token.
  7. On hang-up from Mohamed: `live_done`, «شكراً إنك كلّمتنا.»
- **Transfer:** `transfer_to_mohamed` returning `ok:true` sets `transferring`. When the agent finishes its line (mode `listening`, or after 6 s), the sheet ends the assistant session and runs option 2 with the assistant's card details and the conversation so far as `context`.
- [ ] Type-check and lint. Commit.

### Task 4: The admin (switch and ringing card)

**Files:**
- Create: `src/components/admin/live-call.tsx`
- Modify: `admin-dashboard.tsx` (mount it whenever logged in), `calls-panel.tsx` (the «Take live calls (option 2)» switch), the legal page (the live-call privacy sentence)

- The dock opens `EventSource("/api/admin/calls/live")`.
- **On `ring`:**
  - A fixed card shows name, number (WhatsApp link), the context as plain text, and «Answer» / «Not now».
  - A ring tone loops (WebAudio; it may be blocked before any click, and the card stays either way).
  - The tab title blinks.
- **«Answer»:** POST `answer`, get `iceServers`, then mic, offer and trickle ICE. In the call: a timer, mute and hang up.
- **`taken`:** the card says it was answered on another device.
- **`cancel` or `timeout`:** the card goes, with a line saying the call was missed.
- [ ] Commit.

### Task 5: End-to-end check

- [ ] A Playwright check on `next build && next start` with two persistent Chrome contexts (fake media, `addInitScript` collecting `RTCPeerConnection`s in the test only):
  1. The admin logs in and turns «Take live calls» on.
  2. The visitor sees option 2, fills the card, and it rings.
  3. The admin answers. `getStats()` shows inbound audio `bytesReceived > 0` on both ends.
  4. The visitor hangs up; both sides end. The row is `completed`, with a lead.
  5. A second visitor during a call has no option 2.
  6. Decline, then the voice message stage with the details kept.
  7. Timeout, then close, then a missed lead.
  8. No CSP violations.
- [ ] Re-run the Phase 1 sheet check, the assistant check and `call-check.mjs`.
- [ ] TURN can't be checked locally: say so.

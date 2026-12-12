import crypto from "crypto";
import fs from "fs/promises";
import path from "path";
import { and, asc, desc, eq, gte, inArray, isNotNull, isNull, lt, or, sql } from "drizzle-orm";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import { getDb } from "@/db";
import * as schema from "@/db/schema";
import { calls, callSettings, pushSubscriptions } from "@/db/schema";
import type { Call, CallKind, CallPatch, CallSettingKey, CallSettings, CallStatus, PushSub } from "./types";

/**
 * Where «كلّمنا» keeps its calls and the browsers that get Mohamed's call notifications: Postgres
 * when DATABASE_URL is set, otherwise a JSON file next to the chat one (local development). The
 * caller holds a random token; only its sha256 is stored, like the chat.
 */

const MAX = { name: 80, contact: 32, email: 160, page: 200, topic: 40, summary: 2000, transcript: 8000, path: 120, mime: 40, endpoint: 1000, key: 200, ua: 200 };
const TOKEN_RE = /^[0-9a-f]{32}$/;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const KINDS: readonly CallKind[] = ["voicemail", "ai", "live"];

const clip = (s: string, n: number) => s.slice(0, n);
const hashToken = (token: string) => crypto.createHash("sha256").update(token).digest("hex");
const isUuid = (s: string) => UUID_RE.test(s);
const toIso = (d: Date | string) => (d instanceof Date ? d : new Date(d)).toISOString();
const isoOrNull = (d: Date | string | null) => (d === null ? null : toIso(d));
const intOrNull = (n: number | null | undefined) => (n === null || n === undefined || !Number.isFinite(n) ? null : Math.max(0, Math.round(n)));
const textOrNull = (s: string | null, n: number) => (s === null ? null : clip(s, n));

/** The patch with every value cut to size; dates stay ISO strings here. */
function clean(patch: CallPatch): CallPatch {
  const out: CallPatch = {};
  if (patch.status !== undefined) out.status = patch.status;
  if (patch.name !== undefined) out.name = clip(patch.name, MAX.name);
  if (patch.contact !== undefined) out.contact = clip(patch.contact, MAX.contact);
  if (patch.email !== undefined) out.email = clip(patch.email, MAX.email);
  if (patch.leadId !== undefined) out.leadId = patch.leadId && isUuid(patch.leadId) ? patch.leadId : null;
  if (patch.voicemailPath !== undefined) out.voicemailPath = textOrNull(patch.voicemailPath, MAX.path);
  if (patch.voicemailMime !== undefined) out.voicemailMime = textOrNull(patch.voicemailMime, MAX.mime);
  if (patch.voicemailSeconds !== undefined) out.voicemailSeconds = intOrNull(patch.voicemailSeconds);
  if (patch.aiTopic !== undefined) out.aiTopic = textOrNull(patch.aiTopic, MAX.topic);
  if (patch.aiSummary !== undefined) out.aiSummary = textOrNull(patch.aiSummary, MAX.summary);
  if (patch.aiTranscript !== undefined) out.aiTranscript = textOrNull(patch.aiTranscript, MAX.transcript);
  if (patch.heardName !== undefined) out.heardName = clip(patch.heardName, MAX.name);
  if (patch.heardContact !== undefined) out.heardContact = clip(patch.heardContact, MAX.contact);
  if (patch.providerConversationId !== undefined) out.providerConversationId = textOrNull(patch.providerConversationId, MAX.summary);
  if (patch.answeredAt !== undefined) out.answeredAt = isoOrNull(patch.answeredAt);
  if (patch.durationSeconds !== undefined) out.durationSeconds = intOrNull(patch.durationSeconds);
  return out;
}

/* ───────────── Postgres ───────────── */

type Db = NodePgDatabase<typeof schema>;
let tablesReady: Promise<void> | null = null;

/** The call tables, created on first use and kept apart from the CMS bootstrap, like the chat's. */
function ensureCallTables(db: Db): Promise<void> {
  if (!tablesReady) {
    tablesReady = (async () => {
      await db.execute(sql`
        CREATE TABLE IF NOT EXISTS calls (
          id uuid PRIMARY KEY,
          token_hash char(64) NOT NULL UNIQUE,
          kind varchar(10) NOT NULL,
          status varchar(12) NOT NULL DEFAULT 'started',
          name text NOT NULL DEFAULT '',
          contact text NOT NULL DEFAULT '',
          email text NOT NULL DEFAULT '',
          page text NOT NULL DEFAULT '/',
          lead_id uuid,
          provider_conversation_id text,
          ai_topic text,
          ai_summary text,
          ai_transcript text,
          heard_name text NOT NULL DEFAULT '',
          heard_contact text NOT NULL DEFAULT '',
          voicemail_path text,
          voicemail_mime text,
          voicemail_seconds integer,
          created_at timestamptz NOT NULL DEFAULT now(),
          answered_at timestamptz,
          ended_at timestamptz,
          duration_seconds integer
        )
      `);
      // added after the table first shipped
      await db.execute(sql`ALTER TABLE calls ADD COLUMN IF NOT EXISTS heard_name text NOT NULL DEFAULT ''`);
      await db.execute(sql`ALTER TABLE calls ADD COLUMN IF NOT EXISTS heard_contact text NOT NULL DEFAULT ''`);
      await db.execute(sql`CREATE INDEX IF NOT EXISTS calls_created_idx ON calls (created_at)`);
      await db.execute(
        sql`CREATE UNIQUE INDEX IF NOT EXISTS calls_provider_conv_idx ON calls (provider_conversation_id) WHERE provider_conversation_id IS NOT NULL`,
      );
      await db.execute(sql`
        CREATE TABLE IF NOT EXISTS call_settings (
          key text PRIMARY KEY,
          value text NOT NULL,
          updated_at timestamptz NOT NULL DEFAULT now()
        )
      `);
      await db.execute(sql`
        CREATE TABLE IF NOT EXISTS push_subscriptions (
          endpoint text PRIMARY KEY,
          p256dh text NOT NULL,
          auth text NOT NULL,
          user_agent text NOT NULL DEFAULT '',
          created_at timestamptz NOT NULL DEFAULT now()
        )
      `);
    })().catch((err) => {
      tablesReady = null;
      throw err;
    });
  }
  return tablesReady;
}

async function readyDb(): Promise<Db | null> {
  const db = getDb();
  if (!db) return null;
  await ensureCallTables(db);
  return db;
}

function fromRow(r: typeof calls.$inferSelect): Call {
  return {
    id: r.id,
    kind: r.kind as CallKind,
    status: r.status as CallStatus,
    name: r.name,
    contact: r.contact,
    email: r.email,
    page: r.page,
    leadId: r.leadId,
    providerConversationId: r.providerConversationId,
    aiTopic: r.aiTopic,
    aiSummary: r.aiSummary,
    aiTranscript: r.aiTranscript,
    heardName: r.heardName,
    heardContact: r.heardContact,
    voicemailPath: r.voicemailPath,
    voicemailMime: r.voicemailMime,
    voicemailSeconds: r.voicemailSeconds,
    createdAt: toIso(r.createdAt),
    answeredAt: isoOrNull(r.answeredAt),
    endedAt: isoOrNull(r.endedAt),
    durationSeconds: r.durationSeconds,
  };
}

/** The clean patch in the shape drizzle wants: timestamps as Dates. */
function pgSet(set: CallPatch): Partial<typeof calls.$inferInsert> {
  const { answeredAt, ...rest } = set;
  return answeredAt === undefined ? rest : { ...rest, answeredAt: answeredAt === null ? null : new Date(answeredAt) };
}

/* ───────────── JSON file ───────────── */

interface LocalCall extends Call {
  tokenHash: string;
}
interface LocalData {
  calls: LocalCall[];
  pushSubs: PushSub[];
  settings: Partial<Record<CallSettingKey, string>>;
}

const localPath = () => path.join(process.cwd(), "data", "call-store.json");

async function readLocal(): Promise<LocalData> {
  try {
    const d = JSON.parse(await fs.readFile(localPath(), "utf8")) as Partial<LocalData>;
    return {
      calls: Array.isArray(d.calls) ? d.calls : [],
      pushSubs: Array.isArray(d.pushSubs) ? d.pushSubs : [],
      settings: d.settings && typeof d.settings === "object" ? d.settings : {},
    };
  } catch {
    return { calls: [], pushSubs: [], settings: {} };
  }
}

// one change at a time, so two requests can't overwrite each other's write
let queue: Promise<unknown> = Promise.resolve();
function withLocal<T>(fn: (d: LocalData) => T, write = false): Promise<T> {
  const run = queue.then(async () => {
    const d = await readLocal();
    const out = fn(d);
    if (write) {
      await fs.mkdir(path.dirname(localPath()), { recursive: true });
      await fs.writeFile(localPath(), JSON.stringify(d, null, 2), "utf8");
    }
    return out;
  });
  queue = run.catch(() => {});
  return run;
}

function pub(c: LocalCall): Call {
  const { tokenHash: _hash, ...call } = c;
  void _hash;
  // a record saved before these fields existed
  return { ...call, heardName: call.heardName ?? "", heardContact: call.heardContact ?? "" };
}

/* ───────────── calls ───────────── */

export async function createCall(input: {
  kind: CallKind;
  page: string;
  name: string;
  contact: string;
  email: string;
  providerConversationId?: string | null;
}): Promise<{ call: Call; token: string }> {
  if (!KINDS.includes(input.kind)) throw new Error(`unknown call kind: ${input.kind}`);
  const token = crypto.randomBytes(16).toString("hex");
  const tokenHash = hashToken(token);
  const id = crypto.randomUUID();
  const values = {
    kind: input.kind,
    page: clip(input.page || "/", MAX.page),
    name: clip(input.name, MAX.name),
    contact: clip(input.contact, MAX.contact),
    email: clip(input.email, MAX.email),
    providerConversationId: input.providerConversationId ? clip(input.providerConversationId, MAX.summary) : null,
  };
  const db = await readyDb();
  if (db) {
    const [row] = await db.insert(calls).values({ id, tokenHash, ...values }).returning();
    return { call: fromRow(row), token };
  }
  const local: LocalCall = {
    id,
    tokenHash,
    ...values,
    status: "started",
    leadId: null,
    aiTopic: null,
    aiSummary: null,
    aiTranscript: null,
    heardName: "",
    heardContact: "",
    voicemailPath: null,
    voicemailMime: null,
    voicemailSeconds: null,
    createdAt: new Date().toISOString(),
    answeredAt: null,
    endedAt: null,
    durationSeconds: null,
  };
  await withLocal((d) => d.calls.push(local), true);
  return { call: pub(local), token };
}

export async function findCallByToken(token: string): Promise<Call | null> {
  if (!TOKEN_RE.test(token)) return null;
  const tokenHash = hashToken(token);
  const db = await readyDb();
  if (db) {
    const [row] = await db.select().from(calls).where(eq(calls.tokenHash, tokenHash)).limit(1);
    return row ? fromRow(row) : null;
  }
  return withLocal((d) => {
    const c = d.calls.find((x) => x.tokenHash === tokenHash);
    return c ? pub(c) : null;
  });
}

export async function findCall(id: string): Promise<Call | null> {
  if (!isUuid(id)) return null;
  const db = await readyDb();
  if (db) {
    const [row] = await db.select().from(calls).where(eq(calls.id, id)).limit(1);
    return row ? fromRow(row) : null;
  }
  return withLocal((d) => {
    const c = d.calls.find((x) => x.id === id);
    return c ? pub(c) : null;
  });
}

export async function listCalls(limit = 100): Promise<Call[]> {
  const n = Math.min(Math.max(1, Math.floor(limit)), 500);
  const db = await readyDb();
  if (db) {
    const rows = await db.select().from(calls).orderBy(desc(calls.createdAt)).limit(n);
    return rows.map(fromRow);
  }
  return withLocal((d) => [...d.calls].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, n).map(pub));
}

/**
 * Calls of one kind still open that started before `before`, oldest first: their tab was killed
 * or their beacon lost, so nothing will end them but the sweep.
 */
export async function staleStartedCalls(before: Date, kind: CallKind, limit = 50): Promise<Call[]> {
  const n = Math.min(Math.max(1, Math.floor(limit)), 200);
  const db = await readyDb();
  if (db) {
    const rows = await db
      .select()
      .from(calls)
      .where(and(eq(calls.kind, kind), eq(calls.status, "started"), lt(calls.createdAt, before)))
      .orderBy(asc(calls.createdAt))
      .limit(n);
    return rows.map(fromRow);
  }
  const cutoff = before.toISOString();
  return withLocal((d) =>
    d.calls
      .filter((c) => c.kind === kind && c.status === "started" && c.createdAt < cutoff)
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
      .slice(0, n)
      .map(pub),
  );
}

/**
 * Live calls still open (ringing, answered, or waiting for a voice message) that started before
 * `before`, oldest first. The sweep closes the ones the live hub no longer holds (a restart).
 */
export async function staleLiveCalls(before: Date, limit = 50): Promise<Call[]> {
  const n = Math.min(Math.max(1, Math.floor(limit)), 200);
  const open: CallStatus[] = ["ringing", "answered", "unavailable"];
  const db = await readyDb();
  if (db) {
    const rows = await db
      .select()
      .from(calls)
      .where(and(eq(calls.kind, "live"), inArray(calls.status, open), lt(calls.createdAt, before)))
      .orderBy(asc(calls.createdAt))
      .limit(n);
    return rows.map(fromRow);
  }
  const cutoff = before.toISOString();
  return withLocal((d) =>
    d.calls
      .filter((c) => c.kind === "live" && open.includes(c.status) && c.createdAt < cutoff)
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
      .slice(0, n)
      .map(pub),
  );
}

/**
 * Ended assistant calls whose summary hasn't been fetched yet, from `since` on, newest first (a
 * pile of calls with nothing to fetch can't keep a new one waiting). An empty summary ("") means
 * the fetch is done and there was nothing to keep.
 */
export async function aiCallsAwaitingSummary(since: Date, limit = 5): Promise<Call[]> {
  const n = Math.min(Math.max(1, Math.floor(limit)), 50);
  const db = await readyDb();
  if (db) {
    const rows = await db
      .select()
      .from(calls)
      .where(
        and(
          eq(calls.kind, "ai"),
          eq(calls.status, "completed"),
          isNull(calls.aiSummary),
          isNotNull(calls.providerConversationId),
          gte(calls.createdAt, since),
        ),
      )
      .orderBy(desc(calls.createdAt))
      .limit(n);
    return rows.map(fromRow);
  }
  const from = since.toISOString();
  return withLocal((d) =>
    d.calls
      .filter((c) => c.kind === "ai" && c.status === "completed" && c.aiSummary === null && c.providerConversationId && c.createdAt >= from)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, n)
      .map(pub),
  );
}

/**
 * Moves a call to `to` only if its status is one of `from`, and stamps ended_at, in one step.
 * Returns null when the call had already moved on: a beacon sent twice ends the call once.
 */
export async function finishCall(id: string, from: CallStatus[], to: CallStatus, patch: CallPatch = {}): Promise<Call | null> {
  if (!isUuid(id) || !from.length) return null;
  const set = clean({ ...patch, status: to });
  const db = await readyDb();
  if (db) {
    const [row] = await db
      .update(calls)
      .set({ ...pgSet(set), endedAt: new Date() })
      .where(and(eq(calls.id, id), inArray(calls.status, from)))
      .returning();
    return row ? fromRow(row) : null;
  }
  return withLocal((d) => {
    const c = d.calls.find((x) => x.id === id);
    if (!c || !from.includes(c.status)) return null;
    Object.assign(c, set, { endedAt: new Date().toISOString() });
    return pub(c);
  }, true);
}

/**
 * The assistant's contact card on an open assistant call, only if it has none yet, in one step:
 * two cards sent at once save one. Null when the call isn't an open assistant call or already has
 * a number.
 */
/**
 * The assistant's card, on an open assistant call with no number yet. With `endedSince`, also on one
 * that ended since then: the call can end (its beacon) while the visitor is still sending the card.
 */
export async function setCallContact(
  id: string,
  who: { name: string; contact: string; email: string },
  opts: { endedSince?: Date } = {},
): Promise<Call | null> {
  if (!isUuid(id)) return null;
  const set = clean({ name: who.name, contact: who.contact, email: who.email });
  const since = opts.endedSince;
  const db = await readyDb();
  if (db) {
    const open = since
      ? or(eq(calls.status, "started"), and(eq(calls.status, "completed"), gte(calls.endedAt, since)))
      : eq(calls.status, "started");
    const [row] = await db
      .update(calls)
      .set(pgSet(set))
      .where(and(eq(calls.id, id), eq(calls.kind, "ai"), open, eq(calls.contact, "")))
      .returning();
    return row ? fromRow(row) : null;
  }
  return withLocal((d) => {
    const c = d.calls.find((x) => x.id === id);
    const justEnded = since && c?.status === "completed" && c.endedAt !== null && Date.parse(c.endedAt) >= since.getTime();
    if (!c || c.kind !== "ai" || (c.status !== "started" && !justEnded) || c.contact !== "") return null;
    Object.assign(c, set);
    return pub(c);
  }, true);
}

export async function updateCall(id: string, patch: CallPatch): Promise<Call | null> {
  if (!isUuid(id)) return null;
  const set = clean(patch);
  const db = await readyDb();
  if (db) {
    if (!Object.keys(set).length) return findCall(id);
    const [row] = await db.update(calls).set(pgSet(set)).where(eq(calls.id, id)).returning();
    return row ? fromRow(row) : null;
  }
  return withLocal((d) => {
    const c = d.calls.find((x) => x.id === id);
    if (!c) return null;
    Object.assign(c, set);
    return pub(c);
  }, true);
}

/* ───────────── settings ───────────── */

const SETTING_KEYS: readonly CallSettingKey[] = ["ai_enabled", "owner_available"];

/** Both switches; anything unset or unknown is off. */
export async function getCallSettings(): Promise<CallSettings> {
  const db = await readyDb();
  let values: Partial<Record<CallSettingKey, string>>;
  if (db) {
    const rows = await db.select().from(callSettings).where(inArray(callSettings.key, [...SETTING_KEYS]));
    values = Object.fromEntries(rows.map((r) => [r.key, r.value]));
  } else {
    values = await withLocal((d) => ({ ...d.settings }));
  }
  return { aiEnabled: values.ai_enabled === "on", ownerAvailable: values.owner_available === "on" };
}

export async function setCallSetting(key: CallSettingKey, on: boolean): Promise<void> {
  if (!SETTING_KEYS.includes(key)) throw new Error(`unknown call setting: ${key}`);
  const value = on ? "on" : "off";
  const db = await readyDb();
  if (db) {
    await db
      .insert(callSettings)
      .values({ key, value })
      .onConflictDoUpdate({ target: callSettings.key, set: { value, updatedAt: new Date() } });
    return;
  }
  await withLocal((d) => {
    d.settings[key] = value;
  }, true);
}

/* ───────────── push subscriptions ───────────── */

export async function savePushSub(sub: Omit<PushSub, "createdAt">): Promise<void> {
  const row = {
    endpoint: clip(sub.endpoint, MAX.endpoint),
    p256dh: clip(sub.p256dh, MAX.key),
    auth: clip(sub.auth, MAX.key),
    userAgent: clip(sub.userAgent, MAX.ua),
  };
  const db = await readyDb();
  if (db) {
    await db
      .insert(pushSubscriptions)
      .values(row)
      .onConflictDoUpdate({ target: pushSubscriptions.endpoint, set: { p256dh: row.p256dh, auth: row.auth, userAgent: row.userAgent } });
    return;
  }
  await withLocal((d) => {
    const existing = d.pushSubs.find((s) => s.endpoint === row.endpoint);
    if (existing) Object.assign(existing, row);
    else d.pushSubs.push({ ...row, createdAt: new Date().toISOString() });
  }, true);
}

export async function listPushSubs(): Promise<PushSub[]> {
  const db = await readyDb();
  if (db) {
    const rows = await db.select().from(pushSubscriptions);
    return rows.map((r) => ({ endpoint: r.endpoint, p256dh: r.p256dh, auth: r.auth, userAgent: r.userAgent, createdAt: toIso(r.createdAt) }));
  }
  return withLocal((d) => d.pushSubs.map((s) => ({ ...s })));
}

export async function deletePushSub(endpoint: string): Promise<void> {
  const db = await readyDb();
  if (db) {
    await db.delete(pushSubscriptions).where(eq(pushSubscriptions.endpoint, endpoint));
    return;
  }
  await withLocal((d) => {
    d.pushSubs = d.pushSubs.filter((s) => s.endpoint !== endpoint);
  }, true);
}

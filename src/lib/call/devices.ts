import crypto from "crypto";
import fs from "fs/promises";
import path from "path";
import { eq, sql } from "drizzle-orm";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import { getDb } from "@/db";
import * as schema from "@/db/schema";
import { appDevices } from "@/db/schema";

/**
 * Mohamed's paired phones (the calls app). Each holds a random 32-byte token; only its sha256 is
 * stored. Postgres when DATABASE_URL is set, otherwise a JSON file next to the call store.
 */

export interface AppDevice {
  id: string;
  name: string;
  fcmToken: string;
  createdAt: string;
  lastSeenAt: string;
}

export const MAX_DEVICES = 5;

const MAX = { name: 60, fcm: 512 };
const TOKEN_RE = /^[0-9a-f]{64}$/;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const hashToken = (token: string) => crypto.createHash("sha256").update(token).digest("hex");
const cleanName = (s: string) => s.trim().slice(0, MAX.name);
const cleanFcm = (s: string) => s.slice(0, MAX.fcm);
const toIso = (d: Date | string) => (d instanceof Date ? d : new Date(d)).toISOString();

/* ───────────── Postgres ───────────── */

type Db = NodePgDatabase<typeof schema>;
let tableReady: Promise<void> | null = null;

function ensureTable(db: Db): Promise<void> {
  if (!tableReady) {
    tableReady = (async () => {
      await db.execute(sql`
        CREATE TABLE IF NOT EXISTS app_devices (
          id uuid PRIMARY KEY,
          name text NOT NULL,
          token_hash char(64) NOT NULL UNIQUE,
          fcm_token text NOT NULL,
          created_at timestamptz NOT NULL DEFAULT now(),
          last_seen_at timestamptz NOT NULL DEFAULT now()
        )
      `);
    })().catch((err) => {
      tableReady = null;
      throw err;
    });
  }
  return tableReady;
}

async function readyDb(): Promise<Db | null> {
  const db = getDb();
  if (!db) return null;
  await ensureTable(db);
  return db;
}

function fromRow(r: typeof appDevices.$inferSelect): AppDevice {
  return { id: r.id, name: r.name, fcmToken: r.fcmToken, createdAt: toIso(r.createdAt), lastSeenAt: toIso(r.lastSeenAt) };
}

/* ───────────── JSON file ───────────── */

interface LocalDevice extends AppDevice {
  tokenHash: string;
}

const localPath = () => path.join(process.cwd(), "data", "call-devices.json");

async function readLocal(): Promise<LocalDevice[]> {
  try {
    const d = JSON.parse(await fs.readFile(localPath(), "utf8")) as { devices?: unknown };
    return Array.isArray(d.devices) ? (d.devices as LocalDevice[]) : [];
  } catch {
    return [];
  }
}

// one change at a time, so two requests can't overwrite each other's write
let queue: Promise<unknown> = Promise.resolve();
function withLocal<T>(fn: (d: { devices: LocalDevice[] }) => T, write = false): Promise<T> {
  const run = queue.then(async () => {
    const d = { devices: await readLocal() };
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

const pub = (d: LocalDevice): AppDevice => ({ id: d.id, name: d.name, fcmToken: d.fcmToken, createdAt: d.createdAt, lastSeenAt: d.lastSeenAt });

/* ───────────── API ───────────── */

/** Pairs a phone. A phone that pairs again (same FCM token) replaces its old entry. */
export async function createDevice(input: { name: string; fcmToken: string }): Promise<{ device: AppDevice; token: string } | "too_many"> {
  const token = crypto.randomBytes(32).toString("hex");
  const now = new Date().toISOString();
  const device: AppDevice = { id: crypto.randomUUID(), name: cleanName(input.name), fcmToken: cleanFcm(input.fcmToken), createdAt: now, lastSeenAt: now };
  const tokenHash = hashToken(token);

  const db = await readyDb();
  if (db) {
    const done = await db.transaction(async (tx) => {
      await tx.delete(appDevices).where(eq(appDevices.fcmToken, device.fcmToken));
      const [{ n }] = await tx.select({ n: sql<number>`count(*)::int` }).from(appDevices);
      if (n >= MAX_DEVICES) return false;
      await tx.insert(appDevices).values({ id: device.id, name: device.name, tokenHash, fcmToken: device.fcmToken });
      return true;
    });
    return done ? { device, token } : "too_many";
  }
  const done = await withLocal((d) => {
    const others = d.devices.filter((x) => x.fcmToken !== device.fcmToken);
    if (others.length >= MAX_DEVICES) return false;
    d.devices = [...others, { ...device, tokenHash }];
    return true;
  }, true);
  return done ? { device, token } : "too_many";
}

export async function findDeviceByToken(token: string): Promise<AppDevice | null> {
  if (typeof token !== "string" || !TOKEN_RE.test(token)) return null;
  const tokenHash = hashToken(token);
  const db = await readyDb();
  if (db) {
    const [row] = await db.select().from(appDevices).where(eq(appDevices.tokenHash, tokenHash)).limit(1);
    return row ? fromRow(row) : null;
  }
  return withLocal((d) => {
    const found = d.devices.find((x) => x.tokenHash === tokenHash);
    return found ? pub(found) : null;
  });
}

export async function listDevices(): Promise<AppDevice[]> {
  const db = await readyDb();
  if (db) return (await db.select().from(appDevices).orderBy(appDevices.createdAt)).map(fromRow);
  return withLocal((d) => d.devices.map(pub));
}

export async function updateDevice(id: string, patch: { name?: string; fcmToken?: string; seen?: boolean }): Promise<AppDevice | null> {
  if (!UUID_RE.test(id)) return null;
  const set: { name?: string; fcmToken?: string; lastSeenAt?: Date } = {};
  if (patch.name !== undefined) set.name = cleanName(patch.name);
  if (patch.fcmToken !== undefined) set.fcmToken = cleanFcm(patch.fcmToken);
  if (patch.seen) set.lastSeenAt = new Date();

  const db = await readyDb();
  if (db) {
    if (Object.keys(set).length === 0) {
      const [row] = await db.select().from(appDevices).where(eq(appDevices.id, id)).limit(1);
      return row ? fromRow(row) : null;
    }
    const [row] = await db.update(appDevices).set(set).where(eq(appDevices.id, id)).returning();
    return row ? fromRow(row) : null;
  }
  return withLocal((d) => {
    const found = d.devices.find((x) => x.id === id);
    if (!found) return null;
    if (set.name !== undefined) found.name = set.name;
    if (set.fcmToken !== undefined) found.fcmToken = set.fcmToken;
    if (set.lastSeenAt) found.lastSeenAt = set.lastSeenAt.toISOString();
    return pub(found);
  }, true);
}

export async function deleteDevice(id: string): Promise<boolean> {
  if (!UUID_RE.test(id)) return false;
  const db = await readyDb();
  if (db) {
    const rows = await db.delete(appDevices).where(eq(appDevices.id, id)).returning({ id: appDevices.id });
    return rows.length > 0;
  }
  return withLocal((d) => {
    const before = d.devices.length;
    d.devices = d.devices.filter((x) => x.id !== id);
    return d.devices.length < before;
  }, true);
}

/** FCM said this token is gone: the phone was uninstalled or reset. */
export async function deleteDeviceByFcmToken(fcmToken: string): Promise<void> {
  const db = await readyDb();
  if (db) {
    await db.delete(appDevices).where(eq(appDevices.fcmToken, fcmToken));
    return;
  }
  await withLocal((d) => {
    d.devices = d.devices.filter((x) => x.fcmToken !== fcmToken);
  }, true);
}

import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

let poolInstance: Pool | null = null;
let dbInstance: NodePgDatabase<typeof schema> | null = null;

export function isPostgresConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL?.trim());
}

export function getDb(): NodePgDatabase<typeof schema> | null {
  const url = process.env.DATABASE_URL?.trim();
  if (!url) return null;
  if (!dbInstance) {
    poolInstance = new Pool({
      connectionString: url,
      max: 10,
      idleTimeoutMillis: 30_000,
    });
    dbInstance = drizzle(poolInstance, { schema });
  }
  return dbInstance;
}

export async function pingDatabase(): Promise<{
  configured: boolean;
  ok: boolean;
  latencyMs: number | null;
}> {
  if (!isPostgresConfigured()) {
    return { configured: false, ok: true, latencyMs: null };
  }
  getDb();
  if (!poolInstance) {
    return { configured: true, ok: false, latencyMs: null };
  }
  const started = Date.now();
  try {
    await poolInstance.query("SELECT 1");
    return { configured: true, ok: true, latencyMs: Date.now() - started };
  } catch {
    return { configured: true, ok: false, latencyMs: Date.now() - started };
  }
}

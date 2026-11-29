import { NextResponse } from "next/server";
import { pingDatabase } from "@/db";
import { ensureDbBootstrapped } from "@/db/bootstrap";
import { getActiveStorageDriver } from "@/lib/cms/repository";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await ensureDbBootstrapped();
  } catch {
    // Reported below by pingDatabase()
  }
  const db = await pingDatabase();
  const driver = getActiveStorageDriver();
  const healthy = !db.configured || db.ok;

  return NextResponse.json(
    {
      status: healthy ? "ok" : "degraded",
      service: "7lol-online-web",
      storageDriver: driver,
      database: db,
      timestamp: new Date().toISOString(),
    },
    { status: healthy ? 200 : 503 },
  );
}

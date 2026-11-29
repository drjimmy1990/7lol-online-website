import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/cms/auth";
import { listLeads } from "@/lib/cms/repository";

export async function GET(request: Request) {
  const denied = await requireAdmin(request);
  if (denied) return denied;
  const leads = await listLeads();
  return NextResponse.json({ leads });
}

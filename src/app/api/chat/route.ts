import { NextResponse } from "next/server";

// The chat widget asks here, at run time, whether the assistant is connected. Not yet: it isn't,
// so the widget sends questions to /api/ask.
export const dynamic = "force-dynamic";

export function GET() {
  return NextResponse.json({ live: false }, { headers: { "Cache-Control": "no-store" } });
}

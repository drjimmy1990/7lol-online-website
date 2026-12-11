import { NextResponse } from "next/server";
import {
  adminConfigProblem,
  createSessionToken,
  getSessionCookieOptions,
  verifyAdminPassword,
} from "@/lib/cms/auth";
import { loginSchema } from "@/lib/cms/validators";
import { clientIp, rateLimiter } from "@/lib/rate-limit";
import { readJsonBody } from "@/lib/request-body";

// 10 tries per address per 10 minutes. No cap across addresses, so nobody can lock the admin out.
const limited = rateLimiter({ windowMs: 10 * 60 * 1000, perIp: 10 });

export async function POST(request: Request) {
  const problem = adminConfigProblem();
  if (problem) {
    console.error(`[Admin] login refused: ${problem}`);
    return NextResponse.json({ error: "The admin isn't set up on this server yet." }, { status: 503 });
  }
  if (limited(clientIp(request))) {
    return NextResponse.json({ error: "Too many attempts. Try again in a few minutes." }, { status: 429 });
  }

  const body = await readJsonBody(request, 4 * 1024);
  if (!body.ok) return NextResponse.json({ error: "Invalid request" }, { status: body.status });
  const parsed = loginSchema.safeParse(body.value);
  if (!parsed.success) {
    return NextResponse.json({ error: "Password is required" }, { status: 400 });
  }
  if (!verifyAdminPassword(parsed.data.password)) {
    return NextResponse.json({ error: "Invalid credentials" }, { status: 401 });
  }

  const token = createSessionToken();
  const res = NextResponse.json({ ok: true });
  res.cookies.set({ ...getSessionCookieOptions(request), value: token });
  return res;
}

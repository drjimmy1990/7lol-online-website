import crypto from "crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";

export const ADMIN_COOKIE_NAME = "7lol_admin_session";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

function getSessionSecret(): string {
  return process.env.SESSION_SECRET?.trim() || "dev-only-7lol-session-secret-change-in-prod";
}

function getExpectedPassword(): string {
  return process.env.ADMIN_PASSWORD?.trim() || "7lol-admin-2026";
}

function getExpectedApiKey(): string | null {
  return process.env.ADMIN_API_KEY?.trim() || null;
}

export function isUsingDefaultDevPassword(): boolean {
  return !process.env.ADMIN_PASSWORD?.trim();
}

function safeCompare(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function signPayload(payload: string): string {
  return crypto.createHmac("sha256", getSessionSecret()).update(payload).digest("hex");
}

export function createSessionToken(): string {
  const exp = Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS;
  const payload = `admin:${exp}`;
  const sig = signPayload(payload);
  return Buffer.from(`${payload}:${sig}`, "utf8").toString("base64url");
}

export function verifySessionToken(token: string | undefined): boolean {
  if (!token) return false;
  try {
    const decoded = Buffer.from(token, "base64url").toString("utf8");
    const parts = decoded.split(":");
    if (parts.length !== 3) return false;
    const [role, expStr, sig] = parts;
    if (role !== "admin") return false;
    const exp = Number(expStr);
    if (!Number.isFinite(exp) || exp < Math.floor(Date.now() / 1000)) return false;
    const expectedSig = signPayload(`${role}:${expStr}`);
    return safeCompare(sig, expectedSig);
  } catch {
    return false;
  }
}

export function verifyAdminPassword(password: string): boolean {
  return safeCompare(password, getExpectedPassword());
}

export async function isAdminAuthenticated(request?: Request): Promise<boolean> {
  // 1. Check API key header (for n8n / Content Studio automated publishing)
  if (request) {
    const expectedKey = getExpectedApiKey();
    const headerKey =
      request.headers.get("x-api-key")?.trim() ||
      request.headers.get("authorization")?.replace(/^Bearer\s+/i, "").trim();
    if (expectedKey && headerKey && safeCompare(headerKey, expectedKey)) {
      return true;
    }
  }

  // 2. Check signed HttpOnly cookie
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  return verifySessionToken(token);
}

export async function requireAdmin(request?: Request): Promise<NextResponse | null> {
  const ok = await isAdminAuthenticated(request);
  if (!ok) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  return null;
}

export function getSessionCookieOptions(request?: Request) {
  const forwardedProto = request?.headers.get("x-forwarded-proto");
  const isHttps =
    process.env.COOKIE_SECURE === "true" ||
    forwardedProto === "https" ||
    (request?.url.startsWith("https://") ?? false);

  return {
    name: ADMIN_COOKIE_NAME,
    httpOnly: true,
    sameSite: "lax" as const,
    secure: isHttps,
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  };
}

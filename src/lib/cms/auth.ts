import crypto from "crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";

export const ADMIN_COOKIE_NAME = "7lol_admin_session";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

// The dev fallbacks below are in the repo, so production never uses them: there the admin stays
// closed until the server has its own password and secret.
const DEV_SESSION_SECRET = "dev-only-7lol-session-secret-change-in-prod";
const DEV_PASSWORD = "7lol-admin-2026";
const MIN_SECRET_LENGTH = 32;
const MIN_PASSWORD_LENGTH = 12;

const isProduction = () => process.env.NODE_ENV === "production";

/** An env value, or "" while it is unset or still the .env.example placeholder. */
function configured(name: string): string {
  const value = process.env[name]?.trim() ?? "";
  return value.startsWith("change-this") ? "" : value;
}

/**
 * Why the admin can't open, or null when it can. Production needs SESSION_SECRET (32+ characters)
 * and ADMIN_PASSWORD (12+); development falls back to the defaults.
 */
export function adminConfigProblem(): string | null {
  if (!isProduction()) return null;
  if (configured("SESSION_SECRET").length < MIN_SECRET_LENGTH) {
    return `SESSION_SECRET must be set on the server (${MIN_SECRET_LENGTH}+ characters).`;
  }
  if (configured("ADMIN_PASSWORD").length < MIN_PASSWORD_LENGTH) {
    return `ADMIN_PASSWORD must be set on the server (${MIN_PASSWORD_LENGTH}+ characters).`;
  }
  return null;
}

function getSessionSecret(): string {
  return configured("SESSION_SECRET") || DEV_SESSION_SECRET;
}

function getExpectedPassword(): string {
  return configured("ADMIN_PASSWORD") || DEV_PASSWORD;
}

function getExpectedApiKey(): string | null {
  return configured("ADMIN_API_KEY") || null;
}

/** True only in development without ADMIN_PASSWORD: the login page then shows the dev password. */
export function isUsingDefaultDevPassword(): boolean {
  return !isProduction() && !configured("ADMIN_PASSWORD");
}

function safeCompare(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

// The signature covers the password too, so changing ADMIN_PASSWORD signs every session out.
function signPayload(payload: string): string {
  const passwordTag = crypto.createHash("sha256").update(getExpectedPassword()).digest("hex");
  return crypto
    .createHmac("sha256", getSessionSecret())
    .update(`${payload}\n${passwordTag}`)
    .digest("hex");
}

export function createSessionToken(): string {
  const exp = Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS;
  const payload = `admin:${exp}`;
  const sig = signPayload(payload);
  return Buffer.from(`${payload}:${sig}`, "utf8").toString("base64url");
}

export function verifySessionToken(token: string | undefined): boolean {
  if (!token || adminConfigProblem()) return false;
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
  if (adminConfigProblem()) return false;
  return safeCompare(password, getExpectedPassword());
}

/** How the request proved it's the admin: an API key (n8n), the session cookie, or not at all. */
async function adminAuthMethod(request?: Request): Promise<"key" | "cookie" | null> {
  // 1. API key header (for n8n / Content Studio automated publishing)
  if (request) {
    const expectedKey = getExpectedApiKey();
    const headerKey =
      request.headers.get("x-api-key")?.trim() ||
      request.headers.get("authorization")?.replace(/^Bearer\s+/i, "").trim();
    if (expectedKey && headerKey && safeCompare(headerKey, expectedKey)) {
      return "key";
    }
  }

  // 2. Signed HttpOnly cookie
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  return verifySessionToken(token) ? "cookie" : null;
}

export async function isAdminAuthenticated(request?: Request): Promise<boolean> {
  return (await adminAuthMethod(request)) !== null;
}

/**
 * A change sent from another site. The cookie is SameSite=Lax, which already keeps it off
 * cross-site POSTs; this also turns away other origins on the same site (a subdomain, say).
 */
function isCrossOriginChange(request: Request): boolean {
  const method = request.method.toUpperCase();
  if (method === "GET" || method === "HEAD" || method === "OPTIONS") return false;
  if (request.headers.get("sec-fetch-site") === "cross-site") return true;
  const origin = request.headers.get("origin");
  if (!origin) return false;
  const host = request.headers.get("x-forwarded-host") || request.headers.get("host");
  try {
    return new URL(origin).host !== host;
  } catch {
    return true; // "null" and other opaque origins
  }
}

export async function requireAdmin(request?: Request): Promise<NextResponse | null> {
  const method = await adminAuthMethod(request);
  if (!method) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (method === "cookie" && request && isCrossOriginChange(request)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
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

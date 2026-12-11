// npx tsx scripts/test-security.ts
import assert from "node:assert/strict";
import crypto from "node:crypto";
import {
  adminConfigProblem,
  createSessionToken,
  isUsingDefaultDevPassword,
  verifyAdminPassword,
  verifySessionToken,
} from "../src/lib/cms/auth";
import { leadCreateSchema, loginSchema, postPatchSchema } from "../src/lib/cms/validators";
import { readBodyText, readJsonBody } from "../src/lib/request-body";

const env = process.env as Record<string, string | undefined>;
function setEnv(vars: Record<string, string | undefined>) {
  for (const [k, v] of Object.entries(vars)) {
    if (v === undefined) delete env[k];
    else env[k] = v;
  }
}

/** A cookie value signed the old way, with the secret that used to be committed in the repo. */
function forgedWithOldDefault(): string {
  const payload = `admin:${Math.floor(Date.now() / 1000) + 3600}`;
  const sig = crypto.createHmac("sha256", "dev-only-7lol-session-secret-change-in-prod").update(payload).digest("hex");
  return Buffer.from(`${payload}:${sig}`).toString("base64url");
}

async function main() {
  // production without a password or secret: the admin stays closed
  setEnv({ NODE_ENV: "production", ADMIN_PASSWORD: undefined, SESSION_SECRET: undefined });
  assert.ok(adminConfigProblem(), "closed without env");
  assert.equal(verifyAdminPassword("7lol-admin-2026"), false, "the dev password doesn't open production");
  assert.equal(verifySessionToken(forgedWithOldDefault()), false, "a cookie forged with the old default secret fails");
  assert.equal(verifySessionToken(createSessionToken()), false, "no session verifies while closed");
  assert.equal(isUsingDefaultDevPassword(), false, "production never shows the dev password");

  // the .env.example placeholders count as unset
  setEnv({ ADMIN_PASSWORD: "change-this-strong-admin-password", SESSION_SECRET: "change-this-64-char-random-hmac-session-secret" });
  assert.ok(adminConfigProblem(), "placeholders keep it closed");

  // too short
  setEnv({ ADMIN_PASSWORD: "short", SESSION_SECRET: "x".repeat(40) });
  assert.match(adminConfigProblem() ?? "", /ADMIN_PASSWORD/);
  setEnv({ ADMIN_PASSWORD: "a-long-enough-password", SESSION_SECRET: "too-short" });
  assert.match(adminConfigProblem() ?? "", /SESSION_SECRET/);

  // properly set
  setEnv({ ADMIN_PASSWORD: "a-long-enough-password", SESSION_SECRET: "s".repeat(64) });
  assert.equal(adminConfigProblem(), null, "open with real values");
  assert.equal(verifyAdminPassword("a-long-enough-password"), true);
  assert.equal(verifyAdminPassword("wrong-password-here"), false);
  const token = createSessionToken();
  assert.equal(verifySessionToken(token), true, "a fresh session verifies");
  assert.equal(verifySessionToken(forgedWithOldDefault()), false, "the old forged cookie still fails");
  setEnv({ ADMIN_PASSWORD: "a-new-long-password!" });
  assert.equal(verifySessionToken(token), false, "changing the password signs sessions out");

  // development keeps the defaults
  setEnv({ NODE_ENV: "development", ADMIN_PASSWORD: undefined, SESSION_SECRET: undefined });
  assert.equal(adminConfigProblem(), null);
  assert.equal(verifyAdminPassword("7lol-admin-2026"), true, "dev password works in development");
  assert.equal(isUsingDefaultDevPassword(), true);

  // validators
  assert.equal(loginSchema.safeParse({ password: "x".repeat(257) }).success, false, "password capped");
  const lead = { track: "t", sector: "s", timeline: "now", name: "Ali", contact: "01012345678" };
  assert.equal(leadCreateSchema.safeParse({ ...lead, features: Array(31).fill("a") }).success, false, "31 features refused");
  assert.equal(leadCreateSchema.safeParse({ ...lead, features: ["x".repeat(121)] }).success, false, "long feature refused");
  assert.equal(leadCreateSchema.safeParse({ ...lead, features: ["dashboard", "whatsapp"] }).success, true);
  for (const bad of ["javascript:alert(1)//.mp4", "data:text/html,x", "//evil.example/x.mp4", "/\\evil.example"]) {
    assert.equal(postPatchSchema.safeParse({ videoUrl: bad }).success, false, `videoUrl ${bad} refused`);
    assert.equal(postPatchSchema.safeParse({ coverImageUrl: bad }).success, false, `coverImageUrl ${bad} refused`);
  }
  for (const good of ["/api/uploads/2026/12/a.webp", "https://www.youtube.com/watch?v=dQw4w9WgXcQ", null]) {
    assert.equal(postPatchSchema.safeParse({ videoUrl: good, coverImageUrl: good }).success, true, `${good} allowed`);
  }

  // body cap
  const post = (body: string, headers: Record<string, string> = {}) =>
    new Request("http://x/", { method: "POST", body, headers });
  assert.deepEqual(await readJsonBody(post('{"a":1}'), 100), { ok: true, value: { a: 1 } });
  assert.deepEqual(await readJsonBody(post("x".repeat(101)), 100), { ok: false, status: 413 }, "over the cap");
  assert.deepEqual(await readJsonBody(post("not json"), 100), { ok: false, status: 400 });
  assert.deepEqual(await readBodyText(post("hi", { "content-length": "999999" }), 100), { ok: false, status: 413 }, "declared size alone is enough");
  const streamed = new Request("http://x/", {
    method: "POST",
    body: new ReadableStream({
      start(c) {
        for (let i = 0; i < 50; i++) c.enqueue(new Uint8Array(1024));
        c.close();
      },
    }),
    // @ts-expect-error Node needs this for a streamed body
    duplex: "half",
  });
  assert.deepEqual(await readBodyText(streamed, 16 * 1024), { ok: false, status: 413 }, "a streamed body without a length stops at the cap");
  assert.deepEqual(await readBodyText(post("مرحبا"), 100), { ok: true, value: "مرحبا" }, "utf-8 survives");

  console.log("security: all passed");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

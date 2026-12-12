// npx tsx scripts/test-error-label.ts
// A failed query's message carries its parameters: a visitor's name, number and email. Logs get
// the error's kind and code only.
import assert from "node:assert/strict";
import { DrizzleQueryError } from "drizzle-orm/errors";
import { errorLabel } from "../src/lib/error-label";

const pg = Object.assign(new Error("terminating connection due to administrator command"), { code: "57P01" });
const failed = new DrizzleQueryError("insert into \"calls\" (\"name\", \"contact\", \"email\") values ($1, $2, $3)", ["أحمد", "+201012345678", "a@b.co"], pg);
assert.ok(String(failed).includes("+201012345678"), "the raw error does carry the number");

const label = errorLabel(failed);
assert.equal(label, "DrizzleQueryError (57P01)");
for (const secret of ["أحمد", "+201012345678", "a@b.co", "insert"]) assert.ok(!label.includes(secret), `no ${secret}`);

assert.equal(errorLabel(Object.assign(new Error("no space left on device, open '/app/data/x'"), { code: "ENOSPC" })), "Error (ENOSPC)");
assert.equal(errorLabel(new TypeError("Cannot read properties of undefined")), "TypeError");
assert.equal(errorLabel("+201012345678"), "string");

console.log("error label: all checks passed");

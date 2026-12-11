// npx tsx scripts/test-contact-format.ts
import assert from "node:assert/strict";
import { normalizeEmail, normalizePhone } from "../src/lib/contact-format";

const phone = (raw: string, want: string) => assert.deepEqual(normalizePhone(raw), { phone: want }, raw);
const fails = (raw: string, error: "format" | "country") => assert.deepEqual(normalizePhone(raw), { error }, raw);

phone("01012345678", "+201012345678");
phone("+20 101 234 5678", "+201012345678");
phone("٠١٠١٢٣٤٥٦٧٨", "+201012345678");
phone("(010) 1234-5678", "+201012345678");
phone("00201512345678", "+201512345678");
phone("201112345678", "+201112345678");
phone("+966 50 123 4567", "+966501234567");
phone("00971501234567", "+971501234567");
phone("+۹۷۱۵۰۱۲۳۴۵۶۷", "+971501234567");
fails("0501234567", "country");
fails("501234567", "country");
fails("01312345678", "format");
fails("12345", "format");
fails("", "format");
fails("+44 7700 900123", "format");

assert.equal(normalizeEmail(" A@B.co "), "a@b.co");
assert.equal(normalizeEmail("a@b"), null);
assert.equal(normalizeEmail(""), "");
assert.equal(normalizeEmail("   "), "");

console.log("contact-format: all passed");

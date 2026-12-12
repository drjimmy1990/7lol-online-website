// Adds Web Push (VAPID) keys to an env file, once, without printing them.
//   node scripts/vapid-keys.mjs .env.local      (locally)
//   node scripts/vapid-keys.mjs .env            (on the server)
import fs from "node:fs";
import webpush from "web-push";

const file = process.argv[2];
if (!file) {
  console.error("usage: node scripts/vapid-keys.mjs <env file>");
  process.exit(1);
}

const text = fs.existsSync(file) ? fs.readFileSync(file, "utf8") : "";
const has = (name) => new RegExp(`^${name}=["']?[^"'\\s]+`, "m").test(text);

if (has("VAPID_PUBLIC_KEY") && has("VAPID_PRIVATE_KEY")) {
  console.log("already set");
  process.exit(0);
}

const { publicKey, privateKey } = webpush.generateVAPIDKeys();
// drop empty placeholders, then append the real values
const kept = text
  .split(/\r?\n/)
  .filter((line) => !/^VAPID_(PUBLIC_KEY|PRIVATE_KEY)=["']?["']?\s*$/.test(line))
  .join("\n")
  .replace(/\n*$/, "\n");
const subject = has("VAPID_SUBJECT") ? "" : 'VAPID_SUBJECT="mailto:hello@7lol.online"\n';
fs.writeFileSync(file, `${kept}VAPID_PUBLIC_KEY="${publicKey}"\nVAPID_PRIVATE_KEY="${privateKey}"\n${subject}`, { mode: 0o600 });
console.log(`VAPID keys added to ${file}`);

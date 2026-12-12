// npx tsx scripts/test-call-assets.ts
// The assistant's audio worklets are served from public/elevenlabs/ (so the CSP needs no blob:
// scripts). The SDK registers them under a hash of their code, so they must be the installed
// package's own files, byte for byte: after updating @elevenlabs/client, copy them again.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const root = path.join(__dirname, "..");
const pkg = JSON.parse(fs.readFileSync(path.join(root, "node_modules/@elevenlabs/client/package.json"), "utf8")) as { version: string };
const declared = (JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8")) as { dependencies: Record<string, string> }).dependencies[
  "@elevenlabs/client"
];
assert.equal(declared, pkg.version, "the SDK is pinned to the installed version");

for (const name of ["rawAudioProcessor.js", "audioConcatProcessor.js"]) {
  const ours = fs.readFileSync(path.join(root, "public/elevenlabs", name));
  const theirs = fs.readFileSync(path.join(root, "node_modules/@elevenlabs/client/worklets", name));
  assert.ok(ours.equals(theirs), `public/elevenlabs/${name} is the installed SDK's own file`);
}

// MIT: the package's notice travels with the copied files
assert.ok(
  fs.readFileSync(path.join(root, "public/elevenlabs/LICENSE")).equals(fs.readFileSync(path.join(root, "node_modules/@elevenlabs/client/LICENSE"))),
  "public/elevenlabs/LICENSE is the package's",
);

// the sheet points at exactly these paths
const sheet = fs.readFileSync(path.join(root, "src/components/call/call-sheet.tsx"), "utf8");
assert.ok(sheet.includes('"/elevenlabs/rawAudioProcessor.js"') && sheet.includes('"/elevenlabs/audioConcatProcessor.js"'), "the sheet uses them");
console.log(`call assets: the worklets match @elevenlabs/client ${pkg.version}`);

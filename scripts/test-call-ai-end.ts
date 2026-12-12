/** How the call sheet takes the end of an assistant call (the SDK's onDisconnect). */
import assert from "node:assert/strict";
import { aiEnd } from "../src/components/call/ai-end";

const base = { closed: false, connected: true, cardOpen: false, filled: false };
const user = { reason: "user" };
const agent = { reason: "agent" };
const dropped = { reason: "error", message: "network", context: { type: "network" } };
const capped = { reason: "error", message: "max", context: { type: "max_duration_exceeded" } };

// the sheet was closed: nothing more to show
assert.equal(aiEnd({ ...base, closed: true }, agent), "closed");
// never got through: the assistant is away
assert.equal(aiEnd({ ...base, connected: false }, user), "away");
assert.equal(aiEnd({ ...base, connected: false }, capped), "away");
// an ordinary end: thanks
assert.equal(aiEnd(base, agent), "done");
assert.equal(aiEnd(base, user), "done");
// the 4 minutes ran out: an ordinary end, not «المساعد واقف»
assert.equal(aiEnd(base, capped), "done");
// dropped: away, unless the visitor already left a number
assert.equal(aiEnd(base, dropped), "away");
assert.equal(aiEnd({ ...base, filled: true }, dropped), "done");
// the card was open when it ended (whatever the reason): it stays for the visitor to finish
assert.equal(aiEnd({ ...base, cardOpen: true }, agent), "keep-card");
assert.equal(aiEnd({ ...base, cardOpen: true }, capped), "keep-card");
assert.equal(aiEnd({ ...base, cardOpen: true }, dropped), "keep-card");
assert.equal(aiEnd({ ...base, cardOpen: true, closed: true }, agent), "closed");

console.log("call ai end: all checks passed");

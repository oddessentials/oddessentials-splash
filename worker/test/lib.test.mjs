import { test } from "node:test";
import assert from "node:assert/strict";
import { normalize, validate, isSpam, allowedOrigin, wantsJson, makeRef, cutoffIso, notificationEmail, confirmationEmail, errorPage, MIN_FILL_MS } from "../src/lib.js";

const env = { TO_EMAIL: "hello@oddessentials.ai", FROM_NOTIFY: "Odd Essentials <inquiries@oddessentials.ai>", FROM_CONFIRM: "Peter M. Palles <hello@oddessentials.ai>" };
const good = { name: " Ada Lovelace ", email: "Ada@Example.com ", company: "Analytical\r\nEngines", message: "We want agents that do not burn our budget.", website: "", t: "" };

test("normalize trims, lowercases email and flattens single-line fields", () => {
  const d = normalize(good);
  assert.equal(d.name, "Ada Lovelace");
  assert.equal(d.email, "ada@example.com");
  assert.equal(d.company, "Analytical Engines");
});

test("normalize treats missing and non-string fields as empty", () => {
  assert.deepEqual(normalize({ name: 5 }), { name: "", email: "", company: "", message: "", website: "", t: "" });
});

test("validate accepts a complete note", () => {
  assert.equal(validate(normalize(good)), null);
});

test("validate rejects each missing or malformed field", () => {
  const base = normalize(good);
  assert.match(validate({ ...base, name: "" }), /name/);
  assert.match(validate({ ...base, email: "ada@" }), /email/);
  assert.match(validate({ ...base, message: "hi" }), /more/);
  assert.match(validate({ ...base, message: "x".repeat(5001) }), /too long/);
  assert.match(validate({ ...base, company: "x".repeat(201) }), /company/);
});

test("isSpam catches the honeypot and too-fast submissions", () => {
  const now = 1_800_000_000_000;
  assert.equal(isSpam({ website: "http://spam", t: "" }, now), true);
  assert.equal(isSpam({ website: "", t: String(now - MIN_FILL_MS + 1) }, now), true);
  assert.equal(isSpam({ website: "", t: "not-a-number" }, now), true);
  assert.equal(isSpam({ website: "", t: String(now - MIN_FILL_MS) }, now), false);
  assert.equal(isSpam({ website: "", t: "" }, now), false);
});

test("allowedOrigin matches only listed origins exactly", () => {
  const list = "https://oddessentials.ai, https://www.oddessentials.ai";
  assert.equal(allowedOrigin("https://oddessentials.ai", list), true);
  assert.equal(allowedOrigin("https://www.oddessentials.ai", list), true);
  assert.equal(allowedOrigin("https://evil.oddessentials.ai.example", list), false);
  assert.equal(allowedOrigin("", list), false);
});

test("wantsJson reads the Accept header", () => {
  assert.equal(wantsJson("application/json"), true);
  assert.equal(wantsJson("text/html,application/xhtml+xml"), false);
  assert.equal(wantsJson(null), false);
});

test("makeRef is deterministic for given bytes and avoids ambiguous characters", () => {
  assert.equal(makeRef([0, 1, 2, 30, 31, 255, 7, 8]), "OE-ABC9AHHJ");
  assert.doesNotMatch(makeRef(Array.from({ length: 64 }, (_, i) => i * 4)).slice(3), /[01ILO]/);
});

test("cutoffIso subtracts whole days", () => {
  assert.equal(cutoffIso(Date.UTC(2026, 11, 31), 90), "2026-10-02T00:00:00.000Z");
});

test("notification email replies to the sender and keeps the subject on one line", () => {
  const m = notificationEmail(normalize(good), "OE-TEST", env);
  assert.equal(m.reply_to, "ada@example.com");
  assert.deepEqual(m.to, ["hello@oddessentials.ai"]);
  assert.equal(m.subject, "Inquiry from Ada Lovelace (Analytical Engines)");
  assert.match(m.text, /Reference: OE-TEST/);
});

test("confirmation email never echoes the message", () => {
  const m = confirmationEmail(normalize(good), env);
  assert.deepEqual(m.to, ["ada@example.com"]);
  assert.doesNotMatch(m.text, /budget/);
});

test("errorPage escapes HTML", () => {
  assert.doesNotMatch(errorPage("<script>", "https://x/?a=\"b\""), /<script>|"b"/);
});

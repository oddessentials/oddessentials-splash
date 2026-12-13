export const MAX_BODY_BYTES = 16 * 1024;
export const MIN_FILL_MS = 3000;
export const RATE_LIMIT_PER_HOUR = 5;
export const RETENTION_DAYS = 90;

const LIMITS = { name: 200, email: 254, company: 200, message: 5000 };
const EMAIL_RE = /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]{2,}$/;
const REF_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

const clean = v => (typeof v === "string" ? v : "").replace(/\r\n?/g, "\n").trim();
const oneLine = v => v.replace(/[\r\n]+/g, " ").trim();

export function normalize(fields) {
  return {
    name: oneLine(clean(fields.name)),
    email: oneLine(clean(fields.email)).toLowerCase(),
    company: oneLine(clean(fields.company)),
    message: clean(fields.message),
    website: clean(fields.website),
    t: clean(fields.t),
  };
}

export function validate(d) {
  if (!d.name) return "Please enter your name.";
  if (d.name.length > LIMITS.name) return "Your name is too long.";
  if (!EMAIL_RE.test(d.email) || d.email.length > LIMITS.email) return "Please enter a valid email address.";
  if (d.company.length > LIMITS.company) return "The company name is too long.";
  if (d.message.length < 10) return "Please tell Peter a little more about what you are trying to get done.";
  if (d.message.length > LIMITS.message) return "Your message is too long.";
  return null;
}

export function isSpam(d, now) {
  if (d.website) return true;
  if (!d.t) return false;
  const started = Number(d.t);
  return !Number.isFinite(started) || now - started < MIN_FILL_MS;
}

export function allowedOrigin(origin, list) {
  return list.split(",").map(s => s.trim()).filter(Boolean).includes(origin);
}

export function wantsJson(accept) {
  return /application\/json/i.test(accept || "");
}

export function makeRef(bytes) {
  let code = "";
  for (const b of bytes) code += REF_ALPHABET[b % REF_ALPHABET.length];
  return `OE-${code}`;
}

export function cutoffIso(now, days) {
  return new Date(now - days * 86400000).toISOString();
}

export function notificationEmail(d, ref, env) {
  const who = d.company ? `${d.name} (${d.company})` : d.name;
  return {
    from: env.FROM_NOTIFY,
    to: [env.TO_EMAIL],
    reply_to: d.email,
    subject: oneLine(`Inquiry from ${who}`).slice(0, 200),
    text: [`Name: ${d.name}`, `Email: ${d.email}`, `Company: ${d.company || "—"}`, `Reference: ${ref}`, "", d.message].join("\n"),
  };
}

export function confirmationEmail(d, env) {
  return {
    from: env.FROM_CONFIRM,
    to: [d.email],
    reply_to: env.TO_EMAIL,
    subject: "Your note to Odd Essentials",
    text: [`Hello ${d.name},`, "", "Thank you for your note. It has reached me directly, and I will reply personally.", "", "Peter M. Palles", "Odd Essentials", "https://oddessentials.ai"].join("\n"),
  };
}

export function errorPage(message, backUrl) {
  const esc = s => s.replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Your note was not sent — Odd Essentials</title><style>body{margin:0;font:18px/1.7 system-ui,sans-serif;color:#26262b;display:grid;place-items:center;min-height:100vh;padding:24px}main{max-width:34rem}h1{font-size:2rem;line-height:1.1;color:#0b0b0c;margin:0 0 .6em}a{color:#0b0b0c}</style></head><body><main><h1>Your note was not sent.</h1><p>${esc(message)}</p><p><a href="${esc(backUrl)}">Go back to the form</a> or write to hello@oddessentials.ai.</p></main></body></html>`;
}

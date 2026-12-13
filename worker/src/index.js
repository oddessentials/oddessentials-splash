import { MAX_BODY_BYTES, RATE_LIMIT_PER_HOUR, RETENTION_DAYS, normalize, validate, isSpam, allowedOrigin, wantsJson, makeRef, cutoffIso, notificationEmail, confirmationEmail, errorPage } from "./lib.js";

const BACK = "https://oddessentials.ai/advisory/#contact";

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname !== "/inquiry") return new Response("Not found", { status: 404 });

    const origin = request.headers.get("Origin") || "";
    const cors = allowedOrigin(origin, env.ALLOWED_ORIGINS) ? { "Access-Control-Allow-Origin": origin, Vary: "Origin" } : {};

    if (request.method === "OPTIONS") {
      if (!cors["Access-Control-Allow-Origin"]) return new Response(null, { status: 403 });
      return new Response(null, { status: 204, headers: { ...cors, "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Allow-Headers": "Content-Type, Accept", "Access-Control-Max-Age": "86400" } });
    }
    if (request.method !== "POST") return new Response("Method not allowed", { status: 405, headers: { Allow: "POST, OPTIONS" } });

    const json = wantsJson(request.headers.get("Accept"));
    const reply = (status, error) => json
      ? new Response(JSON.stringify(error ? { ok: false, error } : { ok: true }), { status, headers: { ...cors, "Content-Type": "application/json" } })
      : error
        ? new Response(errorPage(error, BACK), { status, headers: { "Content-Type": "text/html; charset=utf-8" } })
        : Response.redirect(env.THANKS_URL, 303);

    if (!cors["Access-Control-Allow-Origin"]) return reply(403, "This form only accepts notes sent from oddessentials.ai.");
    if (Number(request.headers.get("Content-Length") || 0) > MAX_BODY_BYTES) return reply(413, "Your message is too long.");

    let fields;
    try {
      fields = Object.fromEntries(await request.formData());
    } catch {
      return reply(400, "The form could not be read. Please try again.");
    }
    const d = normalize(fields);
    if (isSpam(d, Date.now())) return reply(200);
    const problem = validate(d);
    if (problem) return reply(400, problem);

    const ip = request.headers.get("CF-Connecting-IP") || "";
    const ipHash = ip ? await sha256Hex(`${env.IP_SALT}:${ip}`) : null;
    if (ipHash) {
      const row = await env.DB.prepare("SELECT COUNT(*) AS n FROM inquiries WHERE ip_hash = ?1 AND created_at > ?2").bind(ipHash, cutoffIso(Date.now(), 1 / 24)).first();
      if (row && row.n >= RATE_LIMIT_PER_HOUR) return reply(429, "Too many notes from this connection. Please try again later.");
    }

    const ref = makeRef(crypto.getRandomValues(new Uint8Array(8)));
    await env.DB.prepare("INSERT INTO inquiries (id, created_at, name, email, company, message, status, ip_hash, user_agent) VALUES (?1, ?2, ?3, ?4, ?5, ?6, 'received', ?7, ?8)")
      .bind(ref, new Date().toISOString(), d.name, d.email, d.company, d.message, ipHash, (request.headers.get("User-Agent") || "").slice(0, 300))
      .run();

    ctx.waitUntil(notify(env, d, ref));
    return reply(200);
  },

  async scheduled(event, env) {
    await env.DB.prepare("DELETE FROM inquiries WHERE created_at < ?1").bind(cutoffIso(Date.now(), RETENTION_DAYS)).run();
  },
};

async function notify(env, d, ref) {
  if (!env.RESEND_API_KEY) {
    await setStatus(env, ref, "pending_notification");
    return;
  }
  const sent = await send(env, notificationEmail(d, ref, env), `${ref}-notify`);
  if (sent) await send(env, confirmationEmail(d, env), `${ref}-confirm`);
  await setStatus(env, ref, sent ? "notified" : "notification_failed");
}

async function send(env, payload, key) {
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, "Content-Type": "application/json", "Idempotency-Key": key },
      body: JSON.stringify(payload),
    });
    if (!res.ok) console.error("Resend error", res.status, await res.text());
    return res.ok;
  } catch (err) {
    console.error("Resend request failed", err);
    return false;
  }
}

function setStatus(env, ref, status) {
  return env.DB.prepare("UPDATE inquiries SET status = ?1 WHERE id = ?2").bind(status, ref).run();
}

async function sha256Hex(input) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(input));
  return [...new Uint8Array(digest)].map(b => b.toString(16).padStart(2, "0")).join("");
}

/**
 * Cloudflare Pages Function: Incubation Application handler
 * Route: POST /incubate-submit
 *
 * Order of operations (persist-first):
 *   1. Origin allowlist + payload size cap
 *   2. Parse + honeypot + server-side validation
 *   3. Turnstile verification
 *   4. Rate limit (per IP hash, via D1)
 *   5. INSERT into D1  ← the submission is durable from here
 *   6. Resend: internal notification + applicant receipt (no payload echo)
 *      Email failure → status 'notification_failed'; never loses the row,
 *      never reports failure to the applicant.
 *
 * Bindings/vars (wrangler.toml): DB (D1), TO_EMAIL, FROM_EMAIL
 * Secrets: RESEND_API_KEY, TURNSTILE_SECRET_KEY
 * Local dev (.dev.vars): ENVIRONMENT=dev → Turnstile test secret, no real email
 */

const MAX_BODY_BYTES = 64 * 1024;
const MAX_FIELD_CHARS = 5000;
const RATE_LIMIT_PER_HOUR = 5;
const HONEYPOT_NAME = 'company_url';
const IP_SALT = 'oe-incubation-2026'; // privacy salt for stored IP hashes, not a secret
const TURNSTILE_TEST_SECRET = '1x0000000000000000000000000000000AA'; // always passes (dev only)

const ALLOWED_ORIGINS = [
  'https://oddessentials.ai',
  'https://www.oddessentials.ai',
];

const REQUIRED_FIELDS = ['name', 'email', 'summary', 'lane'];
const VALID_LANES = [
  'ai-ready-presence', 'ai-native-product', 'ai-agent-workflow',
  'structured-data', 'research-strategy', 'ai-slop', 'ai-alchemy', 'ai-911', 'not-sure',
];
// /ai-911/ requests carry a self-reported severity; only these values may
// reach the notification subject line, where they sort the inbox.
const SEVERITIES = ['p0', 'p1', 'p2', 'p3'];

export async function onRequestPost(context) {
  const { request, env } = context;
  const isDev = env.ENVIRONMENT === 'dev';

  const origin = request.headers.get('Origin') || '';
  if (!originAllowed(origin, isDev)) {
    return json({ ok: false, error: 'Origin not allowed' }, 403, origin, isDev);
  }

  const contentLength = parseInt(request.headers.get('Content-Length') || '0', 10);
  if (contentLength > MAX_BODY_BYTES) {
    return json({ ok: false, error: 'Payload too large' }, 413, origin, isDev);
  }

  let data;
  try {
    data = await parseBody(request);
  } catch {
    return json({ ok: false, error: 'Malformed request body' }, 400, origin, isDev);
  }

  // Honeypot: pretend success, never store content
  if (data[HONEYPOT_NAME]) {
    return json({ ok: true, ref: fakeRef() }, 200, origin, isDev);
  }

  const validationError = validate(data);
  if (validationError) {
    return json({ ok: false, error: validationError }, 400, origin, isDev);
  }

  // Turnstile
  const clientIp = request.headers.get('CF-Connecting-IP') || '';
  let turnstileStatus = 'verified';
  const secret = env.TURNSTILE_SECRET_KEY || (isDev ? TURNSTILE_TEST_SECRET : null);
  if (secret) {
    const token = data['cf-turnstile-response'] || '';
    const verified = await verifyTurnstile(secret, token, clientIp);
    if (!verified) {
      return json({ ok: false, error: 'Verification failed. Please try again.' }, 403, origin, isDev);
    }
  } else {
    // Secret not configured yet: accept but mark for audit (honeypot + rate limit still apply)
    turnstileStatus = 'unverified';
  }

  // Rate limit
  const ipHash = clientIp ? await sha256Hex(IP_SALT + clientIp) : null;
  if (ipHash) {
    const oneHourAgo = new Date(Date.now() - 3600_000).toISOString();
    const { count } = await env.DB
      .prepare('SELECT COUNT(*) AS count FROM submissions WHERE ip_hash = ?1 AND created_at > ?2')
      .bind(ipHash, oneHourAgo)
      .first();
    if (count >= RATE_LIMIT_PER_HOUR) {
      return json({ ok: false, error: 'Too many submissions. Please try again later.' }, 429, origin, isDev);
    }
  }

  // Persist FIRST
  const ref = makeRef();
  const createdAt = new Date().toISOString();
  const cleanPayload = sanitizePayload(data);

  await env.DB
    .prepare(`INSERT INTO submissions (id, created_at, name, email, lane, summary, payload, status, turnstile, ip_hash, user_agent)
              VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, 'received', ?8, ?9, ?10)`)
    .bind(
      ref, createdAt,
      String(data.name).slice(0, 200),
      String(data.email).slice(0, 200),
      String(data.lane),
      String(data.summary).slice(0, 500),
      JSON.stringify(cleanPayload),
      turnstileStatus,
      ipHash,
      (request.headers.get('User-Agent') || '').slice(0, 300),
    )
    .run();

  // Notify SECOND — failure downgrades status, never the response
  let notified = false;
  if (env.RESEND_API_KEY) {
    const internalOk = await sendInternalNotification(env, ref, createdAt, cleanPayload);
    const receiptOk = await sendApplicantReceipt(env, ref, cleanPayload);
    notified = internalOk && receiptOk;
    if (!notified) {
      await env.DB
        .prepare(`UPDATE submissions SET status = 'notification_failed' WHERE id = ?1`)
        .bind(ref)
        .run();
    }
  } else if (!isDev) {
    await env.DB
      .prepare(`UPDATE submissions SET status = 'notification_failed' WHERE id = ?1`)
      .bind(ref)
      .run();
  }

  return json({ ok: true, ref }, 200, origin, isDev);
}

export async function onRequestOptions(context) {
  const origin = context.request.headers.get('Origin') || '';
  const isDev = context.env.ENVIRONMENT === 'dev';
  if (!originAllowed(origin, isDev)) return new Response(null, { status: 403 });
  return new Response(null, {
    status: 204,
    headers: {
      ...corsHeaders(origin, isDev),
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
      'Access-Control-Max-Age': '86400',
    },
  });
}

// ── helpers ──────────────────────────────────────────────────────────

function originAllowed(origin, isDev) {
  if (!origin) return true; // same-origin POSTs may omit Origin
  if (ALLOWED_ORIGINS.includes(origin)) return true;
  if (/^https:\/\/[a-z0-9-]+\.oddessentials-splash\.pages\.dev$/.test(origin)) return true; // preview deploys
  if (isDev && /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) return true;
  return false;
}

function corsHeaders(origin, isDev) {
  return originAllowed(origin, isDev) && origin
    ? { 'Access-Control-Allow-Origin': origin, 'Vary': 'Origin' }
    : {};
}

function json(body, status, origin, isDev) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'no-store',
      ...corsHeaders(origin, isDev),
    },
  });
}

async function parseBody(request) {
  const contentType = request.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    const text = await request.text();
    if (text.length > MAX_BODY_BYTES) throw new Error('too large');
    return JSON.parse(text);
  }
  const formData = await request.formData();
  const data = {};
  for (const [key, value] of formData.entries()) data[key] = value;
  return data;
}

function validate(data) {
  for (const field of REQUIRED_FIELDS) {
    if (!data[field] || String(data[field]).trim() === '') {
      return `Missing required field: ${field}`;
    }
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(data.email))) {
    return 'Invalid email format';
  }
  if (!VALID_LANES.includes(String(data.lane))) {
    return 'Invalid lane value';
  }
  for (const [key, value] of Object.entries(data)) {
    if (typeof value === 'string' && value.length > MAX_FIELD_CHARS) {
      return `Field too long: ${key}`;
    }
  }
  return null;
}

function sanitizePayload(data) {
  const clean = {};
  for (const [key, value] of Object.entries(data)) {
    if (key === HONEYPOT_NAME || key === 'cf-turnstile-response' || key.startsWith('_')) continue;
    clean[key] = typeof value === 'string' ? value : JSON.stringify(value);
  }
  return clean;
}

function severityTag(payload) {
  const sev = String(payload.severity || '');
  return SEVERITIES.includes(sev) ? `[AI 911 ${sev.toUpperCase()}] ` : '';
}

function makeRef() {
  const bytes = new Uint8Array(5);
  crypto.getRandomValues(bytes);
  const alphabet = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // no 0/O/1/I/L
  let code = '';
  for (const b of bytes) code += alphabet[b % alphabet.length];
  return `OE-${code}`;
}

function fakeRef() {
  return makeRef(); // indistinguishable from a real one
}

async function sha256Hex(input) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(input));
  return [...new Uint8Array(digest)].map(b => b.toString(16).padStart(2, '0')).join('');
}

async function verifyTurnstile(secret, token, ip) {
  if (!token) return false;
  try {
    const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ secret, response: token, remoteip: ip || undefined }),
    });
    const outcome = await res.json();
    return outcome.success === true;
  } catch {
    return false;
  }
}

async function sendResend(env, payload) {
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${env.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });
    if (!res.ok) console.error('Resend error', res.status, await res.text());
    return res.ok;
  } catch (err) {
    console.error('Resend fetch failed', err);
    return false;
  }
}

function sendInternalNotification(env, ref, createdAt, payload) {
  const lines = Object.entries(payload).map(([k, v]) => `${k}: ${v}`);
  const from = env.FROM_EMAIL || 'incubation@oddessentials.ai';
  const to = env.TO_EMAIL || 'hello@oddessentials.ai';
  return sendResend(env, {
    from: `Incubation <${from}>`,
    to,
    reply_to: payload.email || undefined,
    subject: `${severityTag(payload)}Incubation Application ${ref} — ${payload.name} (${payload.lane})`,
    text: [
      `Reference: ${ref}`,
      `Submitted: ${createdAt}`,
      `From: ${payload.name} <${payload.email}>`,
      `Lane: ${payload.lane}`,
      `Summary: ${payload.summary}`,
      '',
      '--- Full submission ---',
      ...lines,
    ].join('\n'),
    html: `
      <h2>Incubation Application <code>${escapeHtml(ref)}</code></h2>
      <p><strong>From:</strong> ${escapeHtml(payload.name)} &lt;${escapeHtml(payload.email)}&gt;</p>
      <p><strong>Lane:</strong> ${escapeHtml(payload.lane)}</p>
      <p><strong>One-line:</strong> ${escapeHtml(payload.summary)}</p>
      <hr>
      <pre style="white-space: pre-wrap; font-family: ui-monospace, monospace; font-size: 13px;">${escapeHtml(lines.join('\n'))}</pre>
      <p style="color:#666;font-size:12px;">oddessentials.ai — ${escapeHtml(createdAt)}</p>
    `,
  });
}

function sendApplicantReceipt(env, ref, payload) {
  // Receipt only: reference ID + what happens next. No payload echo —
  // submissions may contain confidential business ideas.
  const from = env.FROM_EMAIL || 'incubation@oddessentials.ai';
  return sendResend(env, {
    from: `Odd Essentials <${from}>`,
    to: payload.email,
    subject: `Application received — ${ref}`,
    text: [
      `Hi ${payload.name},`,
      '',
      `We received your incubation application. Your reference ID is ${ref}.`,
      '',
      'What happens next:',
      '- Every serious application is reviewed manually.',
      '- You will hear back within 5-10 business days with one of: a scoped incubation conversation, a paid discovery sprint, a readiness-prep recommendation, or a polite pass.',
      '- If we need clarification, we will reply from this address.',
      '',
      'We did not include a copy of your answers in this email. Your submission is stored privately and reviewed only by Odd Essentials.',
      '',
      '— Odd Essentials',
      'https://oddessentials.ai',
    ].join('\n'),
  });
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * POST /vote-submit — Cloudflare Pages Function for the /vote/ page.
 *
 * Deliberately tiny: no database. Each vote is emailed to the lab via
 * Resend; GA4 (fired client-side) is the real tally. Spam is discouraged
 * passively, never blocked loudly:
 *   1. Origin allowlist + small payload cap
 *   2. Honeypot field (bots fill it; we answer ok and drop it)
 *   3. One email per IP hash per hour, remembered in the edge cache
 *      (per-colo and best-effort — good enough for a poll)
 * Every outcome returns ok, so a spammer learns nothing from the response.
 */

const MAX_BODY_BYTES = 2 * 1024;
const IP_SALT = 'oe-vote-2026'; // privacy salt for the dedupe key, not a secret
const DEDUPE_SECONDS = 60 * 60;

const ALLOWED_ORIGINS = [
  'https://oddessentials.ai',
  'https://www.oddessentials.ai',
];

const CHOICES = {
  slop: 'From slop to solid. (/ai-slop/)',
  alchemy: 'Shit into gold. (/ai-alchemy/)',
  '911': 'When AI breaks, we run toward it. (/ai-911/)',
};
const SOURCES = ['x', 'youtube', 'facebook', 'instagram', 'linkedin', 'direct'];

export async function onRequestPost(context) {
  const { request, env } = context;
  const isDev = env.ENVIRONMENT === 'dev';
  const origin = request.headers.get('Origin') || '';
  if (!originAllowed(origin, isDev)) return reply(request, null);

  let data;
  try {
    data = await readBody(request);
  } catch {
    return reply(request, null);
  }

  const choice = String(data.choice || '');
  if (!Object.hasOwn(CHOICES, choice)) return reply(request, null);
  if (data.website) return reply(request, choice); // honeypot

  const source = SOURCES.includes(String(data.src)) ? String(data.src) : 'direct';
  const clientIp = request.headers.get('CF-Connecting-IP') || '';

  if (clientIp && await seenRecently(clientIp)) return reply(request, choice);

  if (env.RESEND_API_KEY) {
    const from = env.FROM_EMAIL || 'incubation@oddessentials.ai';
    const to = env.TO_EMAIL || 'hello@oddessentials.ai';
    const country = request.headers.get('CF-IPCountry') || '??';
    context.waitUntil(sendResend(env, {
      from: `Vote <${from}>`,
      to,
      subject: `Vote: ${CHOICES[choice]} — via ${source}`,
      text: [
        `Choice:  ${CHOICES[choice]}`,
        `Source:  ${source}`,
        `Country: ${country}`,
        `At:      ${new Date().toISOString()}`,
      ].join('\n'),
    }));
  }

  return reply(request, choice);
}

async function readBody(request) {
  const text = await request.text();
  if (text.length > MAX_BODY_BYTES) throw new Error('too large');
  const type = request.headers.get('Content-Type') || '';
  if (type.includes('application/json')) return JSON.parse(text);
  return Object.fromEntries(new URLSearchParams(text));
}

// JS clients get JSON; a no-JS form post is bounced back to the page.
function reply(request, choice) {
  const type = request.headers.get('Content-Type') || '';
  if (type.includes('application/json')) {
    return new Response(JSON.stringify({ ok: true }), {
      headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
    });
  }
  const to = choice ? `/vote/?voted=${encodeURIComponent(choice)}` : '/vote/';
  return new Response(null, { status: 303, headers: { Location: to } });
}

async function seenRecently(ip) {
  try {
    const key = new Request(`https://vote-dedupe.invalid/${await sha256Hex(IP_SALT + ip)}`);
    const cache = caches.default;
    if (await cache.match(key)) return true;
    await cache.put(key, new Response('1', { headers: { 'Cache-Control': `max-age=${DEDUPE_SECONDS}` } }));
    return false;
  } catch {
    return false; // no cache (local dev): let it through
  }
}

function originAllowed(origin, isDev) {
  if (!origin) return true; // same-origin POSTs may omit Origin
  if (ALLOWED_ORIGINS.includes(origin)) return true;
  if (/^https:\/\/[a-z0-9-]+\.oddessentials-splash\.pages\.dev$/.test(origin)) return true; // preview deploys
  if (isDev && /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) return true;
  return false;
}

async function sha256Hex(input) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(input));
  return [...new Uint8Array(digest)].map(b => b.toString(16).padStart(2, '0')).join('');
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

/**
 * Cloudflare Pages Function: Incubation Application handler
 *
 * Route: /incubate-submit  (or configure as you like)
 *
 * Setup:
 *   1. wrangler login + have a Pages project
 *   2. Set secret: wrangler secret put RESEND_API_KEY   (or via dashboard)
 *   3. (Optional) wrangler secret put DISCORD_WEBHOOK_URL
 *   4. In your form JS, set FORM_ENDPOINT to the deployed URL, e.g.
 *      'https://oddessentials.ai/incubate-submit'
 *
 * Deploy notes:
 *   - Your current CI does `wrangler pages publish dist`
 *   - For Functions you typically want the functions folder included.
 *     Change the publish step to publish from project root or use:
 *       wrangler pages deploy . --project-name=oddessentials-splash --branch=main
 *     (or keep dist + functions/ at root and adjust).
 *   - Test locally: npx wrangler pages dev .
 *
 * Uses Resend (https://resend.com) — excellent free tier + great deliverability.
 * Falls back gracefully.
 */

export async function onRequestPost(context) {
  const { request, env } = context;

  try {
    const contentType = request.headers.get('content-type') || '';
    let data = {};

    if (contentType.includes('application/json')) {
      data = await request.json();
    } else {
      const formData = await request.formData();
      for (const [key, value] of formData.entries()) {
        data[key] = value;
      }
    }

    // Honeypot
    if (data.company_url || data._honeypot_filled) {
      // Pretend success to bots
      return new Response(JSON.stringify({ ok: true, spam: true }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Basic required validation (hardening)
    const requiredFields = ['name', 'email', 'summary', 'lane'];
    for (const field of requiredFields) {
      const val = data[field];
      if (!val || String(val).trim() === '') {
        return new Response(JSON.stringify({ ok: false, error: `Missing required field: ${field}` }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' }
        });
      }
    }
    // Basic email format check
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(data.email))) {
      return new Response(JSON.stringify({ ok: false, error: 'Invalid email format' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    const name = data.name || 'Unknown';
    const email = data.email || '';
    const lane = data.lane || data['Which best describes...'] || 'unspecified';
    const summary = data.summary || data['What are you trying to build...'] || '';

    // Build a clean readable email body (text + simple html)
    const lines = Object.entries(data)
      .filter(([k]) => !k.startsWith('_') && k !== 'company_url')
      .map(([k, v]) => `${k}: ${typeof v === 'string' ? v : JSON.stringify(v)}`);

    const textBody = [
      `Incubation Application from ${name} <${email}>`,
      `Lane: ${lane}`,
      `Summary: ${summary}`,
      '',
      '--- Full details ---',
      ...lines,
      '',
      `Submitted: ${new Date().toISOString()}`,
      `Source: oddessentials.ai incubation form`
    ].join('\n');

    const htmlBody = `
      <h2>Incubation Application</h2>
      <p><strong>From:</strong> ${escapeHtml(name)} &lt;${escapeHtml(email)}&gt;</p>
      <p><strong>Lane:</strong> ${escapeHtml(lane)}</p>
      <p><strong>One-line:</strong> ${escapeHtml(summary)}</p>
      <hr>
      <pre style="white-space: pre-wrap; font-family: ui-monospace, monospace; font-size: 13px;">${escapeHtml(lines.join('\n'))}</pre>
      <p style="color:#666;font-size:12px;">oddessentials.ai — ${new Date().toISOString()}</p>
    `;

    let emailSent = false;

    // === Send via Resend (preferred) ===
    if (env.RESEND_API_KEY) {
      const fromAddr = env.FROM_EMAIL || 'incubation@oddessentials.ai';
      const toAddr = env.TO_EMAIL || 'hello@oddessentials.ai';
      const resendPayload = {
        from: `Incubation <${fromAddr}>`, // set FROM_EMAIL secret + verify domain in Resend (or use onboarding@resend.dev for testing)
        to: toAddr,
        reply_to: email || undefined,
        subject: `Incubation Application — ${name} (${lane})`,
        text: textBody,
        html: htmlBody,
      };

      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${env.RESEND_API_KEY}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(resendPayload)
      });

      if (res.ok) {
        emailSent = true;
      } else {
        console.error('Resend error', await res.text());
      }
    }

    // === Optional Discord notification (reuses your existing pattern) ===
    if (env.DISCORD_WEBHOOK_URL) {
      try {
        const discordMsg = {
          content: `📥 **New Incubation Application**\n**${name}** (${email})\nLane: ${lane}\n${summary}\n\n<${'https://oddessentials.ai'}>`
        };
        await fetch(env.DISCORD_WEBHOOK_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(discordMsg)
        });
      } catch (e) {
        console.error('Discord notify failed', e);
      }
    }

    // Always return success to the client (even if email had issues — you can check logs)
    return new Response(JSON.stringify({
      ok: true,
      emailSent,
      message: emailSent ? 'Submitted' : 'Submitted (email delivery pending manual review)'
    }), {
      status: 200,
      headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' }
    });

  } catch (err) {
    console.error('incubate-submit error', err);
    return new Response(JSON.stringify({ ok: false, error: 'Internal error' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// Also allow OPTIONS for CORS preflight if calling cross-origin during testing
export async function onRequestOptions() {
  return new Response(null, {
    status: 204,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type'
    }
  });
}

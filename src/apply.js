/**
 * /apply — Incubation Application wizard
 *
 * Progressive enhancement over real HTML: without JS every question is
 * visible, crawlable markup. With JS the form becomes a 6-step wizard with
 * lane branching, inline validation, localStorage drafts, Turnstile, and
 * fetch submission to /incubate-submit (Cloudflare Pages Function → D1).
 */

import './apply.css';

const ENDPOINT = '/incubate-submit';
const DRAFT_KEY = 'oe_incubation_draft_v2';
const DRAFT_MAX_AGE_MS = 1000 * 60 * 60 * 24 * 14; // 14 days
const HONEYPOT_NAME = 'company_url';
const TURNSTILE_TEST_SITEKEY = '1x00000000000000000000AA'; // always passes (localhost only)

const form = document.getElementById('applyForm');
const steps = [...form.querySelectorAll('.step')];
const btnBack = document.getElementById('btnBack');
const btnNext = document.getElementById('btnNext');
const btnSubmit = document.getElementById('btnSubmit');
const progressWrap = document.getElementById('wizardProgress');
const progressText = document.getElementById('progressText');
const progressFill = document.getElementById('progressFill');

const STEP_TITLES = {
  start: 'Start',
  snapshot: 'Fit snapshot',
  problem: 'Problem & proof',
  readiness: 'AI & workflow readiness',
  delivery: 'Delivery realities',
  review: 'Review',
};

let current = 0;
let turnstileWidgetId = null;
const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// ── Analytics ─────────────────────────────────────────────────

function track(eventName, params = {}) {
  try {
    if (typeof window.gtag === 'function') {
      window.gtag('event', eventName, { ...params, form: 'incubation', form_version: '2.0' });
    }
  } catch { /* analytics must never break the form */ }
}

// ── Branching ─────────────────────────────────────────────────

function currentLane() {
  const checked = form.querySelector('input[name="lane"]:checked');
  return checked ? checked.value : null;
}

function applyBranching() {
  const lane = currentLane();
  form.querySelectorAll('.branch').forEach(branch => {
    const lanes = (branch.dataset.lanes || '').split(/\s+/);
    const visible = lane !== null && lanes.includes(lane);
    branch.hidden = !visible;
  });
}

function presetLane() {
  if (currentLane()) return null;
  const wanted = new URLSearchParams(window.location.search).get('lane');
  if (!wanted) return null;
  const radio = [...form.querySelectorAll('input[name="lane"]')].find(r => r.value === wanted);
  if (!radio) return null;
  radio.checked = true;
  applyBranching();
  return wanted;
}

function isFieldVisible(el) {
  return !el.closest('.branch[hidden]');
}

// ── Validation ────────────────────────────────────────────────

function fieldLabelText(el) {
  const container = el.closest('.field');
  const label = container && container.querySelector('label, legend');
  if (!label) return el.name || 'field';
  const clone = label.cloneNode(true);
  clone.querySelectorAll('.req, .opt').forEach(n => n.remove());
  return clone.textContent.replace(/\s+/g, ' ').trim();
}

function setFieldError(el, message) {
  const container = el.closest('.field');
  const errorEl = container && container.querySelector('.field-error');
  if (message) {
    el.setAttribute('aria-invalid', 'true');
    if (errorEl) {
      errorEl.textContent = message;
      errorEl.hidden = false;
      if (!errorEl.id) errorEl.id = `err-${el.id || el.name}`;
      el.setAttribute('aria-describedby', errorEl.id);
    }
  } else {
    el.removeAttribute('aria-invalid');
    el.removeAttribute('aria-describedby');
    if (errorEl) {
      errorEl.hidden = true;
      errorEl.textContent = '';
    }
  }
}

function validateField(el) {
  if (!isFieldVisible(el)) return null;
  const value = (el.value || '').trim();

  if (el.required && !value) {
    return 'This field is required.';
  }
  if (el.type === 'email' && value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
    return 'Please enter a valid email address.';
  }
  if (el.type === 'url' && value && !el.checkValidity()) {
    return 'Please enter a full URL, starting with https://';
  }
  return null;
}

function validateStep(section) {
  const failures = [];

  // Radio group (lane) — special-cased since required radios validate as a group
  const laneRadios = section.querySelectorAll('input[type="radio"][name="lane"]');
  if (laneRadios.length && !currentLane()) {
    const fieldset = laneRadios[0].closest('.field');
    const errorEl = fieldset && fieldset.querySelector('.field-error');
    if (errorEl) {
      errorEl.textContent = 'Please choose the option closest to what you need.';
      errorEl.hidden = false;
    }
    failures.push({ el: laneRadios[0], label: 'What you need right now', message: 'selection required' });
  }

  section.querySelectorAll('input:not([type="radio"]):not([type="checkbox"]), select, textarea').forEach(el => {
    if (el.name === HONEYPOT_NAME) return;
    const message = validateField(el);
    setFieldError(el, message);
    if (message) failures.push({ el, label: fieldLabelText(el), message });
  });

  const summary = section.querySelector('.error-summary');
  if (summary) {
    if (failures.length) {
      summary.innerHTML = `<h3>Please fix ${failures.length === 1 ? 'this' : 'these'} before continuing:</h3><ul>` +
        failures.map((f, i) => `<li><a href="#" data-focus-idx="${i}">${escapeHtml(f.label)}</a></li>`).join('') +
        '</ul>';
      summary.hidden = false;
      summary.querySelectorAll('a[data-focus-idx]').forEach(a => {
        a.addEventListener('click', (e) => {
          e.preventDefault();
          failures[Number(a.dataset.focusIdx)].el.focus();
        });
      });
      summary.setAttribute('tabindex', '-1');
      summary.focus();
    } else {
      summary.hidden = true;
      summary.innerHTML = '';
    }
  }

  return failures.length === 0;
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// ── Wizard navigation ─────────────────────────────────────────

function showStep(index, { focusHeading = true } = {}) {
  current = Math.max(0, Math.min(index, steps.length - 1));
  steps.forEach((s, i) => s.classList.toggle('active', i === current));

  const isReview = steps[current].dataset.step === 'review';
  btnBack.disabled = current === 0;
  btnNext.hidden = isReview;
  btnSubmit.hidden = !isReview;

  progressText.textContent = `step ${current + 1} of ${steps.length}`;
  progressFill.style.width = `${Math.round(((current + 1) / steps.length) * 100)}%`;

  window.scrollTo({ top: 0, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
  if (focusHeading) {
    const heading = steps[current].querySelector('h2');
    if (heading) heading.focus({ preventScroll: true });
  }

  if (isReview) {
    buildReviewSummary();
    ensureTurnstile();
  }
}

function goNext() {
  if (!validateStep(steps[current])) return;
  track('incubation_form_step_completed', { step: steps[current].dataset.step, step_index: current });
  saveDraft();
  if (current < steps.length - 1) {
    showStep(current + 1);
    track('incubation_form_step_view', { step: steps[current].dataset.step, step_index: current });
  }
}

function goBack() {
  if (current > 0) {
    saveDraft();
    showStep(current - 1);
    track('incubation_form_step_view', { step: steps[current].dataset.step, step_index: current, direction: 'back' });
  }
}

// ── Review summary ────────────────────────────────────────────

function fieldDisplayValue(container) {
  const select = container.querySelector('select');
  if (select) {
    const opt = select.selectedOptions[0];
    return opt && opt.value ? opt.textContent.trim() : '';
  }
  const checks = container.querySelectorAll('input[type="checkbox"]:checked, input[type="radio"]:checked');
  if (container.querySelector('input[type="checkbox"], input[type="radio"]')) {
    const picked = [...checks].map(c => {
      const span = c.closest('.choice')?.querySelector('span');
      return span ? span.textContent.trim() : c.value;
    });
    const other = container.querySelector('input[type="text"]');
    if (other && other.value.trim()) picked.push(other.value.trim());
    return picked.join(', ');
  }
  const input = container.querySelector('input, textarea');
  return input ? input.value.trim() : '';
}

function buildReviewSummary() {
  const target = document.getElementById('reviewSummary');
  target.innerHTML = '';

  steps.forEach((section, index) => {
    if (section.dataset.step === 'review') return;

    const rows = [];
    section.querySelectorAll('.field').forEach(container => {
      if (container.closest('.branch[hidden]')) return;
      const label = container.querySelector('label, legend');
      if (!label) return;
      const clone = label.cloneNode(true);
      clone.querySelectorAll('.req, .opt').forEach(n => n.remove());
      const value = fieldDisplayValue(container);
      if (value) rows.push([clone.textContent.replace(/\s+/g, ' ').trim(), value]);
    });
    if (!rows.length) return;

    const block = document.createElement('div');
    block.className = 'review-block';
    block.innerHTML =
      `<div class="review-block-head"><h3>${escapeHtml(STEP_TITLES[section.dataset.step] || section.dataset.step)}</h3>` +
      `<button type="button" class="review-edit" data-step-idx="${index}">edit</button></div>` +
      '<dl class="review-dl">' +
      rows.map(([k, v]) => `<div><dt>${escapeHtml(k)}</dt><dd>${escapeHtml(v)}</dd></div>`).join('') +
      '</dl>';
    block.querySelector('.review-edit').addEventListener('click', () => {
      showStep(Number(block.querySelector('.review-edit').dataset.stepIdx));
    });
    target.appendChild(block);
  });
}

// ── Turnstile ─────────────────────────────────────────────────

function turnstileSiteKey() {
  const isLocal = location.hostname === 'localhost' || location.hostname === '127.0.0.1';
  if (isLocal) return TURNSTILE_TEST_SITEKEY;
  const meta = document.querySelector('meta[name="turnstile-sitekey"]');
  return meta && meta.content ? meta.content.trim() : null;
}

function ensureTurnstile() {
  const sitekey = turnstileSiteKey();
  if (!sitekey || turnstileWidgetId !== null) return;

  const render = () => {
    if (turnstileWidgetId !== null) return;
    turnstileWidgetId = window.turnstile.render('#turnstileWidget', {
      sitekey,
      theme: 'dark',
      action: 'incubation-apply',
    });
  };

  if (window.turnstile) {
    render();
    return;
  }
  window.__onTurnstileLoad = render;
  const script = document.createElement('script');
  script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?onload=__onTurnstileLoad&render=explicit';
  script.async = true;
  script.defer = true;
  document.head.appendChild(script);
}

// ── Drafts ────────────────────────────────────────────────────

function collectValues() {
  const values = {};
  const data = new FormData(form);
  for (const [key, value] of data.entries()) {
    if (key === HONEYPOT_NAME || key === 'cf-turnstile-response') continue;
    if (values[key] !== undefined) {
      if (!Array.isArray(values[key])) values[key] = [values[key]];
      values[key].push(value);
    } else {
      values[key] = value;
    }
  }
  return values;
}

function saveDraft() {
  try {
    localStorage.setItem(DRAFT_KEY, JSON.stringify({
      values: collectValues(),
      step: current,
      savedAt: Date.now(),
    }));
  } catch { /* private mode / quota: drafts are best-effort */ }
}

function loadDraft() {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || !parsed.savedAt) return null;
    if (Date.now() - parsed.savedAt > DRAFT_MAX_AGE_MS) {
      localStorage.removeItem(DRAFT_KEY);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function clearDraft() {
  try { localStorage.removeItem(DRAFT_KEY); } catch { /* best-effort */ }
}

function restoreDraft(draft) {
  const values = draft.values || {};
  for (const [key, value] of Object.entries(values)) {
    const els = form.querySelectorAll(`[name="${key}"]`);
    if (!els.length) continue;
    const list = Array.isArray(value) ? value : [value];
    els.forEach(el => {
      if (el.type === 'checkbox' || el.type === 'radio') {
        el.checked = list.includes(el.value);
      } else {
        el.value = list[0];
      }
    });
  }
  applyBranching();

  const ageMin = Math.max(1, Math.round((Date.now() - draft.savedAt) / 60000));
  const ageText = ageMin >= 60 ? `${Math.round(ageMin / 60)} hr` : `${ageMin} min`;
  const banner = document.createElement('div');
  banner.className = 'draft-banner';
  banner.innerHTML = `<span>Draft restored (saved ~${ageText} ago).</span><button type="button">start over</button>`;
  banner.querySelector('button').addEventListener('click', () => {
    clearDraft();
    banner.remove();
    form.reset();
    applyBranching();
    showStep(0);
  });
  form.prepend(banner);
}

let draftTimer = null;
function debouncedSaveDraft() {
  clearTimeout(draftTimer);
  draftTimer = setTimeout(saveDraft, 650);
}

// ── Submission ────────────────────────────────────────────────

function showSubmitError(message) {
  const summary = steps[current].querySelector('.error-summary');
  if (summary) {
    summary.innerHTML = `<h3>${escapeHtml(message)}</h3><p>Your answers are saved as a draft on this device — nothing was lost.</p>`;
    summary.hidden = false;
    summary.setAttribute('tabindex', '-1');
    summary.focus();
  }
  if (window.turnstile && turnstileWidgetId !== null) {
    window.turnstile.reset(turnstileWidgetId);
  }
}

function showSuccess(ref) {
  const main = document.querySelector('.apply-main');
  progressWrap.hidden = true;
  main.innerHTML = `
    <div class="success-state">
      <div class="success-ascii">┌───────────────────────────────┐
│  RECEIVED                     │
└───────────────────────────────┘</div>
      <h2 tabindex="-1">Application received.</h2>
      <div class="ref-id">${escapeHtml(ref)}</div>
      <p>Keep this reference ID. A receipt is on its way to your email.</p>
      <p>We review every serious application manually. You will hear back within
        5&ndash;10 business days with one of: a scoped incubation conversation, a paid discovery
        sprint, a readiness-prep recommendation, or a polite pass.</p>
      <div class="success-actions">
        <a class="btn" href="/">&larr; back to oddessentials.ai</a>
      </div>
    </div>
  `;
  window.scrollTo({ top: 0, behavior: 'auto' });
  // The focused submit button was just destroyed with the form; without this,
  // keyboard/screen-reader focus silently drops to <body>.
  const heading = main.querySelector('h2');
  if (heading) heading.focus({ preventScroll: true });
}

async function submitForm() {
  // Validate every non-review step; jump to the first failing one
  for (let i = 0; i < steps.length; i++) {
    if (steps[i].dataset.step === 'review') continue;
    if (!validateStep(steps[i])) {
      showStep(i, { focusHeading: false });
      return;
    }
  }

  track('incubation_form_submit_attempt', { lane: currentLane() });
  btnSubmit.disabled = true;
  const originalText = btnSubmit.textContent;
  btnSubmit.textContent = 'sending…';

  try {
    const data = new FormData(form);
    // Drop fields hidden by branching so the stored payload matches what the user saw
    form.querySelectorAll('.branch[hidden] [name]').forEach(el => data.delete(el.name));

    const res = await fetch(ENDPOINT, {
      method: 'POST',
      body: data,
      headers: { 'Accept': 'application/json' },
    });

    const body = await res.json().catch(() => ({}));

    if (res.ok && body.ok) {
      track('incubation_form_submitted', { lane: currentLane(), success: true });
      clearDraft();
      showSuccess(body.ref || 'OE-RECEIVED');
    } else if (res.status === 429) {
      showSubmitError('Too many submissions from this connection. Please wait an hour and try again.');
    } else {
      showSubmitError(body.error || 'Submission failed. Please try again in a moment.');
      track('incubation_form_submit_error', { status: res.status });
    }
  } catch (err) {
    showSubmitError('Could not reach the server. Check your connection and try again.');
    track('incubation_form_submit_error', { error: String(err).slice(0, 120) });
  } finally {
    btnSubmit.disabled = false;
    btnSubmit.textContent = originalText;
  }
}

// ── Init ──────────────────────────────────────────────────────

function init() {
  form.classList.add('enhanced');
  document.getElementById('step-review').hidden = false;
  document.getElementById('wizardActions').hidden = false;
  progressWrap.hidden = false;

  btnNext.addEventListener('click', goNext);
  btnBack.addEventListener('click', goBack);

  // Implicit submission (Enter in a field) advances the step; real submit only on review
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (steps[current].dataset.step === 'review') {
      submitForm();
    } else {
      goNext();
    }
  });

  form.addEventListener('input', debouncedSaveDraft);
  form.addEventListener('change', (e) => {
    if (e.target.name === 'lane') {
      applyBranching();
      track('incubation_lane_selected', { lane: e.target.value });
    }
    debouncedSaveDraft();
  });

  // Inline validation on blur — only flag fields the user has actually left
  form.addEventListener('focusout', (e) => {
    const el = e.target;
    if (!el.matches('input:not([type="radio"]):not([type="checkbox"]), select, textarea')) return;
    if (el.name === HONEYPOT_NAME) return;
    // Don't scold for leaving an empty optional field
    if (!el.required && !(el.value || '').trim()) { setFieldError(el, null); return; }
    setFieldError(el, validateField(el));
  });

  const draft = loadDraft();
  if (draft) {
    restoreDraft(draft);
    showStep(Math.min(draft.step || 0, steps.length - 1), { focusHeading: false });
  } else {
    applyBranching();
    showStep(0, { focusHeading: false });
  }

  // Campaign pages deep-link a lane (/apply/?lane=slop-rescue). Preselect it
  // only when the visitor hasn't already chosen one — a restored draft wins.
  const linkedLane = presetLane();

  track('incubation_form_opened', { surface: 'apply_page', ...(linkedLane && { lane: linkedLane }) });
}

init();

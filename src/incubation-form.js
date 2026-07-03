/**
 * Incubation Application Form — Terminal-styled multi-step wizard
 * Aligns with Odd Essentials positioning: AI-ready presence, AI-native products,
 * agent workflows, structured systems. Serious filter for operators.
 *
 * - Opens from #incubateLink in nav
 * - Progressive disclosure + branching based on service lane
 * - High-signal questions drawn from research (YC/Techstars signals + AI-readiness)
 * - Plainspoken tone; no hype
 * - Submits via configurable endpoint (Formspree recommended for static site)
 */

// === FORM SUBMISSION CONFIG ===
// Easiest: Formspree (https://formspree.io)
// Full control: see functions/incubate-submit.js + README (Worker URL e.g. https://oddessentials.ai/incubate-submit)
// Prefer setting data-form-endpoint="https://..." on the #incubateLink <a> in index.html
// (no JS edit needed for prod). Localhost always uses dev mode (console only).
let FORM_ENDPOINT = null; // resolved at runtime for safety (DOM + hostname)

function resolveFormEndpoint() {
  if (FORM_ENDPOINT !== null) return FORM_ENDPOINT;
  const isLocal = location.hostname === 'localhost' || location.hostname === '127.0.0.1';
  if (isLocal) {
    FORM_ENDPOINT = null;
    return FORM_ENDPOINT;
  }
  const link = document.getElementById('incubateLink');
  const fromData = link && link.dataset.formEndpoint ? link.dataset.formEndpoint.trim() : '';
  FORM_ENDPOINT = fromData || 'https://formspree.io/f/YOUR_FORM_ID_HERE';
  return FORM_ENDPOINT;
}

const HONEYPOT_NAME = 'company_url'; // trap field for bots

// Service lanes (from research + schuylkillhub.com offerings)
const LANES = [
  { value: 'ai-ready-presence', label: 'AI-ready web presence / local SEO / structured data' },
  { value: 'ai-native-product', label: 'AI-native product MVP' },
  { value: 'ai-agent-workflow', label: 'AI-agent workflow automation' },
  { value: 'structured-data', label: 'Structured data / content system' },
  { value: 'research-strategy', label: 'Research & strategy' },
  { value: 'not-sure', label: 'Not sure yet — exploring fit' },
];

const STAGES = [
  { id: 'snapshot', title: 'fit snapshot', required: true },
  { id: 'problem', title: 'problem & proof', required: true },
  { id: 'readiness', title: 'ai & workflow readiness', required: true },
  { id: 'delivery', title: 'delivery realities', required: true },
  { id: 'review', title: 'review & submit', required: false },
];

let state = {
  step: 0,
  data: {},
  lane: null,
};

let overlay = null;
let formEl = null;

function createOverlay() {
  if (overlay) return overlay;

  overlay = document.createElement('div');
  overlay.id = 'incubationOverlay';
  overlay.className = 'incubation-overlay';
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.setAttribute('aria-label', 'Incubation Application');

  overlay.innerHTML = `
    <div class="incubation-terminal" id="incubationTerminal">
      <div class="incubation-header">
        <div class="incubation-header-dots">
          <button class="incubation-dot close" aria-label="Close" type="button"></button>
          <button class="incubation-dot" aria-disabled="true" disabled></button>
          <button class="incubation-dot" aria-disabled="true" disabled></button>
        </div>
        <div class="incubation-header-title">oddessentials ~ incubation-application v1</div>
        <div class="incubation-progress">
          <span id="progressText">step 1 of 5</span>
          <div class="progress-bar"><div class="progress-fill" id="progressFill"></div></div>
        </div>
      </div>

      <div class="incubation-body" id="incubationBody">
        <!-- Steps injected by JS -->
      </div>

      <div class="incubation-footer">
        <div class="incubation-footer-left">
          <button type="button" class="incubation-btn secondary" id="btnBack" disabled>← back</button>
          <button type="button" class="incubation-btn secondary" id="btnSaveDraft">save draft</button>
          <button type="button" class="incubation-btn secondary" id="btnClearDraft">clear</button>
        </div>
        <div class="incubation-footer-right">
          <button type="button" class="incubation-btn" id="btnNext">next →</button>
          <button type="button" class="incubation-btn primary" id="btnSubmit" style="display:none">submit application</button>
        </div>
      </div>

      <div class="incubation-hint">
        plain answers only. this is a filter, not a suggestion box.<br>
        <span style="opacity:0.6">Submissions are reviewed manually and emailed privately.</span>
      </div>
    </div>
  `;

  document.body.appendChild(overlay);

  // Close handlers
  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) closeForm();
  });
  overlay.querySelector('.incubation-dot.close').addEventListener('click', closeForm);

  // Footer action buttons (save/clear always available)
  const saveBtn = overlay.querySelector('#btnSaveDraft');
  const clearBtn = overlay.querySelector('#btnClearDraft');
  if (saveBtn) saveBtn.addEventListener('click', () => {
    saveDraft();
    flashMessage('Draft saved locally.');
    track('incubation_draft_saved');
  });
  if (clearBtn) clearBtn.addEventListener('click', () => {
    if (confirm('Clear the saved draft?')) {
      clearDraft();
      state = { step: 0, data: {}, lane: null };
      flashMessage('Draft cleared.');
      renderCurrentStep();
    }
  });

  // Wire primary navigation buttons (once)
  const nextB = overlay.querySelector('#btnNext');
  const backB = overlay.querySelector('#btnBack');
  const submitB = overlay.querySelector('#btnSubmit');

  if (nextB) nextB.addEventListener('click', goNext);
  if (backB) backB.addEventListener('click', goBack);
  if (submitB) submitB.addEventListener('click', submitForm);

  // Keyboard
  document.addEventListener('keydown', handleGlobalKey, { once: false, capture: true });

  return overlay;
}

function handleGlobalKey(e) {
  if (!overlay || overlay.style.display === 'none' || !overlay.classList.contains('open')) return;

  if (e.key === 'Escape') {
    e.preventDefault();
    closeForm();
  }
  if (e.key === 'Enter' && (e.target.tagName === 'TEXTAREA' || e.target.closest('.incubation-step'))) {
    // Allow enter in textareas; for buttons let click handle
    if (e.target.tagName !== 'TEXTAREA') {
      const nextBtn = document.getElementById('btnNext');
      const submitBtn = document.getElementById('btnSubmit');
      if (nextBtn && nextBtn.style.display !== 'none' && !nextBtn.disabled) {
        e.preventDefault();
        nextBtn.click();
      } else if (submitBtn && submitBtn.style.display !== 'none') {
        e.preventDefault();
        submitBtn.click();
      }
    }
  }
}

function openForm() {
  const ol = createOverlay();
  ol.style.display = 'flex';
  ol.classList.add('open');

  // Pause heavy interactions if needed (subtle)
  document.body.classList.add('incubation-open');

  track('incubation_form_opened');

  // Restore draft if present (state first, banner after render because render clears body)
  const draft = loadDraft();
  if (draft) {
    state.step = Math.min(draft.step || 0, STAGES.length - 1);
    state.data = draft.data || {};
    state.lane = draft.lane || (draft.data && draft.data.lane) || null;
  }

  // Focus management
  setTimeout(() => {
    const firstInput = ol.querySelector('input, textarea, select, button');
    if (firstInput) firstInput.focus();
  }, 120);

  renderCurrentStep();

  // Show banner after render (so it survives the innerHTML clear)
  if (draft) {
    const body = getStepContainer();
    if (body) {
      const ageMin = Math.round((Date.now() - draft._savedAt) / 60000);
      const note = document.createElement('div');
      note.className = 'draft-banner';
      note.innerHTML = `Draft restored (saved ~${ageMin} min ago). <button type="button" id="clearDraftBtn">clear draft</button>`;
      body.prepend(note);
      const clearBtn = note.querySelector('#clearDraftBtn');
      if (clearBtn) clearBtn.addEventListener('click', () => {
        clearDraft();
        note.remove();
        state = { step: 0, data: {}, lane: null };
        renderCurrentStep();
      });
    }
  }
}

function closeForm() {
  if (!overlay) return;

  // Auto-save draft on close (unless just submitted)
  if (!overlay.dataset.submitted) {
    saveDraft();
  }

  overlay.classList.remove('open');
  document.body.classList.remove('incubation-open');

  setTimeout(() => {
    if (overlay) overlay.style.display = 'none';
  }, 200);
}

function updateProgress() {
  const total = STAGES.length;
  const current = state.step + 1;
  const pct = Math.round((current / total) * 100);

  const txt = document.getElementById('progressText');
  const fill = document.getElementById('progressFill');
  if (txt) txt.textContent = `step ${current} of ${total}`;
  if (fill) fill.style.width = `${pct}%`;
}

function getStepContainer() {
  return document.getElementById('incubationBody');
}

function renderCurrentStep() {
  const body = getStepContainer();
  if (!body) return;

  body.innerHTML = '';
  updateProgress();

  const stepId = STAGES[state.step].id;
  const stepEl = document.createElement('div');
  stepEl.className = `incubation-step step-${stepId}`;
  stepEl.dataset.step = stepId;

  // Header text per research tone
  let html = '';

  const backBtn = document.getElementById('btnBack');
  const nextBtn = document.getElementById('btnNext');
  const submitBtn = document.getElementById('btnSubmit');

  if (backBtn) backBtn.disabled = state.step === 0;
  if (nextBtn) nextBtn.style.display = stepId === 'review' ? 'none' : '';
  if (submitBtn) submitBtn.style.display = stepId === 'review' ? '' : 'none';

  switch (stepId) {
    case 'snapshot':
      html = `
        <div class="step-intro">
          <h2>Incubation Application</h2>
          <p>Odd Essentials works with serious operators who need more than a brochure site. We shape <strong>AI-ready public presence</strong>, <strong>AI-native products</strong>, and <strong>AI-agent workflows</strong> that can be owned, operated, and measured.</p>
          <p class="muted">This helps us decide: polite pass, prep recommendation, paid discovery sprint, or scoped incubation conversation.</p>
          <p><strong>Answer plainly.</strong> Specifics beat marketing language.</p>
        </div>

        <div class="field-group">
          <label for="f_name">Your name <span class="req">*</span></label>
          <input type="text" id="f_name" name="name" required autocomplete="name" value="${escapeHtml(state.data.name || '')}">
        </div>

        <div class="field-group two-col">
          <div>
            <label for="f_email">Email <span class="req">*</span></label>
            <input type="email" id="f_email" name="email" required autocomplete="email" value="${escapeHtml(state.data.email || '')}">
          </div>
          <div>
            <label for="f_org">Organization / company</label>
            <input type="text" id="f_org" name="org" value="${escapeHtml(state.data.org || '')}">
          </div>
        </div>

        <div class="field-group">
          <label for="f_summary">What are you trying to build, in one plain sentence? <span class="req">*</span></label>
          <input type="text" id="f_summary" name="summary" required maxlength="240" placeholder="e.g. Turn our manual lead qualification into an agent that drafts and routes inquiries."
            value="${escapeHtml(state.data.summary || '')}">
        </div>

        <div class="field-group">
          <label>Which best describes what you need right now? <span class="req">*</span></label>
          <div class="radio-group">
            ${LANES.map(l => `
              <label class="radio">
                <input type="radio" name="lane" value="${l.value}" ${state.data.lane === l.value ? 'checked' : ''}>
                <span>${l.label}</span>
              </label>
            `).join('')}
          </div>
        </div>

        <div class="field-group">
          <label for="f_for">Who is this project for? (primary users or customers) <span class="req">*</span></label>
          <input type="text" id="f_for" name="for_whom" required value="${escapeHtml(state.data.for_whom || '')}">
        </div>

        <div class="field-group two-col">
          <div>
            <label for="f_decision">Are you the decision-maker? <span class="req">*</span></label>
            <select id="f_decision" name="decision_maker" required>
              <option value="">— select —</option>
              <option value="yes" ${state.data.decision_maker === 'yes' ? 'selected' : ''}>Yes, sole decision-maker</option>
              <option value="shared" ${state.data.decision_maker === 'shared' ? 'selected' : ''}>Shared decision-maker</option>
              <option value="proxy" ${state.data.decision_maker === 'proxy' ? 'selected' : ''}>Exploring on behalf of someone else</option>
            </select>
          </div>
          <div>
            <label for="f_stage">Current stage <span class="req">*</span></label>
            <select id="f_stage" name="stage" required>
              <option value="">— select —</option>
              <option value="idea" ${state.data.stage === 'idea' ? 'selected' : ''}>Idea only</option>
              <option value="discovery" ${state.data.stage === 'discovery' ? 'selected' : ''}>Customer discovery / validation</option>
              <option value="manual" ${state.data.stage === 'manual' ? 'selected' : ''}>Manual process or service exists</option>
              <option value="proto" ${state.data.stage === 'proto' ? 'selected' : ''}>Prototype exists</option>
              <option value="live" ${state.data.stage === 'live' ? 'selected' : ''}>Live product</option>
              <option value="revenue" ${state.data.stage === 'revenue' ? 'selected' : ''}>Revenue exists</option>
            </select>
          </div>
        </div>

        <div class="field-group">
          <label for="f_why_now">What made you apply now instead of later?</label>
          <textarea id="f_why_now" name="why_now" rows="2">${escapeHtml(state.data.why_now || '')}</textarea>
        </div>

        <div class="field-group two-col">
          <div>
            <label for="f_experience">Relevant experience or advantage you / your team bring?</label>
            <input type="text" id="f_experience" name="experience" placeholder="e.g. 8 yrs in local logistics ops, existing customer list of 400+" value="${escapeHtml(state.data.experience || '')}">
          </div>
          <div>
            <label for="f_team">Key people / team size involved?</label>
            <input type="text" id="f_team" name="team" placeholder="e.g. Founder + 1 ops person, or solo for now" value="${escapeHtml(state.data.team || '')}">
          </div>
        </div>

        <div class="field-group">
          <label for="f_link">What website, profile, demo, deck, or public link should we examine first?</label>
          <input type="url" id="f_link" name="primary_link" placeholder="https://" value="${escapeHtml(state.data.primary_link || '')}">
        </div>

        <div class="field-group">
          <label for="f_hear">Where did you hear about Odd Essentials?</label>
          <input type="text" id="f_hear" name="source" value="${escapeHtml(state.data.source || '')}">
        </div>

        <!-- Honeypot -->
        <div class="hp-field" aria-hidden="true">
          <label for="f_hp">Company website (leave blank)</label>
          <input type="text" id="f_hp" name="${HONEYPOT_NAME}" autocomplete="off" tabindex="-1">
        </div>
      `;
      break;

    case 'problem':
      html = `
        <div class="step-intro">
          <h2>Problem &amp; proof</h2>
          <p class="muted">We are looking for repeated, specific pain with evidence — not vision statements.</p>
        </div>

        <div class="field-group">
          <label for="f_problem">What problem keeps showing up that this would solve? <span class="req">*</span></label>
          <textarea id="f_problem" name="problem" rows="3" required>${escapeHtml(state.data.problem || '')}</textarea>
        </div>

        <div class="field-group">
          <label for="f_affected">Who feels that problem most sharply? <span class="req">*</span></label>
          <input type="text" id="f_affected" name="affected" required value="${escapeHtml(state.data.affected || '')}">
        </div>

        <div class="field-group">
          <label for="f_workaround">What do they do today instead? (workaround, tool, or substitute) <span class="req">*</span></label>
          <textarea id="f_workaround" name="workaround" rows="2" required>${escapeHtml(state.data.workaround || '')}</textarea>
        </div>

        <div class="field-group">
          <label for="f_90days">What would make this worth doing (or show clear progress) in the next 90 days?</label>
          <textarea id="f_90days" name="worth_90_days" rows="2" placeholder="e.g. First 20 qualified leads routed automatically, or public listings accurate + first agent publishing posts">${escapeHtml(state.data.worth_90_days || '')}</textarea>
        </div>

        <div class="field-group">
          <label>Proof this is real (select all that apply)</label>
          <div class="checks">
            ${['paying_customers','internal_pain','support_requests','time_drain','interviews','pilot_interest','waitlist','none_yet'].map(key => {
              const checked = (state.data.proof || []).includes(key) ? 'checked' : '';
              const lbl = key.replace('_', ' ');
              return `<label class="check"><input type="checkbox" name="proof" value="${key}" ${checked}> <span>${lbl}</span></label>`;
            }).join('')}
          </div>
          <input type="text" name="proof_other" placeholder="other evidence..." value="${escapeHtml(state.data.proof_other || '')}">
        </div>

        <div class="field-group">
          <label for="f_tried">What have you already tried, and what broke?</label>
          <textarea id="f_tried" name="tried" rows="2">${escapeHtml(state.data.tried || '')}</textarea>
        </div>

        <div class="field-group two-col">
          <div>
            <label for="f_smallest">Smallest version that would still be useful?</label>
            <input type="text" id="f_smallest" name="smallest_useful" value="${escapeHtml(state.data.smallest_useful || '')}">
          </div>
          <div>
            <label for="f_fail">Biggest reason this might fail?</label>
            <input type="text" id="f_fail" name="risk" value="${escapeHtml(state.data.risk || '')}">
          </div>
        </div>
      `;
      break;

    case 'readiness':
      // Branching content based on lane
      const lane = state.data.lane || state.lane;
      html = `<div class="step-intro"><h2>AI &amp; workflow readiness</h2><p class="muted">Tell us about the actual process, data, and guardrails. This is the core filter.</p></div>`;

      html += `
        <div class="field-group">
          <label for="f_workflow">What is the first workflow or user journey you want to improve? <span class="req">*</span></label>
          <input type="text" id="f_workflow" name="workflow" required placeholder="e.g. lead intake &amp; qualification, monthly reporting, listing cleanup, customer support triage"
            value="${escapeHtml(state.data.workflow || '')}">
        </div>

        <div class="field-group">
          <label for="f_today">How does that workflow work today, step by step? <span class="req">*</span></label>
          <textarea id="f_today" name="workflow_today" rows="4" required>${escapeHtml(state.data.workflow_today || '')}</textarea>
        </div>

        <div class="field-group">
          <label for="f_stall">Where does work currently stall, get duplicated, or depend on one person’s memory?</label>
          <textarea id="f_stall" name="stall_points" rows="2">${escapeHtml(state.data.stall_points || '')}</textarea>
        </div>

        <div class="field-group">
          <label>What should AI help do first? (select all that apply)</label>
          <div class="checks">
            ${['draft','classify','summarize','retrieve','recommend','generate_content','update_records','trigger_actions','multistep_tasks'].map(k => {
              const lblMap = {draft:'draft', classify:'classify / route', summarize:'summarize', retrieve:'retrieve knowledge', recommend:'recommend', generate_content:'generate content', update_records:'update records', trigger_actions:'trigger actions', multistep_tasks:'complete multi-step tasks'};
              const checked = (state.data.ai_help || []).includes(k) ? 'checked' : '';
              return `<label class="check"><input type="checkbox" name="ai_help" value="${k}" ${checked}> <span>${lblMap[k]}</span></label>`;
            }).join('')}
          </div>
        </div>

        <div class="field-group">
          <label for="f_human">What must remain human-reviewed or human-approved no matter what? <span class="req">*</span></label>
          <textarea id="f_human" name="human_approval" rows="2" required>${escapeHtml(state.data.human_approval || '')}</textarea>
        </div>
      `;

      if (lane === 'ai-ready-presence' || lane === 'structured-data') {
        html += `
          <div class="field-group branch-note">Public footprint questions (AI-ready presence)</div>
          <div class="field-group two-col">
            <div>
              <label for="f_has_site">Does a website exist today?</label>
              <select id="f_has_site" name="has_website">
                <option value="">—</option>
                <option value="yes" ${state.data.has_website==='yes'?'selected':''}>Yes, maintained</option>
                <option value="outdated" ${state.data.has_website==='outdated'?'selected':''}>Yes, outdated</option>
                <option value="no" ${state.data.has_website==='no'?'selected':''}>No</option>
              </select>
            </div>
            <div>
              <label for="f_gbp">Claimed Google Business Profile?</label>
              <select id="f_gbp" name="gbp_claimed">
                <option value="">—</option>
                <option value="yes" ${state.data.gbp_claimed==='yes'?'selected':''}>Yes, actively managed</option>
                <option value="claimed" ${state.data.gbp_claimed==='claimed'?'selected':''}>Claimed but stale</option>
                <option value="no" ${state.data.gbp_claimed==='no'?'selected':''}>Not claimed</option>
              </select>
            </div>
          </div>
          <div class="field-group">
            <label for="f_inconsistent">What public info is outdated, incomplete, or inconsistent?</label>
            <textarea id="f_inconsistent" name="inconsistent_data" rows="2">${escapeHtml(state.data.inconsistent_data || '')}</textarea>
          </div>
        `;
      }

      if (lane === 'ai-agent-workflow' || lane === 'ai-native-product') {
        html += `
          <div class="field-group branch-note">Systems &amp; action scope</div>
          <div class="field-group">
            <label for="f_systems">What systems or tools must this touch? (CMS, CRM, email, calendar, spreadsheets, Slack, Google Business, POS, etc.)</label>
            <textarea id="f_systems" name="systems" rows="2">${escapeHtml(state.data.systems || '')}</textarea>
          </div>
          <div class="field-group">
            <label for="f_allowed">If the system can act, what actions are explicitly allowed?</label>
            <textarea id="f_allowed" name="allowed_actions" rows="2" placeholder="send draft replies, create draft listings, update records, route to human queue...">${escapeHtml(state.data.allowed_actions || '')}</textarea>
          </div>
        `;
      }

      // Extra branching for AI-native product (market / user signal)
      if (lane === 'ai-native-product') {
        html += `
          <div class="field-group branch-note">AI-native product specifics</div>
          <div class="field-group two-col">
            <div>
              <label for="f_target_users">Who are the target users / customers?</label>
              <input type="text" id="f_target_users" name="target_users" value="${escapeHtml(state.data.target_users || '')}">
            </div>
            <div>
              <label for="f_market">Rough market size or how you reach them?</label>
              <input type="text" id="f_market" name="market" placeholder="e.g. 120 local SMBs in county, via Google + referrals" value="${escapeHtml(state.data.market || '')}">
            </div>
          </div>
          <div class="field-group">
            <label for="f_competitors">Existing solutions or competitors people use today?</label>
            <textarea id="f_competitors" name="competitors" rows="2">${escapeHtml(state.data.competitors || '')}</textarea>
          </div>
        `;
      }

      // Extra for research/strategy lane
      if (lane === 'research-strategy' || lane === 'not-sure') {
        html += `
          <div class="field-group branch-note">Research &amp; discovery focus</div>
          <div class="field-group">
            <label for="f_research_focus">What specific research, data, or clarity are you seeking first?</label>
            <textarea id="f_research_focus" name="research_focus" rows="2" placeholder="e.g. Validate demand via public data + competitor footprint, or full structured business profile audit">${escapeHtml(state.data.research_focus || '')}</textarea>
          </div>
        `;
      }

      html += `
        <div class="field-group">
          <label for="f_data_existing">What data or content already exists that the system can rely on?</label>
          <textarea id="f_data_existing" name="existing_data" rows="2">${escapeHtml(state.data.existing_data || '')}</textarea>
        </div>
        <div class="field-group">
          <label for="f_data_missing">What data is missing, messy, or locked away?</label>
          <textarea id="f_data_missing" name="missing_data" rows="2">${escapeHtml(state.data.missing_data || '')}</textarea>
        </div>
        <div class="field-group">
          <label>How would you know this is working? (one operational, one quality, one business measure)</label>
          <textarea id="f_measures" name="success_measures" rows="2" placeholder="e.g. time-to-first-response, accuracy of drafts, % leads converted">${escapeHtml(state.data.success_measures || '')}</textarea>
        </div>
      `;
      break;

    case 'delivery':
      html = `
        <div class="step-intro">
          <h2>Delivery realities</h2>
          <p class="muted">Execution context is as important as the idea. Be realistic.</p>
        </div>

        <div class="field-group two-col">
          <div>
            <label for="f_owner">Who will own this project internally once work begins?</label>
            <input type="text" id="f_owner" name="internal_owner" value="${escapeHtml(state.data.internal_owner || '')}">
          </div>
          <div>
            <label for="f_access">Who can provide system access &amp; decisions?</label>
            <input type="text" id="f_access" name="access_provider" value="${escapeHtml(state.data.access_provider || '')}">
          </div>
        </div>

        <div class="field-group">
          <label for="f_budget">Realistic starting budget range (USD) <span class="req">*</span></label>
          <select id="f_budget" name="budget" required>
            <option value="">— select —</option>
            <option value="discovery" ${state.data.budget==='discovery'?'selected':''}>Discovery / audit sprint only (&lt; $3k)</option>
            <option value="under-8k" ${state.data.budget==='under-8k'?'selected':''}>Under $8k (small scoped project)</option>
            <option value="8-20k" ${state.data.budget==='8-20k'?'selected':''}>$8k – $20k</option>
            <option value="20-50k" ${state.data.budget==='20-50k'?'selected':''}>$20k – $50k (full incubation)</option>
            <option value="50k-plus" ${state.data.budget==='50k-plus'?'selected':''}>$50k+</option>
            <option value="not-yet" ${state.data.budget==='not-yet'?'selected':''}>Not yet determined — need scoping first</option>
          </select>
        </div>

        <div class="field-group">
          <label for="f_timeline">Timeline and what is driving it?</label>
          <textarea id="f_timeline" name="timeline" rows="2">${escapeHtml(state.data.timeline || '')}</textarea>
        </div>

        <div class="field-group">
          <label>Are you open to staged engagement?</label>
          <div class="checks">
            ${['audit','discovery','prototype','full-build','not-sure'].map(v => {
              const lbl = v.replace('-',' ');
              const checked = (state.data.staged || []).includes(v) ? 'checked' : '';
              return `<label class="check"><input type="checkbox" name="staged" value="${v}" ${checked}> <span>${lbl}</span></label>`;
            }).join('')}
          </div>
        </div>

        <div class="field-group">
          <label for="f_constraints">Constraints we need to know early (compliance, legacy, brand, procurement, security...)</label>
          <textarea id="f_constraints" name="constraints" rows="2">${escapeHtml(state.data.constraints || '')}</textarea>
        </div>

        <div class="field-group">
          <label for="f_badfit">What would make this a bad fit for you?</label>
          <input type="text" id="f_badfit" name="bad_fit" value="${escapeHtml(state.data.bad_fit || '')}">
        </div>

        <div class="field-group">
          <label for="f_notes">Anything else we should know?</label>
          <textarea id="f_notes" name="notes" rows="3">${escapeHtml(state.data.notes || '')}</textarea>
        </div>
      `;
      break;

    case 'review':
      html = `
        <div class="step-intro">
          <h2>Review before submitting</h2>
          <p>Take a moment. This is the information we will use to decide next steps.</p>
        </div>
        <div class="review-summary" id="reviewSummary">
          ${buildReviewSummary()}
        </div>
        <p class="muted small">By submitting you confirm the information is accurate to the best of your knowledge and that you are authorized to share it.</p>
      `;
      break;
  }

  stepEl.innerHTML = html;
  body.appendChild(stepEl);

  // Wire live updates back to state
  attachLiveBindings(stepEl);

  // For review step, re-render summary on any change isn't needed
}

function attachLiveBindings(container) {
  // Text, email, url, select, textarea → state
  container.querySelectorAll('input:not([type="checkbox"]):not([type="radio"]), textarea, select').forEach(el => {
    const name = el.name;
    if (!name || name === HONEYPOT_NAME) return;

    el.addEventListener('input', () => {
      state.data[name] = el.value;
      debouncedSaveDraft();
      if (name === 'lane') {
        state.lane = el.value;
        track('incubation_lane_selected', { lane: el.value });
      }
    });
    // initial sync if needed
    if (el.value && !state.data[name]) state.data[name] = el.value;
  });

  // Radios (lane)
  container.querySelectorAll('input[type="radio"][name="lane"]').forEach(radio => {
    radio.addEventListener('change', () => {
      if (radio.checked) {
        state.data.lane = radio.value;
        state.lane = radio.value;
        debouncedSaveDraft();
        track('incubation_lane_selected', { lane: radio.value });
      }
    });
  });

  // Checkboxes groups
  ['proof', 'ai_help', 'staged'].forEach(group => {
    container.querySelectorAll(`input[type="checkbox"][name="${group}"]`).forEach(cb => {
      cb.addEventListener('change', () => {
        const checked = Array.from(container.querySelectorAll(`input[type="checkbox"][name="${group}"]:checked`)).map(c => c.value);
        state.data[group] = checked;
        debouncedSaveDraft();
      });
    });
  });

  // Special proof other
  const proofOther = container.querySelector('input[name="proof_other"]');
  if (proofOther) {
    proofOther.addEventListener('input', () => { state.data.proof_other = proofOther.value; });
  }
}

function buildReviewSummary() {
  const d = state.data;
  const laneLabel = LANES.find(l => l.value === d.lane)?.label || d.lane || '—';

  const lines = [
    ['Name', d.name],
    ['Email', d.email],
    ['Org', d.org],
    ['One-sentence', d.summary],
    ['Lane', laneLabel],
    ['For', d.for_whom],
    ['Decision maker', d.decision_maker],
    ['Stage', d.stage],
    ['Primary link', d.primary_link],
    ['Experience / advantage', d.experience],
    ['Team / collaborators', d.team],
    ['Problem', d.problem],
    ['Affected', d.affected],
    ['Workaround today', d.workaround],
    ['Worth doing in 90 days?', d.worth_90_days],
    ['Proof', (d.proof || []).join(', ') + (d.proof_other ? ` + ${d.proof_other}` : '')],
    ['Workflow target', d.workflow],
    ['Human guardrails', d.human_approval],
    ['Budget', d.budget],
    ['Timeline', d.timeline],
    ['Target users', d.target_users],
    ['Market / reach', d.market],
    ['Competitors', d.competitors],
  ];

  return '<dl class="review-dl">' + lines.map(([k, v]) => {
    const val = (v && String(v).trim()) ? escapeHtml(String(v).trim()) : '<span class="muted">—</span>';
    return `<div><dt>${k}</dt><dd>${val}</dd></div>`;
  }).join('') + '</dl>';
}

function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function validateStep(stepIdx) {
  const stepId = STAGES[stepIdx].id;
  const body = getStepContainer();
  if (!body) return { ok: false, msg: 'Form not ready.' };

  const required = body.querySelectorAll('[required]');
  for (const el of required) {
    if (el.type === 'checkbox' || el.type === 'radio') continue;
    if (!el.value || !el.value.trim()) {
      el.focus();
      return { ok: false, msg: 'Please complete the highlighted required field.' };
    }
  }

  if (stepId === 'snapshot') {
    if (!state.data.lane) return { ok: false, msg: 'Please select the type of work you need.' };
    if (!state.data.decision_maker) return { ok: false, msg: 'Please indicate decision-maker status.' };
    if (!state.data.stage) return { ok: false, msg: 'Please indicate current stage.' };
    if (state.data.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(state.data.email)) {
      const el = document.getElementById('f_email');
      if (el) el.focus();
      return { ok: false, msg: 'Please enter a valid email address.' };
    }
  }

  if (stepId === 'delivery') {
    if (!state.data.budget) return { ok: false, msg: 'Please select a budget range.' };
  }

  // Honeypot check (silent fail for bots)
  const hp = body.querySelector(`input[name="${HONEYPOT_NAME}"]`);
  if (hp && hp.value) {
    // Bot filled it — pretend success but don't actually submit later
    state.data._honeypot_filled = true;
  }

  return { ok: true };
}

function goNext() {
  const v = validateStep(state.step);
  if (!v.ok) {
    flashMessage(v.msg || 'Please complete required fields.');
    return;
  }

  const currentStepId = STAGES[state.step].id;
  track('incubation_form_step_completed', { step: currentStepId, step_index: state.step });

  // Auto-save as user progresses
  saveDraft();

  if (state.step < STAGES.length - 1) {
    state.step++;
    renderCurrentStep();

    const newStepId = STAGES[state.step].id;
    track('incubation_form_step_view', { step: newStepId, step_index: state.step });

    // Focus first field
    setTimeout(() => {
      const c = getStepContainer();
      const first = c && c.querySelector('input, textarea, select');
      if (first) first.focus();
    }, 30);
  }
}

function goBack() {
  if (state.step > 0) {
    saveDraft();
    state.step--;
    renderCurrentStep();
    track('incubation_form_step_view', { step: STAGES[state.step].id, step_index: state.step, direction: 'back' });
  }
}

function flashMessage(msg) {
  const body = getStepContainer();
  if (!body) return;
  let note = body.querySelector('.flash-note');
  if (!note) {
    note = document.createElement('div');
    note.className = 'flash-note';
    body.appendChild(note);
  }
  note.textContent = msg;
  note.classList.add('visible');
  setTimeout(() => note.classList.remove('visible'), 2600);
}

async function submitForm() {
  const v = validateStep(state.step);
  if (!v.ok) {
    flashMessage(v.msg);
    return;
  }

  track('incubation_form_submit_attempt', { lane: state.data.lane || state.lane });

  const submitBtn = document.getElementById('btnSubmit');
  const body = getStepContainer();
  const originalText = submitBtn ? submitBtn.textContent : '';
  if (submitBtn) {
    submitBtn.disabled = true;
    submitBtn.textContent = 'sending…';
  }

  // Build payload
  const payload = { ...state.data };

  // Clean arrays
  ['proof', 'ai_help', 'staged'].forEach(k => {
    if (Array.isArray(payload[k])) payload[k] = payload[k].join(', ');
  });

  // Add meta
  payload._submitted_at = new Date().toISOString();
  payload._source = 'oddessentials.ai incubation form';
  payload._version = '1';

  // If honeypot triggered, silently "succeed" without sending
  if (payload._honeypot_filled) {
    showSuccess(true);
    return;
  }

  try {
    const endpoint = resolveFormEndpoint();
    if (!endpoint) {
      // Dev / localhost mode: log payload so you can verify structure without network
      console.info('[Incubation] Dev mode — form payload (would be emailed):', payload);
      track('incubation_form_submitted', { lane: payload.lane, dev_mode: true });
      clearDraft();
      if (overlay) overlay.dataset.submitted = 'true';
      // Simulate network delay
      await new Promise(r => setTimeout(r, 420));
      showSuccess();
      return;
    }

    // Formspree-style: send as form data
    const formData = new FormData();
    Object.entries(payload).forEach(([k, val]) => {
      if (val != null) formData.append(k, typeof val === 'object' ? JSON.stringify(val) : val);
    });
    // Formspree special fields
    formData.append('_replyto', payload.email || '');
    formData.append('_subject', `Incubation Application — ${payload.name || 'unknown'} (${payload.lane || 'unspecified'})`);

    const res = await fetch(endpoint, {
      method: 'POST',
      body: formData,
      headers: { 'Accept': 'application/json' },
    });

    if (res.ok || res.status === 200 || res.status === 201) {
      track('incubation_form_submitted', { lane: payload.lane, success: true });
      clearDraft();
      if (overlay) overlay.dataset.submitted = 'true';
      showSuccess();
    } else {
      const text = await res.text().catch(() => '');
      throw new Error(text || `Submission failed (${res.status})`);
    }
  } catch (err) {
    console.error('Form submit error', err);
    track('incubation_form_submit_error', { error: String(err).slice(0, 120) });
    // Fallback: mailto (last resort)
    const mailto = buildMailto(payload);
    flashMessage('Direct submit failed. Opening mail client as fallback...');
    setTimeout(() => {
      window.location.href = mailto;
    }, 900);
  } finally {
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.textContent = originalText || 'submit application';
    }
  }
}

const CONTACT_EMAIL = 'hello@oddessentials.ai';

const DRAFT_KEY = 'oe_incubation_draft_v1';
const DRAFT_MAX_AGE_MS = 1000 * 60 * 60 * 24 * 14; // 14 days

function track(eventName, params = {}) {
  try {
    if (typeof window !== 'undefined' && typeof window.gtag === 'function') {
      window.gtag('event', eventName, {
        ...params,
        form: 'incubation',
        form_version: '1.0'
      });
    }
  } catch (_) {}
}

function saveDraft() {
  try {
    const payload = {
      ...state,
      _savedAt: Date.now()
    };
    localStorage.setItem(DRAFT_KEY, JSON.stringify(payload));
  } catch (_) {}
}

function loadDraft() {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || !parsed._savedAt) return null;
    if (Date.now() - parsed._savedAt > DRAFT_MAX_AGE_MS) {
      localStorage.removeItem(DRAFT_KEY);
      return null;
    }
    return parsed;
  } catch (_) {
    return null;
  }
}

function clearDraft() {
  try {
    localStorage.removeItem(DRAFT_KEY);
  } catch (_) {}
}

let draftSaveTimer = null;
function debouncedSaveDraft() {
  clearTimeout(draftSaveTimer);
  draftSaveTimer = setTimeout(() => {
    saveDraft();
  }, 650);
}

function buildMailto(data) {
  const subject = encodeURIComponent(`Incubation Application — ${data.name || ''}`);
  const body = encodeURIComponent(
    Object.entries(data)
      .filter(([k]) => !k.startsWith('_'))
      .map(([k, v]) => `${k}: ${v}`)
      .join('\n\n')
  );
  return `mailto:${CONTACT_EMAIL}?subject=${subject}&body=${body}`;
}

function showSuccess(spamTrap = false) {
  const body = getStepContainer();
  if (!body) return;

  body.innerHTML = `
    <div class="success-state">
      <div class="success-ascii">
┌───────────────────────────────┐
│  RECEIVED                     │
└───────────────────────────────┘
      </div>
      <h2>Application received.</h2>
      <p>${spamTrap
        ? 'Thank you. (Note: submission recorded locally only.)'
        : 'We review every serious application. You will hear back within 5–10 business days.'}</p>
      <p class="muted">A copy has been sent to your email if the provider confirms delivery.</p>

      <div class="success-actions">
        <button type="button" class="incubation-btn" id="btnCloseSuccess">close</button>
        <button type="button" class="incubation-btn secondary" id="btnNew">start another</button>
      </div>
    </div>
  `;

  // Hide nav buttons
  const footer = document.querySelector('.incubation-footer');
  if (footer) footer.style.display = 'none';

  body.querySelector('#btnCloseSuccess').addEventListener('click', () => {
    closeForm();
  });
  body.querySelector('#btnNew').addEventListener('click', () => {
    // reset for another
    state = { step: 0, data: {}, lane: null };
    if (footer) footer.style.display = '';
    renderCurrentStep();
  });
}

function attachNavTrigger() {
  // The link is added in index.html
  // We attach after DOM ready / nav ready
  const tryAttach = () => {
    const link = document.getElementById('incubateLink');
    if (!link) {
      // retry a few times (nav may render async-ish but it's static)
      setTimeout(tryAttach, 120);
      return;
    }
    link.addEventListener('click', (e) => {
      e.preventDefault();
      // Close nav panel cleanly if open
      const panel = document.getElementById('navPanel');
      if (panel && panel.classList.contains('open')) {
        const trigger = document.getElementById('navTrigger');
        const closeDot = panel.querySelector('.nav-header-dot');
        if (closeDot) {
          closeDot.click();
        } else if (trigger) {
          trigger.click();
        } else {
          panel.classList.remove('open', 'maximized');
          trigger && trigger.classList.remove('open');
        }
      }
      setTimeout(openForm, 220);
    });

    // Also allow keyboard activation when focused in nav
    link.setAttribute('role', 'button');
  };
  tryAttach();
}

function init() {
  // Attach trigger
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', attachNavTrigger);
  } else {
    attachNavTrigger();
  }

  // Expose for debug / future (not on window in prod ideally)
  if (typeof window !== 'undefined') {
    window.__OE_INCUBATION_DEBUG = { getState: () => state, open: openForm, close: closeForm };
  }
}

init();

export { openForm, closeForm };

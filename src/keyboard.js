// ———————————————————————— KEYBOARD NAVIGATION ————————————————————————
// Central keyboard handler, legend manager, event dispatcher.
// Dispatches 'keyboard-action' CustomEvents consumed by main.js and nav.js.
// Contract: specs/004-keyboard-nav/contracts/keyboard-events.md

const trigger = document.getElementById('navTrigger');
const panel = document.getElementById('navPanel');

if (trigger) {
  let navState = 'closed';
  let isSpaceHeld = false;
  let isBacktickHeld = false;
  let isGlitchExploding = false;

  const ac = new AbortController();
  const { signal } = ac;

  // ———————————————————————— LEGEND (REQ-3) ————————————————————————
  let legendEl = null;
  let legendFadeTimer = null;
  let legendShowTimer = null;
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const desktopMQ = matchMedia('(min-width: 768px)');

  const LEGEND_CUBE = [
    { key: 'Space', label: 'Hold cube' },
    { key: '`', label: 'Hold glitch' },
    { key: 'Enter', label: 'Menu' }
  ];
  const LEGEND_NAV = [
    { key: '\u2191\u2193', label: 'Navigate' },
    { key: 'Enter', label: 'Select' },
    { key: 'Esc', label: 'Close' }
  ];

  function buildLegendHTML(items) {
    return items.map(i =>
      `<div class="legend-item"><kbd>${i.key}</kbd><span>${i.label}</span></div>`
    ).join('');
  }

  function showLegend(duration) {
    if (!legendEl || !desktopMQ.matches) return;
    clearTimeout(legendFadeTimer);
    legendEl.style.opacity = '1';
    if (duration) {
      legendFadeTimer = setTimeout(hideLegend, duration);
    }
  }

  function hideLegend() {
    if (!legendEl) return;
    clearTimeout(legendFadeTimer);
    legendEl.style.opacity = '0';
  }

  function updateLegendContent() {
    if (!legendEl) return;
    legendEl.innerHTML = buildLegendHTML(navState === 'closed' ? LEGEND_CUBE : LEGEND_NAV);
  }

  // Create legend DOM element (desktop only)
  if (desktopMQ.matches) {
    legendEl = document.createElement('div');
    legendEl.className = 'keyboard-legend';
    legendEl.setAttribute('role', 'note');
    legendEl.setAttribute('aria-label', 'Keyboard shortcuts');
    legendEl.innerHTML = buildLegendHTML(LEGEND_CUBE);
    document.body.appendChild(legendEl);

    // Show after 3s of no mouse/touch activity
    legendShowTimer = setTimeout(() => showLegend(8000), 3000);

    // Hide on mouse/touch activity
    const hideOnPointer = () => {
      clearTimeout(legendShowTimer);
      legendShowTimer = null;
      hideLegend();
    };
    document.addEventListener('mousemove', hideOnPointer, { signal });
    document.addEventListener('touchstart', hideOnPointer, { signal });
  }

  // ———————————————————————— DISPATCH HELPER ————————————————————————
  const dispatch = (action, direction) => {
    document.dispatchEvent(new CustomEvent('keyboard-action', {
      detail: direction ? { action, direction } : { action }
    }));
  };

  // ———————————————————————— GLITCH STATE SYNC ————————————————————————
  document.addEventListener('glitch-state-change', (e) => {
    isGlitchExploding = e.detail.state === 'exploding';
  }, { signal });

  // ———————————————————————— NAV STATE SYNC (T007) ————————————————————————
  document.addEventListener('nav-state-change', (e) => {
    navState = e.detail.state;

    // Force-release spacebar if nav opens while Space is held (FR-010)
    if (navState !== 'closed' && isSpaceHeld) {
      isSpaceHeld = false;
      dispatch('space-hold-end');
    }

    // Force-release backtick if nav opens while backtick is held
    if (navState !== 'closed' && isBacktickHeld) {
      isBacktickHeld = false;
      dispatch('backtick-hold-end');
    }

    updateLegendContent();
  }, { signal });

  // ———————————————————————— KEYDOWN (T008, T012, T016) ————————————————————————
  document.addEventListener('keydown', (e) => {
    // Legend: re-show on any key press (T023)
    if (!e.repeat && legendEl && desktopMQ.matches) {
      showLegend(5000);
    }

    // Space: hold cube to center (REQ-1, T028 modifier guard)
    // e.repeat blocked: hold is a single press, not repeatable
    if (e.code === 'Space' && !e.repeat && navState === 'closed'
        && !(panel && panel.contains(document.activeElement))
        && !e.ctrlKey && !e.shiftKey && !e.altKey && !e.metaKey) {
      e.preventDefault();
      isSpaceHeld = true;
      dispatch('space-hold-start');
      return;
    }

    // Backtick: hold glitch (mirrors Space pattern)
    if (e.code === 'Backquote' && !e.repeat && navState === 'closed'
        && !isSpaceHeld && !isGlitchExploding
        && !e.ctrlKey && !e.shiftKey && !e.altKey && !e.metaKey) {
      e.preventDefault();
      isBacktickHeld = true;
      dispatch('backtick-hold-start');
      return;
    }

    // Enter: open nav panel (REQ-2, H-01: modifier guard)
    // e.repeat blocked: panel toggle is not repeatable
    if (e.key === 'Enter' && !e.repeat && navState === 'closed'
        && document.activeElement !== trigger
        && !(panel && panel.contains(document.activeElement))
        && !trigger.disabled
        && !e.ctrlKey && !e.shiftKey && !e.altKey && !e.metaKey) {
      e.preventDefault();
      dispatch('nav-toggle');
      return;
    }

    // Arrow/Home/End: navigate within open nav (REQ-6, T028: no modifier checks)
    // e.repeat ALLOWED: holding arrow keys should cycle through links (H-05)
    // Focus containment: only dispatch when focus is within panel or on body (C-01)
    if (navState !== 'closed'
        && (document.activeElement === document.body || (panel && panel.contains(document.activeElement)))) {
      switch (e.key) {
        case 'ArrowDown':
          e.preventDefault();
          dispatch('nav-focus', 'down');
          return;
        case 'ArrowUp':
          e.preventDefault();
          dispatch('nav-focus', 'up');
          return;
        case 'Home':
          e.preventDefault();
          dispatch('nav-focus', 'first');
          return;
        case 'End':
          e.preventDefault();
          dispatch('nav-focus', 'last');
          return;
      }
    }
  }, { signal, passive: false });

  // ———————————————————————— KEYUP (T009) ————————————————————————
  document.addEventListener('keyup', (e) => {
    if (e.code === 'Space' && isSpaceHeld) {
      isSpaceHeld = false;
      dispatch('space-hold-end');
    }
    if (e.code === 'Backquote' && isBacktickHeld) {
      isBacktickHeld = false;
      dispatch('backtick-hold-end');
    }
  }, { signal });

  // ———————————————————————— WINDOW BLUR (T010) ————————————————————————
  window.addEventListener('blur', () => {
    if (isSpaceHeld) {
      isSpaceHeld = false;
      dispatch('space-hold-end');
    }
    if (isBacktickHeld) {
      isBacktickHeld = false;
      dispatch('backtick-hold-end');
    }
  }, { signal });

  // Force-release backtick when Space hold starts (cube takes precedence)
  document.addEventListener('keyboard-action', (e) => {
    if (e.detail.action === 'space-hold-start' && isBacktickHeld) {
      isBacktickHeld = false;
      dispatch('backtick-hold-end');
    }
  }, { signal });

  // ———————————————————————— CLEANUP (T027) ————————————————————————
  window.addEventListener('pagehide', () => {
    clearTimeout(legendFadeTimer);
    clearTimeout(legendShowTimer);
    ac.abort();
  }, { signal });
}

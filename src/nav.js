const trigger = document.getElementById('navTrigger');
const panel = document.getElementById('navPanel');
const icon = document.getElementById('navTriggerIcon');

// Null guard: if trigger or panel is missing, do nothing — prevents TypeError
// from killing the module graph and blocking WebGL initialization in main.js
if (trigger && panel) {
  let panelState = 'closed'; // 'closed' | 'normal' | 'maximized'
  let transitioning = false;

  const dots = panel.querySelectorAll('.nav-header-dot');

  function dispatchNavState() {
    document.dispatchEvent(new CustomEvent('nav-state-change', {
      detail: { state: panelState }
    }));
  }

  function updateAria() {
    trigger.setAttribute('aria-expanded', panelState !== 'closed');
    if (panelState === 'maximized') {
      panel.setAttribute('role', 'dialog');
      panel.setAttribute('aria-modal', 'true');
      panel.setAttribute('aria-label', 'Navigation panel \u2014 maximized');
    } else {
      panel.setAttribute('role', 'navigation');
      panel.removeAttribute('aria-modal');
      panel.setAttribute('aria-label', 'Main navigation');
    }
    // Yellow dot: aria-disabled in normal state (restore has no action)
    if (dots[1]) {
      if (panelState === 'maximized') {
        dots[1].removeAttribute('aria-disabled');
      } else {
        dots[1].setAttribute('aria-disabled', 'true');
      }
    }
  }

  function openPanel() {
    if (transitioning || panelState !== 'closed') return;
    transitioning = true;
    panelState = 'normal';
    panel.classList.add('open');
    trigger.classList.add('open');
    if (icon) icon.innerHTML = '&#10005;';
    updateAria();
    dispatchNavState();
    // Haptic feedback on mobile
    if (navigator.vibrate) navigator.vibrate(15);
  }

  function closePanel() {
    if (transitioning || panelState === 'closed') return;
    transitioning = true;
    panelState = 'closed';
    panel.classList.remove('maximized');
    panel.classList.remove('open');
    trigger.classList.remove('open');
    if (icon) icon.innerHTML = '&#9776;';
    updateAria();
    dispatchNavState();
  }

  function maximizePanel() {
    if (transitioning || panelState !== 'normal') return;
    transitioning = true;
    // Phase 1: dip out
    panel.classList.add('dip-out');
    panel.addEventListener('transitionend', function onDipOut(e) {
      if (e.propertyName !== 'opacity') return;
      panel.removeEventListener('transitionend', onDipOut);
      // Phase 2: swap layout at opacity 0
      panelState = 'maximized';
      panel.classList.add('maximized');
      updateAria();
      dispatchNavState();
      // Phase 3: dip in
      panel.classList.remove('dip-out');
      panel.classList.add('dip-in');
      panel.addEventListener('transitionend', function onDipIn(e2) {
        if (e2.propertyName !== 'opacity') return;
        panel.removeEventListener('transitionend', onDipIn);
        panel.classList.remove('dip-in');
        transitioning = false;
      });
    });
  }

  function restorePanel() {
    if (transitioning || panelState !== 'maximized') return;
    transitioning = true;
    // Phase 1: dip out
    panel.classList.add('dip-out');
    panel.addEventListener('transitionend', function onDipOut(e) {
      if (e.propertyName !== 'opacity') return;
      panel.removeEventListener('transitionend', onDipOut);
      // Phase 2: swap layout at opacity 0
      panelState = 'normal';
      panel.classList.remove('maximized');
      updateAria();
      dispatchNavState();
      // Phase 3: dip in
      panel.classList.remove('dip-out');
      panel.classList.add('dip-in');
      panel.addEventListener('transitionend', function onDipIn(e2) {
        if (e2.propertyName !== 'opacity') return;
        panel.removeEventListener('transitionend', onDipIn);
        panel.classList.remove('dip-in');
        transitioning = false;
      });
    });
  }

  // Transition guard: clear flag when open/close transitions end
  panel.addEventListener('transitionend', function (e) {
    if (e.target !== panel || e.propertyName !== 'opacity') return;
    // Only clear for open/close (not dip — dip has its own handlers)
    if (!panel.classList.contains('dip-out') && !panel.classList.contains('dip-in')) {
      transitioning = false;
    }
  });

  // Trigger button: open when closed, close from any open state (FR-009)
  trigger.addEventListener('click', function (e) {
    e.stopPropagation();
    if (panelState === 'closed') {
      openPanel();
    } else {
      closePanel();
    }
  });

  // Dot click handlers
  if (dots[0]) dots[0].addEventListener('click', function (e) { e.stopPropagation(); closePanel(); });
  if (dots[1]) dots[1].addEventListener('click', function (e) { e.stopPropagation(); restorePanel(); });
  if (dots[2]) dots[2].addEventListener('click', function (e) { e.stopPropagation(); maximizePanel(); });

  // Close on outside click (normal state only — maximized covers viewport)
  document.addEventListener('click', function (e) {
    if (panelState === 'normal' && !panel.contains(e.target) && e.target !== trigger) {
      closePanel();
    }
  });

  // Close on Escape from any open state, return focus to trigger (FR-010)
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && panelState !== 'closed') {
      closePanel();
      trigger.focus();
    }
  });

  // Focus trap in maximized state (FR-022)
  panel.addEventListener('keydown', function (e) {
    if (panelState !== 'maximized' || e.key !== 'Tab') return;
    const focusables = panel.querySelectorAll('button:not([disabled]), a[href]');
    if (focusables.length === 0) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  });

  // Prevent nav clicks from closing panel (let them navigate)
  panel.addEventListener('click', function (e) {
    e.stopPropagation();
  });

  trigger.disabled = false;
}

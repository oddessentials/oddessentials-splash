const trigger = document.getElementById('navTrigger');
const panel = document.getElementById('navPanel');
const icon = document.getElementById('navTriggerIcon');

// Null guard: if trigger or panel is missing, do nothing — prevents TypeError
// from killing the module graph and blocking WebGL initialization in main.js
if (trigger && panel) {
  let panelState = 'closed'; // 'closed' | 'normal' | 'maximized'
  let transitioning = false;

  const kbAc = new AbortController();
  let navLinks = [];
  let activeNavIndex = -1;
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let openTransitionHandler = null;
  let openSafetyTimer = null;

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

  function initNavLinks() {
    navLinks = Array.from(panel.querySelectorAll('.nav-link'));
    activeNavIndex = -1;
    navLinks.forEach((link, i) => {
      link.setAttribute('tabindex', i === 0 ? '0' : '-1');
    });
  }

  function resetNavLinks() {
    navLinks.forEach(link => link.removeAttribute('tabindex'));
    activeNavIndex = -1;
    navLinks = [];
  }

  function setActiveLink(index) {
    if (navLinks.length === 0) return;
    index = Math.max(0, Math.min(index, navLinks.length - 1));
    if (activeNavIndex >= 0 && activeNavIndex < navLinks.length) {
      navLinks[activeNavIndex].setAttribute('tabindex', '-1');
    }
    activeNavIndex = index;
    navLinks[activeNavIndex].setAttribute('tabindex', '0');
    navLinks[activeNavIndex].focus();
    navLinks[activeNavIndex].scrollIntoView({
      block: 'nearest',
      behavior: reducedMotion.matches ? 'instant' : 'smooth'
    });
  }

  // Schedule auto-focus on first link after panel open transition (FR-006, FR-011)
  function scheduleAutoFocus() {
    openTransitionHandler = (te) => {
      if (te.propertyName !== 'opacity') return;
      panel.removeEventListener('transitionend', openTransitionHandler);
      openTransitionHandler = null;
      clearTimeout(openSafetyTimer);
      openSafetyTimer = null;
      if (activeNavIndex === -1) setActiveLink(0);
    };
    panel.addEventListener('transitionend', openTransitionHandler);
    // Safety timeout: 400ms exceeds the 350ms opacity transition, ensuring
    // auto-focus fires even if transitionend is lost (e.g., interrupted transition)
    openSafetyTimer = setTimeout(() => {
      if (openTransitionHandler) {
        panel.removeEventListener('transitionend', openTransitionHandler);
        openTransitionHandler = null;
      }
      openSafetyTimer = null;
      if (activeNavIndex === -1) setActiveLink(0);
    }, 400);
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
    initNavLinks();
    // Auto-focus first link for keyboard-initiated opens (FR-006, FR-007, FR-008)
    if (trigger.matches(':focus-visible')) scheduleAutoFocus();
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
    // Clean up auto-focus listener and safety timeout (FR-010)
    if (openTransitionHandler) {
      panel.removeEventListener('transitionend', openTransitionHandler);
      openTransitionHandler = null;
    }
    if (openSafetyTimer) {
      clearTimeout(openSafetyTimer);
      openSafetyTimer = null;
    }
    resetNavLinks();
  }

  function maximizePanel() {
    if (transitioning || panelState !== 'normal') return;
    transitioning = true;
    // Safety timeout: prevent transitioning from getting permanently stuck if
    // transitionend never fires (e.g., prefers-reduced-motion with near-zero duration)
    const safetyTimer = setTimeout(() => { transitioning = false; }, 600);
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
        clearTimeout(safetyTimer);
        transitioning = false;
      });
    });
  }

  function restorePanel() {
    if (transitioning || panelState !== 'maximized') return;
    transitioning = true;
    // Safety timeout: prevent transitioning from getting permanently stuck
    const safetyTimer = setTimeout(() => { transitioning = false; }, 600);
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
        clearTimeout(safetyTimer);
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

  // Sync activeNavIndex when a link receives focus via Tab or mouse click
  panel.addEventListener('focusin', (e) => {
    const index = navLinks.indexOf(e.target);
    if (index !== -1) activeNavIndex = index;
  }, { signal: kbAc.signal });

  // ———————————————————————— KEYBOARD ACTION HANDLER (T006) ————————————————————————
  document.addEventListener('keyboard-action', (e) => {
    const { action, direction } = e.detail;

    if (action === 'nav-toggle') {
      openPanel();
      // Auto-focus first link for keyboard-initiated open (FR-011)
      if (panelState !== 'closed') scheduleAutoFocus();
      return;
    }

    if (action === 'nav-focus') {
      if (navLinks.length === 0) return;
      if (activeNavIndex === -1) {
        setActiveLink(direction === 'up' || direction === 'last' ? navLinks.length - 1 : 0);
        return;
      }
      switch (direction) {
        case 'down':
          setActiveLink((activeNavIndex + 1) % navLinks.length);
          break;
        case 'up':
          setActiveLink((activeNavIndex - 1 + navLinks.length) % navLinks.length);
          break;
        case 'first':
          setActiveLink(0);
          break;
        case 'last':
          setActiveLink(navLinks.length - 1);
          break;
      }
    }
  }, { signal: kbAc.signal });

  window.addEventListener('pagehide', () => kbAc.abort(), { signal: kbAc.signal });

  trigger.disabled = false;
}

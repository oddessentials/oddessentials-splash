const trigger = document.getElementById('navTrigger');
const panel = document.getElementById('navPanel');
const icon = document.getElementById('navTriggerIcon');

// Null guard: if trigger or panel is missing, do nothing — prevents TypeError
// from killing the module graph and blocking WebGL initialization in main.js
if (trigger && panel) {
  let isOpen = false;

  function toggleNav() {
    isOpen = !isOpen;
    panel.classList.toggle('open', isOpen);
    trigger.classList.toggle('open', isOpen);
    trigger.setAttribute('aria-expanded', isOpen);

    // Morph icon: hamburger <-> X
    if (icon) icon.innerHTML = isOpen ? '&#10005;' : '&#9776;';

    // Haptic feedback on mobile
    if (isOpen && navigator.vibrate) navigator.vibrate(15);
  }

  trigger.addEventListener('click', function (e) {
    e.stopPropagation();
    toggleNav();
  });

  // Close on outside click
  document.addEventListener('click', function (e) {
    if (isOpen && !panel.contains(e.target) && e.target !== trigger) {
      toggleNav();
    }
  });

  // Close on Escape
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && isOpen) {
      toggleNav();
      trigger.focus();
    }
  });

  // Prevent nav clicks from closing panel (let them navigate)
  panel.addEventListener('click', function (e) {
    e.stopPropagation();
  });

  trigger.disabled = false;
}

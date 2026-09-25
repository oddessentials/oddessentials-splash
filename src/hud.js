const loadingEl = document.getElementById("loading");
const bootEl = document.getElementById("boot");
const hud = document.getElementById("hud");
const taglineEl = document.getElementById("hudTagline");
const hintEl = document.getElementById("hudHint");
const ring = document.getElementById("holdRing");
const ringFill = ring && ring.querySelector(".hold-ring-fill");
const liveRegion = document.querySelector('[aria-live="polite"]');

const BOOT_LINES = [
  "> boot oddessentials.ai",
  "> mount glyph atlas ........ ok",
  "> spin up cube ............. ok",
  "> ready_"
];
const TAGLINE = "force multipliers for small businesses.";
const HINT_KEY = "oe_hold_hint_seen";
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

if (loadingEl && bootEl && hud) {
  const ac = new AbortController();
  const { signal } = ac;
  let bootDone = false;
  let skipRequested = false;
  let holdSeen = false;
  let hintTimer = 0;
  let hintShown = false;
  try { holdSeen = localStorage.getItem(HINT_KEY) === "1"; } catch { /* storage unavailable */ }

  const gtagEvent = (name, params) => { if (typeof window.gtag === "function") window.gtag("event", name, params); };
  const track = (name, params) => { try { gtagEvent(name, params); } catch { /* analytics never blocks */ } };

  function typeText(el, text, cps) {
    return new Promise((resolve) => {
      if (reducedMotion.matches || skipRequested) { el.textContent = text; resolve(); return; }
      let i = 0;
      const step = () => {
        if (skipRequested) { el.textContent = text; resolve(); return; }
        i++;
        el.textContent = text.slice(0, i);
        if (i >= text.length) resolve();
        else setTimeout(step, 1000 / cps + (Math.random() - 0.5) * 12);
      };
      step();
    });
  }

  async function runBoot() {
    bootEl.textContent = "";
    for (const line of BOOT_LINES) {
      const row = document.createElement("div");
      bootEl.appendChild(row);
      await typeText(row, line, 70);
      if (!skipRequested && !reducedMotion.matches) await new Promise(r => setTimeout(r, 90));
    }
    finishBoot();
  }

  function finishBoot() {
    if (bootDone) return;
    bootDone = true;
    loadingEl.classList.add("done");
    setTimeout(() => loadingEl.remove(), 700);
    document.dispatchEvent(new CustomEvent("boot-complete", { detail: {} }));
    hud.removeAttribute("aria-hidden");
    hud.classList.add("visible");
    if (taglineEl) typeText(taglineEl, TAGLINE, 32);
    if (!holdSeen && hintEl) {
      hintTimer = setTimeout(() => {
        hintEl.hidden = false;
        requestAnimationFrame(() => hintEl.classList.add("visible"));
        hintShown = true;
        track("hold_hint_shown");
      }, 3500);
    }
  }

  function dismissHint() {
    clearTimeout(hintTimer);
    if (hintEl && !hintEl.hidden) {
      hintEl.classList.remove("visible");
      setTimeout(() => { hintEl.hidden = true; }, 500);
    }
    if (!holdSeen) {
      holdSeen = true;
      try { localStorage.setItem(HINT_KEY, "1"); } catch { /* storage unavailable */ }
    }
  }

  document.addEventListener("scene-ready", () => { runBoot(); }, { signal, once: true });

  const skip = () => { if (!bootDone) skipRequested = true; };
  document.addEventListener("keydown", skip, { signal });
  document.addEventListener("pointerdown", skip, { signal });

  let ringActive = false;
  document.addEventListener("hold-progress", (e) => {
    const { progress, x, y } = e.detail;
    if (!ring || !ringFill) return;
    if (progress > 0 && !ringActive) {
      ringActive = true;
      ring.classList.add("active");
      if (hintShown || !holdSeen) dismissHint();
      track("cube_hold_start");
    } else if (progress <= 0 && ringActive) {
      ringActive = false;
      ring.classList.remove("active");
    }
    ring.style.setProperty("--ring-x", `${x}px`);
    ring.style.setProperty("--ring-y", `${y}px`);
    ringFill.style.strokeDashoffset = String(283 * (1 - Math.min(1, progress)));
  }, { signal });

  document.addEventListener("cube-state-change", (e) => {
    if (e.detail.state === "exploding") {
      track("cube_hold_complete");
      hud.classList.add("exit");
      if (ring) ring.classList.add("complete");
    }
  }, { signal });

  document.addEventListener("nav-state-change", (e) => {
    hud.classList.toggle("dimmed", e.detail.state !== "closed");
  }, { signal });

  window.addEventListener("pagehide", () => { clearTimeout(hintTimer); ac.abort(); }, { signal });

  if (liveRegion && !liveRegion.textContent) liveRegion.textContent = "";
}

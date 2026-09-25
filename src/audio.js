const toggle = document.getElementById("hudAudio");
const STORE_KEY = "oe_audio";

if (toggle) {
  const ac = new AbortController();
  const { signal } = ac;
  let ctx = null;
  let master = null;
  let enabled = false;
  let hum = null;
  try { enabled = localStorage.getItem(STORE_KEY) === "1"; } catch { /* storage unavailable */ }

  function ensureContext() {
    if (ctx) { if (ctx.state === "suspended") ctx.resume(); return ctx; }
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    ctx = new Ctx();
    master = ctx.createGain();
    master.gain.value = 0.4;
    master.connect(ctx.destination);
    return ctx;
  }

  function render() {
    toggle.setAttribute("aria-pressed", String(enabled));
    toggle.setAttribute("aria-label", enabled ? "Sound on" : "Sound off");
    toggle.textContent = enabled ? "[ sound: on ]" : "[ sound: off ]";
  }

  function tick(freq = 1400, dur = 0.03, gain = 0.12) {
    if (!enabled || !ensureContext()) return;
    const t = ctx.currentTime;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = "square";
    o.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(master);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  let noiseBuffer = null;
  function crack(intensity = 1) {
    if (!enabled || !ensureContext()) return;
    const t = ctx.currentTime;
    if (!noiseBuffer) {
      noiseBuffer = ctx.createBuffer(1, ctx.sampleRate * 0.4, ctx.sampleRate);
      const d = noiseBuffer.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 2);
    }
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.setValueAtTime(2600, t);
    bp.frequency.exponentialRampToValueAtTime(400, t + 0.3);
    bp.Q.value = 0.8;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.5 * intensity, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);
    src.connect(bp).connect(g).connect(master);
    src.start(t);
    const thump = ctx.createOscillator();
    const tg = ctx.createGain();
    thump.type = "sine";
    thump.frequency.setValueAtTime(90, t);
    thump.frequency.exponentialRampToValueAtTime(35, t + 0.25);
    tg.gain.setValueAtTime(0.35 * intensity, t);
    tg.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
    thump.connect(tg).connect(master);
    thump.start(t);
    thump.stop(t + 0.35);
  }

  function setHum(progress) {
    if (progress <= 0) {
      if (!hum) return;
      const t = ctx.currentTime;
      const { o, o2, g } = hum;
      g.gain.cancelScheduledValues(t);
      g.gain.setValueAtTime(g.gain.value, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.15);
      o.stop(t + 0.2);
      o2.stop(t + 0.2);
      hum = null;
      return;
    }
    if (!enabled || !ensureContext()) return;
    const t = ctx.currentTime;
    if (!hum) {
      const o = ctx.createOscillator();
      const o2 = ctx.createOscillator();
      const f = ctx.createBiquadFilter();
      const g = ctx.createGain();
      o.type = "sawtooth";
      o2.type = "sawtooth";
      o2.detune.value = 7;
      f.type = "lowpass";
      f.frequency.value = 300;
      g.gain.setValueAtTime(0.0001, t);
      o.connect(f);
      o2.connect(f);
      f.connect(g).connect(master);
      o.start(t);
      o2.start(t);
      hum = { o, o2, f, g };
    }
    const freq = 48 + progress * progress * 180;
    hum.o.frequency.setTargetAtTime(freq, t, 0.05);
    hum.o2.frequency.setTargetAtTime(freq * 1.5, t, 0.05);
    hum.f.frequency.setTargetAtTime(300 + progress * 2600, t, 0.05);
    hum.g.gain.setTargetAtTime(0.04 + progress * 0.22, t, 0.05);
  }

  toggle.addEventListener("click", () => {
    enabled = !enabled;
    try { localStorage.setItem(STORE_KEY, enabled ? "1" : "0"); } catch { /* storage unavailable */ }
    render();
    if (enabled) { ensureContext(); tick(1800, 0.05, 0.15); }
    else setHum(0);
  }, { signal });

  const wake = () => { if (enabled) ensureContext(); };
  document.addEventListener("pointerdown", wake, { signal });
  document.addEventListener("keydown", wake, { signal });

  document.addEventListener("hold-progress", (e) => setHum(e.detail.progress), { signal });
  document.addEventListener("cube-state-change", (e) => { if (e.detail.state === "exploding") { setHum(0); crack(1); } }, { signal });
  document.addEventListener("glitch-state-change", (e) => { if (e.detail.state === "exploding") crack(0.8); }, { signal });
  document.addEventListener("lightning-strike", (e) => crack(0.25 + 0.5 * (e.detail.intensity || 0.5)), { signal });
  document.addEventListener("nav-state-change", () => tick(1200, 0.035, 0.1), { signal });
  document.addEventListener("boot-complete", () => tick(880, 0.08, 0.08), { signal });

  window.addEventListener("pagehide", () => { ac.abort(); if (ctx) ctx.close(); }, { signal });
  render();
}

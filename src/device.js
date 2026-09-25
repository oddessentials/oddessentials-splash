const coarse = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
const touch = typeof window !== 'undefined' && 'ontouchstart' in window;
const small = typeof window !== 'undefined' && window.innerWidth < 768;
const ua = typeof navigator !== 'undefined' &&
  /Mobi|Android|iPhone|iPad|iPod|webOS|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);

export const isMobile = coarse || touch || small || ua;

export const DESKTOP_PRESET = {
  maxDpr: 2,
  antialias: true,
  particleCount: 800,
  particleScale: 0.14,
  goldenScale: 0.3,
  bloom: { strength: 0.9, radius: 0.4, threshold: 0.6 },
  maxAnisotropy: Infinity,
  glitchMaxLines: 20,
  glitchMaxNoise: 1.0,
  reflections: true,
  postAmount: 1.0
};

export const MOBILE_PRESET = {
  maxDpr: 1.5,
  antialias: false,
  particleCount: 300,
  particleScale: 0.18,
  goldenScale: 0.38,
  bloom: { strength: 0.6, radius: 0.4, threshold: 0.85 },
  maxAnisotropy: 4,
  glitchMaxLines: 8,
  glitchMaxNoise: 0.5,
  reflections: false,
  postAmount: 0.6
};

export const PRESET = isMobile ? MOBILE_PRESET : DESKTOP_PRESET;

import { test, expect } from '@playwright/test';
import { freezeAnimations } from '../helpers/animation-freeze.js';

/**
 * Visual regression tests: 3 viewports × 3 states + reduced-motion variant.
 *
 * All tests use freezeAnimations() BEFORE page.goto() for fully deterministic baselines.
 * addInitScript intercepts RAF/setInterval/CSS animations from the very first frame,
 * eliminating timing-dependent scene state. The WebGL canvas renders minimally (1 frame,
 * reveal≈0) but this is consistent across runs. These tests primarily catch CSS/DOM
 * regressions from the extraction, not WebGL rendering correctness.
 *
 * States:
 *   1. loading-visible  — loading overlay visible (black bg + green text)
 *   2. nav-closed       — after loading overlay removed, default state
 *   3. nav-open         — nav panel open after clicking trigger
 *   4. reduced-motion   — nav-closed state with prefers-reduced-motion: reduce
 *
 * Viewport is set per project in playwright.config.ts (320x568, 768x1024, 1440x900).
 * Screenshots are compared against baselines within 0.1% diff threshold (maxDiffPixelRatio: 0.001).
 */

test.describe('Visual regression', () => {
  test('loading-visible', async ({ page }) => {
    await freezeAnimations(page);
    await page.goto('/');

    // Wait for the loading element to be in the DOM and visible
    await page.waitForSelector('#loading', { state: 'visible' });

    await expect(page).toHaveScreenshot('loading-visible.png');
  });

  test('nav-closed', async ({ page }) => {
    await freezeAnimations(page);
    await page.goto('/');

    // Loading screen removed via setTimeout (unaffected by freeze) after 1200ms
    await page.waitForSelector('#loading', { state: 'detached', timeout: 10000 });

    await expect(page).toHaveScreenshot('nav-closed.png');
  });

  test('nav-open', async ({ page }) => {
    await freezeAnimations(page);
    await page.goto('/');

    await page.waitForSelector('#loading', { state: 'detached', timeout: 10000 });

    // Click handler is DOM-event-based, works without RAF
    await page.click('#navTrigger');

    // Panel opens via CSS class toggle; transition frozen to 0s by injected CSS
    await page.waitForSelector('.nav-panel.open', { state: 'visible', timeout: 5000 });

    await expect(page).toHaveScreenshot('nav-open.png');
  });

  test('reduced-motion — nav-closed', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await freezeAnimations(page);
    await page.goto('/');

    await page.waitForSelector('#loading', { state: 'detached', timeout: 10000 });

    await expect(page).toHaveScreenshot('nav-closed-reduced-motion.png');
  });
});

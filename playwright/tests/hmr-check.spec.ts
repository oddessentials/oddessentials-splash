import { test, expect } from '@playwright/test';
import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';

/**
 * HMR scripted check (FR-013).
 *
 * Verifies that CSS changes applied via Vite HMR update the page
 * in-place (computed style changes) without triggering a full page reload
 * (no beforeunload/unload, no location change).
 *
 * Uses a separate webServer config for the Vite dev server (port 5173).
 * baseURL is overridden to http://localhost:5173 for this test file.
 * Original src/styles.css is restored in afterEach/finally.
 */

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const STYLES_CSS = path.resolve(__dirname, '../../src/styles.css');
const TEST_BORDER_COLOR = 'rgb(255, 0, 128)';
const NAV_TRIGGER_SELECTOR = '#navTrigger';

let originalCss: string | null = null;

test.use({ baseURL: 'http://localhost:5173' });

test.beforeEach(async () => {
  originalCss = fs.readFileSync(STYLES_CSS, 'utf8');
});

test.afterEach(async () => {
  // Restore original CSS in all cases (including test interruption)
  if (originalCss !== null) {
    try {
      fs.writeFileSync(STYLES_CSS, originalCss, 'utf8');
    } catch {
      // Best-effort restore; log but do not rethrow
      console.error('[hmr-check] Failed to restore src/styles.css');
    }
    originalCss = null;
  }
});

test('CSS HMR updates computed style without page reload', async ({ page }) => {
  // Navigate to dev server
  await page.goto('/');

  // Wait for page to be interactive (loading overlay gone)
  await page.waitForSelector('#loading', { state: 'detached', timeout: 15000 });

  // Register beforeunload and unload listeners to detect full page reload
  await page.evaluate(() => {
    (window as Window & { __hmrReloadDetected?: boolean }).__hmrReloadDetected = false;
    window.addEventListener('beforeunload', () => {
      (window as Window & { __hmrReloadDetected?: boolean }).__hmrReloadDetected = true;
    });
    window.addEventListener('unload', () => {
      (window as Window & { __hmrReloadDetected?: boolean }).__hmrReloadDetected = true;
    });
  });

  // Capture initial location
  const initialUrl = page.url();

  // Edit src/styles.css: change .nav-trigger border-color to test value
  const updatedCss = (originalCss as string).replace(
    /\.nav-trigger\s*\{([^}]*)\}/s,
    (match: string) => {
      if (match.includes('border-color')) {
        return match.replace(/border-color\s*:[^;]+;/, `border-color: ${TEST_BORDER_COLOR};`);
      }
      // Insert border-color before closing brace if not present
      return match.replace(/\}$/, `  border-color: ${TEST_BORDER_COLOR};\n}`);
    }
  );
  fs.writeFileSync(STYLES_CSS, updatedCss, 'utf8');

  // Wait for computed style to reflect the new border-color on the nav trigger
  await expect(async () => {
    const borderColor = await page.$eval(NAV_TRIGGER_SELECTOR, (el: Element) => {
      return window.getComputedStyle(el).borderColor;
    });
    expect(borderColor).toBe(TEST_BORDER_COLOR);
  }).toPass({ timeout: 10000, intervals: [300, 500, 500, 500, 1000] });

  // Assert no reload occurred
  const reloadDetected = await page.evaluate(() => {
    return (window as Window & { __hmrReloadDetected?: boolean }).__hmrReloadDetected ?? false;
  });
  expect(reloadDetected, 'Full page reload was triggered — HMR failed').toBe(false);

  // Assert location unchanged
  expect(page.url(), 'Page navigated away — unexpected location change').toBe(initialUrl);
});

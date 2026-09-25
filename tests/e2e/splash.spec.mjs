import { test, expect } from "@playwright/test";

test("built splash boots: WebGL canvas, boot sequence, HUD, hint, no page errors, no domain-lock redirect", async ({ page, baseURL }) => {
  const pageErrors = [];
  page.on("pageerror", (e) => pageErrors.push(String(e)));

  await page.goto("/");

  await expect(page.locator('canvas[role="img"]')).toBeAttached({ timeout: 15_000 });
  await expect(page.locator("#boot")).toContainText("ready", { timeout: 15_000 });
  await expect(page.locator("#loading")).toHaveCount(0, { timeout: 15_000 });
  await expect(page.locator("#hud")).toHaveClass(/visible/, { timeout: 5_000 });
  await expect(page.locator("#hudCta")).toHaveAttribute("href", "/apply/");
  await expect(page.locator("#hudTagline")).toContainText("force multipliers", { timeout: 10_000 });
  await expect(page.locator("#hudHint")).toHaveClass(/visible/, { timeout: 12_000 });
  await expect(page.locator("#navTrigger")).toBeEnabled();

  const hasGl = await page.evaluate(() => {
    const c = document.querySelector('canvas[role="img"]');
    return !!(c && (c.getContext("webgl2") || c.getContext("webgl")));
  });
  expect(hasGl).toBe(true);

  expect(page.url().startsWith(baseURL)).toBe(true);
  expect(pageErrors).toEqual([]);
});

test("sound toggle is opt-in and persists", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("#hud")).toHaveClass(/visible/, { timeout: 20_000 });
  const toggle = page.locator("#hudAudio");
  await expect(toggle).toHaveAttribute("aria-pressed", "false");
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-pressed", "true");
  await page.reload();
  await expect(page.locator("#hud")).toHaveClass(/visible/, { timeout: 20_000 });
  await expect(page.locator("#hudAudio")).toHaveAttribute("aria-pressed", "true");
});

test("apply page boots without the vendor chunk", async ({ page }) => {
  const pageErrors = [];
  page.on("pageerror", (e) => pageErrors.push(String(e)));
  await page.goto("/apply/");
  await expect(page.locator("form")).toBeAttached();
  expect(pageErrors).toEqual([]);
});

import { test, expect } from "@playwright/test";

test("built splash boots: WebGL canvas, loading overlay gone, no page errors, no domain-lock redirect", async ({ page, baseURL }) => {
  const pageErrors = [];
  page.on("pageerror", (e) => pageErrors.push(String(e)));

  await page.goto("/");

  await expect(page.locator('canvas[role="img"]')).toBeAttached({ timeout: 15_000 });
  await expect(page.locator("#loading")).toHaveCount(0, { timeout: 15_000 });
  await expect(page.locator("#navTrigger")).toBeEnabled();

  const hasGl = await page.evaluate(() => {
    const c = document.querySelector('canvas[role="img"]');
    return !!(c && (c.getContext("webgl2") || c.getContext("webgl")));
  });
  expect(hasGl).toBe(true);

  await page.waitForTimeout(1500);
  expect(page.url().startsWith(baseURL)).toBe(true);
  expect(pageErrors).toEqual([]);
});

test("apply page boots without the vendor chunk", async ({ page }) => {
  const pageErrors = [];
  page.on("pageerror", (e) => pageErrors.push(String(e)));
  await page.goto("/apply/");
  await expect(page.locator("form")).toBeAttached();
  expect(pageErrors).toEqual([]);
});

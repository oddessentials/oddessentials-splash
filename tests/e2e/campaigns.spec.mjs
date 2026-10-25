import { test, expect } from "@playwright/test";

test.use({ reducedMotion: "reduce" });

test.beforeEach(async ({ page }) => {
  await page.route(/googletagmanager\.com|google-analytics\.com/, (route) => route.abort());
});

const PAGES = [
  { path: "/ai-slop/", lane: "ai-slop", ready: ["#stage", "data-state", "solid"] },
  { path: "/ai-alchemy/", lane: "ai-alchemy", ready: null },
  { path: "/ai-911/", lane: "ai-911", ready: ["#monitor", "data-state", "stable"] }
];

for (const { path, lane, ready } of PAGES) {
  test(`${path} loads cleanly and every apply CTA deep-links the ${lane} lane`, async ({ page }) => {
    const pageErrors = [];
    page.on("pageerror", (e) => pageErrors.push(String(e)));
    await page.goto(path);
    await expect(page.locator("h1")).toBeVisible();
    if (ready) await expect(page.locator(ready[0])).toHaveAttribute(ready[1], ready[2]);

    const hrefs = await page.locator('a[href^="/apply/"]').evaluateAll((as) => as.map((a) => a.getAttribute("href")));
    expect(hrefs.length).toBeGreaterThan(0);
    for (const href of hrefs) expect(href).toBe(`/apply/?lane=${lane}`);
    expect(pageErrors).toEqual([]);
  });

  test(`/apply/?lane=${lane} preselects the lane and shows its branch`, async ({ page }) => {
    await page.goto(`/apply/?lane=${lane}`);
    await expect(page.locator(`input[name="lane"][value="${lane}"]`)).toBeChecked();
    await expect(page.locator(`.branch[data-lanes="${lane}"]`)).not.toHaveAttribute("hidden", "");
  });
}

test("/apply/ ignores an unknown lane", async ({ page }) => {
  await page.goto("/apply/?lane=nope");
  await expect(page.locator('input[name="lane"]:checked')).toHaveCount(0);
});

test("/vote/ takes one vote per browser and posts the choice with its source", async ({ page }) => {
  const posts = [];
  await page.route("**/vote-submit", async (route) => {
    posts.push(route.request().postDataJSON());
    await route.fulfill({ status: 200, contentType: "application/json", body: '{"ok":true}' });
  });

  await page.goto("/vote/?src=linkedin");
  await expect(page.locator("button[name=choice]")).toHaveCount(3);
  await page.locator('button[value="alchemy"]').click();

  await expect(page.locator("#ballot")).toHaveAttribute("data-voted", "alchemy");
  await expect(page.locator(".opt.chosen .go")).toHaveAttribute("href", "/ai-alchemy/");
  await expect.poll(() => posts.length).toBe(1);
  expect(posts[0]).toEqual({ choice: "alchemy", src: "linkedin", website: "" });

  await page.reload();
  await expect(page.locator("#ballot")).toHaveAttribute("data-voted", "alchemy");
  await expect(page.locator('button[value="slop"]')).toHaveAttribute("aria-disabled", "true");
  await page.locator('button[value="slop"]').click({ force: true });
  await expect(page.locator("#ballot")).toHaveAttribute("data-voted", "alchemy");
  expect(posts.length).toBe(1);
});

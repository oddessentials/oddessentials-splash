/**
 * Freezes all animations via page.addInitScript() — must be called BEFORE page.goto().
 * addInitScript registers a script that runs before any page scripts on the NEXT navigation.
 *
 * Use this for pre-navigation freeze (e.g., capturing loading screen state).
 * For freezing an already-loaded page, use freezeCurrentPage() instead.
 *
 * @param {import('@playwright/test').Page} page
 */
export async function freezeAnimations(page) {
  await page.addInitScript(() => {
    // (a) Override requestAnimationFrame — fire first callback only, then halt
    const _raf = window.requestAnimationFrame.bind(window);
    let _rafIdCounter = 1;
    let _rafFired = false;
    window.requestAnimationFrame = (callback) => {
      const id = _rafIdCounter++;
      if (!_rafFired) {
        _rafFired = true;
        _raf((timestamp) => { callback(timestamp); });
      }
      return id;
    };
    window.cancelAnimationFrame = () => {};

    // (b) Override setInterval — no-op to prevent texture cycling mutations
    let _intervalIdCounter = 10000;
    window.setInterval = () => _intervalIdCounter++;
    window.clearInterval = () => {};

    // (c) Inject CSS to pause all CSS animations and transitions
    const style = document.createElement('style');
    style.id = '__playwright_freeze_animations__';
    style.textContent =
      '*, *::before, *::after { animation-play-state: paused !important; transition-duration: 0s !important; }';
    const inject = () => {
      (document.head || document.documentElement).appendChild(style);
    };
    if (document.head) {
      inject();
    } else {
      document.addEventListener('DOMContentLoaded', inject, { once: true });
    }
  });
}

/**
 * Freezes all animations on an already-loaded page via page.evaluate().
 * Use this AFTER page.goto() and after the page has reached the desired state
 * (e.g., loading screen removed, nav panel opened) but BEFORE taking a screenshot.
 *
 * This is the correct approach for post-load tests because addInitScript only
 * affects subsequent navigations, not the current page.
 *
 * @param {import('@playwright/test').Page} page
 */
export async function freezeCurrentPage(page) {
  await page.evaluate(() => {
    // (a) Stop RAF loop — no more animation frames will be scheduled
    window.requestAnimationFrame = () => 0;
    window.cancelAnimationFrame = () => {};

    // (b) Clear all existing intervals (stops texture cycling) and prevent new ones
    const highestId = window.setInterval(() => {}, 99999);
    for (let i = 1; i <= highestId; i++) window.clearInterval(i);
    window.setInterval = () => 0;
    window.clearInterval = () => {};

    // (c) Inject CSS to pause CSS animations and transitions (if not already present)
    if (!document.getElementById('__playwright_freeze_animations__')) {
      const style = document.createElement('style');
      style.id = '__playwright_freeze_animations__';
      style.textContent =
        '*, *::before, *::after { animation-play-state: paused !important; transition-duration: 0s !important; }';
      document.head.appendChild(style);
    }
  });
}

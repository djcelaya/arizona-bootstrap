import { test, expect } from '@playwright/test';
import fs from 'fs';

// Compares every docs page between two locally served builds: "before" (the
// PR's base) and "after" (the PR). scripts/fork-vr.sh runs this spec twice:
// once with VR_PASS=before and --update-snapshots=all to record the base
// screenshots, then with VR_PASS=after to compare against them.
//
// Based on upstream's tests/visual-regression.spec.ts, with these changes for
// running reliably on every PR:
// - offline: only the two local builds load. Web fonts and CDN scripts
//   (Masonry, Chart.js) load at unpredictable times, which made layouts
//   differ between shots, so both sides render with fallback fonts and
//   without those scripts. Set VR_ALLOW_EXTERNAL=1 to load them anyway;
// - fork-vr/screenshot.css un-sticks the docs sidebar and table of contents,
//   whose scroll position varied during full-page screenshots;
// - animations and the text caret are frozen (playwright.fork-vr.config.ts);
// - redirect pages are left out (fork-vr/global-setup.ts);
// - a page missing from the base build is reported as new, not as an error.
const BEFORE_URL = process.env.VR_BEFORE_URL;
const AFTER_URL = process.env.VR_AFTER_URL;
const PASS = process.env.VR_PASS;
const PAGES_FILE = process.env.VR_PAGES_FILE;
const ALLOW_EXTERNAL = process.env.VR_ALLOW_EXTERNAL === '1';

if (!BEFORE_URL || !AFTER_URL || !PAGES_FILE) {
  throw new Error('Set VR_BEFORE_URL, VR_AFTER_URL and VR_PAGES_FILE (scripts/fork-vr.sh does this).');
}
if (PASS !== 'before' && PASS !== 'after') {
  throw new Error("Set VR_PASS to 'before' or 'after'.");
}

const targetBase = (PASS === 'before' ? BEFORE_URL : AFTER_URL).replace(/\/$/, '');
const pages: string[] = JSON.parse(fs.readFileSync(PAGES_FILE, 'utf-8'));

for (const pagePath of pages) {
  test(`screenshot: ${pagePath}`, async ({ page }) => {
    const snapshotName = `${pagePath.replace(/\//g, '-').replace(/^-/, '') || 'index'}.png`;

    // Ask Playwright for the file path: it rewrites names (5.3 becomes 5-3).
    const baseline = test.info().snapshotPath(snapshotName, { kind: 'screenshot' });
    if (PASS === 'after' && !fs.existsSync(baseline)) {
      test.info().annotations.push({ type: 'new-page', description: pagePath });
      test.skip(true, 'New page: not in the base build');
    }

    if (!ALLOW_EXTERNAL) {
      const local = new URL(targetBase).host;
      await page.route('**/*', (route) =>
        new URL(route.request().url()).host === local ? route.continue() : route.abort(),
      );
    }

    const response = await page.goto(`${targetBase}${pagePath}`, { waitUntil: 'load' });
    if (!response || response.status() === 404) {
      // Before pass: the page doesn't exist in the base build yet.
      test.skip(true, 'Page not found');
    }
    expect(response!.status(), `HTTP status for ${pagePath}`).toBeLessThan(400);

    // Wait until web fonts have loaded (or, offline, failed), then give late
    // requests a moment to finish.
    await page.evaluate(async () => {
      await document.fonts.ready;
    });
    await page.waitForLoadState('networkidle', { timeout: 10000 }).catch(() => {
      // A page that keeps polling never goes idle; the screenshot comparison
      // below still waits for two identical consecutive frames.
    });

    await expect(page).toHaveScreenshot(snapshotName, {
      fullPage: true,
      stylePath: 'fork-vr/screenshot.css',
    });
  });
}

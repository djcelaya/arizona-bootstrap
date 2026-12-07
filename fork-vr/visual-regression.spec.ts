import { test, expect } from '@playwright/test';
import fs from 'fs';

// Compares every docs page between two locally served builds: "before" (the
// PR's base) and "after" (the PR). scripts/fork-vr.sh runs this spec twice:
// once with VR_PASS=before and --update-snapshots=all to record the base
// screenshots, then with VR_PASS=after to compare against them.
//
// Based on upstream's tests/visual-regression.spec.ts, with these changes for
// running reliably on every PR:
// - waits for web fonts, the most likely cause of a false difference;
// - animations and the text caret are frozen (playwright.fork-vr.config.ts);
// - a page missing from the base build is reported as new, not as an error.
const BEFORE_URL = process.env.VR_BEFORE_URL;
const AFTER_URL = process.env.VR_AFTER_URL;
const PASS = process.env.VR_PASS;
const PAGES_FILE = process.env.VR_PAGES_FILE;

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

    const response = await page.goto(`${targetBase}${pagePath}`, { waitUntil: 'load' });
    if (!response || response.status() === 404) {
      // Before pass: the page doesn't exist in the base build yet.
      test.skip(true, 'Page not found');
    }
    expect(response!.status(), `HTTP status for ${pagePath}`).toBeLessThan(400);

    // Web fonts come from external hosts; wait until they have loaded (or
    // failed), then give late requests a moment to finish.
    await page.evaluate(async () => {
      await document.fonts.ready;
    });
    await page.waitForLoadState('networkidle', { timeout: 10000 }).catch(() => {
      // A page that keeps polling never goes idle; the screenshot comparison
      // below still waits for two identical consecutive frames.
    });

    await expect(page).toHaveScreenshot(snapshotName, { fullPage: true });
  });
}

import { defineConfig, devices } from '@playwright/test';

// Fork-owned visual regression (see scripts/fork-vr.sh and
// .github/workflows/fork-visual-regression.yml). Compares two builds of the
// docs, both served locally, so no deployed site or network wait is involved.
//
// Kept apart from upstream's playwright.config.ts and tests/ so the two
// setups never pick up each other's specs. Everything this writes goes under
// .vr-baselines/ (gitignored).
const pass = process.env.VR_PASS;
const out = '.vr-baselines';

export default defineConfig({
  testDir: './fork-vr',
  globalSetup: './fork-vr/global-setup.ts',
  outputDir: `${out}/test-results`,
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  workers: Number(process.env.VR_WORKERS || 4),
  // No retries. toHaveScreenshot already waits for two identical consecutive
  // screenshots before it compares, which rules out one-off rendering
  // glitches. A retry on top of that doubled the time of every changed page
  // (a PR changing 116 pages spent 8 minutes comparing), and in 30 runs it
  // never turned a difference into a match.
  retries: 0,
  timeout: 60000,
  reporter: pass === 'after'
    ? [
        ['line'],
        ['html', { outputFolder: `${out}/report`, open: 'never' }],
        ['json', { outputFile: `${out}/results.json` }],
      ]
    // The summary also reads the before pass, so a page that failed to load
    // there is reported as an error rather than as a new page.
    : [['line'], ['json', { outputFile: `${out}/results-before.json` }]],
  // Both passes must resolve to the same snapshot files.
  snapshotPathTemplate: `${out}/snapshots/{arg}{ext}`,
  expect: {
    // Long, heavy pages can take a while to settle into two identical
    // consecutive screenshots, which toHaveScreenshot waits for.
    timeout: 20000,
    toHaveScreenshot: {
      animations: 'disabled',
      caret: 'hide',
      maxDiffPixels: 100,
    },
  },
  use: {
    trace: 'off',
    screenshot: 'off',
  },
  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        // Optional: a specific Chromium build, e.g. one preinstalled on a
        // machine where Playwright's own download doesn't match.
        ...(process.env.VR_CHROMIUM_PATH
          ? { launchOptions: { executablePath: process.env.VR_CHROMIUM_PATH } }
          : {}),
      },
    },
  ],
});

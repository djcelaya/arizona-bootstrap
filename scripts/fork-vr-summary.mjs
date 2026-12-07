#!/usr/bin/env node
/* eslint-env node */
/* eslint-disable no-console -- A command-line report. */
/*
 * fork-vr-summary.mjs: summarize a visual regression run (scripts/fork-vr.sh).
 *
 * Reads Playwright's JSON results from both passes and sorts every page into:
 * - changed: the screenshot differs from the base build;
 * - unstable: the page never settled into two identical screenshots;
 * - new: in the PR's build but not in the base build;
 * - removed: in the base build but not in the PR's build;
 * - errors: anything else (page failed to load, crash, timeout).
 *
 * Writes .vr-baselines/summary.json, prints a short summary, and exits 1 only
 * when there are errors: differences are the expected outcome of a PR that
 * changes styles, so they don't fail the run.
 *
 * Usage: node scripts/fork-vr-summary.mjs <before-site-dir> <after-site-dir>
 */

import fs from 'node:fs'
import path from 'node:path'

const out = '.vr-baselines'
const [beforeSite, afterSite] = process.argv.slice(2)

if (!beforeSite || !afterSite) {
  console.error('Usage: node scripts/fork-vr-summary.mjs <before-site-dir> <after-site-dir>')
  process.exit(2)
}

// Same pages as fork-vr/global-setup.ts: every index.html except redirects.
function listPages(dir) {
  const pages = []
  const walk = current => {
    for (const entry of fs.readdirSync(current, { withFileTypes: true })) {
      const full = path.join(current, entry.name)
      if (entry.isDirectory()) {
        walk(full)
      } else if (entry.name === 'index.html' && !/<meta[^>]+http-equiv=["']?refresh/i.test(fs.readFileSync(full, 'utf8'))) {
        const relative = path.relative(dir, full).replaceAll('\\', '/').replace(/index\.html$/, '').replace(/\/$/, '')
        pages.push(`/${relative}`)
      }
    }
  }

  walk(dir)
  return pages.sort()
}

// Flatten Playwright's JSON report into { page, status, error }.
function readResults(file) {
  if (!fs.existsSync(file)) {
    return null
  }

  const report = JSON.parse(fs.readFileSync(file, 'utf8'))
  const results = []
  const visit = suite => {
    for (const spec of suite.specs || []) {
      const page = spec.title.replace(/^screenshot: /, '')
      for (const run of spec.tests) {
        const last = run.results.at(-1)
        const error = last?.errors?.map(error_ => error_.message).join('\n') || ''
        results.push({ page, status: run.status, error })
      }
    }

    for (const child of suite.suites || []) {
      visit(child)
    }
  }

  for (const suite of report.suites || []) {
    visit(suite)
  }

  return { results, errors: (report.errors || []).map(error => error.message) }
}

// Strip terminal color codes from Playwright's error text.
// eslint-disable-next-line no-control-regex
const plain = text => text.replaceAll(/\u001B\[[\d;]*m/g, '')

const before = readResults(path.join(out, 'results-before.json'))
const after = readResults(path.join(out, 'results.json'))

const summary = {
  compared: 0,
  changed: [],
  unstable: [],
  new: [],
  removed: [],
  errors: []
}

if (!before || !after) {
  summary.errors.push({ page: '(run)', message: `Missing Playwright results: ${before ? '' : 'before pass '}${after ? '' : 'after pass'}`.trim() })
} else {
  for (const message of [...before.errors, ...after.errors]) {
    summary.errors.push({ page: '(run)', message: plain(message).split('\n')[0] })
  }

  const failedBefore = new Set()
  for (const { page, status, error } of before.results) {
    if (status === 'unexpected') {
      failedBefore.add(page)
      summary.errors.push({ page, message: `Base build: ${plain(error).split('\n').find(Boolean) || 'failed'}` })
    }
  }

  for (const { page, status, error } of after.results) {
    if (failedBefore.has(page)) {
      continue
    }

    const text = plain(error)
    if (status === 'skipped') {
      summary.new.push(page)
    } else if (status === 'expected' || status === 'flaky') {
      summary.compared++
    } else if (/pixels \(ratio|Expected an image .* received/.test(text)) {
      summary.compared++
      summary.changed.push(page)
    } else if (/consecutive stable screenshots/.test(text)) {
      summary.unstable.push(page)
    } else {
      summary.errors.push({ page, message: text.split('\n').find(Boolean) || 'failed' })
    }
  }

  const afterPages = new Set(listPages(afterSite))
  summary.removed = listPages(beforeSite).filter(page => !afterPages.has(page))
}

fs.writeFileSync(path.join(out, 'summary.json'), `${JSON.stringify(summary, null, 2)}\n`)

const lines = [
  `Compared: ${summary.compared} pages`,
  `Changed: ${summary.changed.length}`,
  ...summary.changed.map(page => `  ${page}`),
  `New: ${summary.new.length}`,
  ...summary.new.map(page => `  ${page}`),
  `Removed: ${summary.removed.length}`,
  ...summary.removed.map(page => `  ${page}`),
  `Unstable: ${summary.unstable.length}`,
  ...summary.unstable.map(page => `  ${page}`),
  `Errors: ${summary.errors.length}`,
  ...summary.errors.map(({ page, message }) => `  ${page}: ${message}`)
]
console.log(lines.join('\n'))

process.exit(summary.errors.length > 0 ? 1 : 0)

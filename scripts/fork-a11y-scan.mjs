#!/usr/bin/env node
/* eslint-env node */
/* eslint-disable no-console -- A command-line tool. */
// Scans every page of a built, locally served docs site with axe-core and
// writes the violations to a JSON file. Used by scripts/fork-a11y.sh; see there.
//
// Usage: node scripts/fork-a11y-scan.mjs <site dir> <served at URL> <output.json> [page regex]
import fs from 'node:fs'
import path from 'node:path'
import { chromium } from '@playwright/test'
import { AxeBuilder } from '@axe-core/playwright'

const [siteDir, baseUrl, outFile, grep] = process.argv.slice(2)
if (!siteDir || !baseUrl || !outFile) {
  console.error('Usage: node scripts/fork-a11y-scan.mjs <site dir> <served at URL> <output.json> [page regex]')
  process.exit(2)
}

// The WCAG 2.0, 2.1 and 2.2 level A and AA rules. axe's "best-practice"
// rules are left out: they aren't WCAG failures, and they're noisier.
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']
const WORKERS = Number(process.env.A11Y_WORKERS || 4)
// Like the visual regression check, load nothing from outside the local
// server (web fonts, CDN scripts), so results don't depend on the network.
const ALLOW_EXTERNAL = process.env.A11Y_ALLOW_EXTERNAL === '1'

// Every page Hugo wrote, except redirect pages (aliases), which have no
// content of their own.
const pages = []
const walk = dir => {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const file = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      walk(file)
    } else if (entry.name === 'index.html' && !/<meta[^>]+http-equiv=["']?refresh/i.test(fs.readFileSync(file, 'utf8'))) {
      const rel = path.relative(siteDir, path.dirname(file)).split(path.sep).join('/')
      pages.push(rel ? `/${rel}/` : '/')
    }
  }
}

walk(siteDir)
const selected = pages.sort().filter(p => !grep || new RegExp(grep).test(p))
if (selected.length === 0) {
  console.error(`No pages found under ${siteDir}${grep ? ` matching ${grep}` : ''}.`)
  process.exit(1)
}

const browser = await chromium.launch(process.env.A11Y_CHROMIUM_PATH ? { executablePath: process.env.A11Y_CHROMIUM_PATH } : {})
const context = await browser.newContext({ viewport: { width: 1280, height: 720 } })
const local = new URL(baseUrl).host
const results = {}
let axeVersion = ''

const scan = async pagePath => {
  const page = await context.newPage()
  try {
    if (!ALLOW_EXTERNAL) {
      await page.route('**/*', route => (new URL(route.request().url()).host === local ? route.continue() : route.abort()))
    }

    const response = await page.goto(baseUrl + pagePath, { waitUntil: 'load', timeout: 30000 })
    if (!response || !response.ok()) {
      throw new Error(`HTTP ${response ? response.status() : 'no response'}`)
    }

    await page.waitForLoadState('networkidle', { timeout: 5000 }).catch(() => {})
    const { violations, testEngine } = await new AxeBuilder({ page }).withTags(TAGS).analyze()
    axeVersion = testEngine.version
    results[pagePath] = {
      violations: violations.map(v => ({
        id: v.id,
        impact: v.impact,
        help: v.help,
        helpUrl: v.helpUrl,
        nodes: v.nodes.map(n => ({ target: n.target.join(' '), html: n.html, impact: n.impact || v.impact }))
      }))
    }
  } catch (error) {
    results[pagePath] = { error: String(error.message || error).split('\n')[0] }
  } finally {
    await page.close()
  }
}

let next = 0
let done = 0
await Promise.all(Array.from({ length: Math.min(WORKERS, selected.length) }, async () => {
  while (next < selected.length) {
    const pagePath = selected[next++]
    // A fixed pool of workers, each scanning one page at a time.
    // eslint-disable-next-line no-await-in-loop
    await scan(pagePath)
    done++
    if (done % 25 === 0 || done === selected.length) {
      console.error(`  scanned ${done} of ${selected.length} pages`)
    }
  }
}))
await browser.close()

const sorted = Object.fromEntries(Object.keys(results).sort().map(k => [k, results[k]]))
fs.mkdirSync(path.dirname(outFile), { recursive: true })
fs.writeFileSync(outFile, JSON.stringify({ axe: axeVersion, tags: TAGS, pages: sorted }, null, 1))

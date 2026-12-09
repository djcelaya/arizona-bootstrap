#!/usr/bin/env node
/* eslint-env node */
/* eslint-disable no-console -- A command-line tool. */
// Compares two axe scans (scripts/fork-a11y-scan.mjs) of the docs, the PR's base
// ("before") and the PR ("after"), and writes:
//   summary.json  counts and the new and fixed issues
//   comment.md    the PR comment (without the run link footer)
// It prints the comment too. Used by scripts/fork-a11y.sh; see there.
//
// An issue is one element failing one axe rule on one page. It is "new" if
// the PR's build has it and the base's doesn't, compared by page, rule and
// the element's HTML, so an issue doesn't turn "new" just because content
// above it moved. Every issue on a page that only exists in the PR is new.
//
// Usage: node scripts/fork-a11y-compare.mjs <before.json | -> <after.json> <out dir>
//   "-" for before: no base; every issue is reported as existing, none as new.
import fs from 'node:fs'
import path from 'node:path'

const [beforeFile, afterFile, outDir] = process.argv.slice(2)
if (!beforeFile || !afterFile || !outDir) {
  console.error('Usage: node scripts/fork-a11y-compare.mjs <before.json | -> <after.json> <out dir>')
  process.exit(2)
}

const read = f => JSON.parse(fs.readFileSync(f, 'utf8'))
const noBase = beforeFile === '-'
const after = read(afterFile)
const before = noBase ? null : read(beforeFile)

// Issues that make the check fail when a PR adds them.
const BLOCKING = new Set(['critical', 'serious'])
const IMPACT_ORDER = ['critical', 'serious', 'moderate', 'minor']

const issuesOf = result => (result?.violations || []).flatMap(v => v.nodes.map(n => ({
  rule: v.id,
  impact: n.impact || v.impact || 'minor',
  help: v.help,
  helpUrl: v.helpUrl,
  target: n.target,
  html: n.html,
  key: `${v.id}\u0000${n.html.replace(/\s+/g, ' ').trim()}`
})))

// Issues of `a` with no counterpart in `b` (multiset difference by key).
const minus = (a, b) => {
  const left = new Map()
  for (const i of b) {
    left.set(i.key, (left.get(i.key) || 0) + 1)
  }

  return a.filter(i => {
    const n = left.get(i.key) || 0
    if (n === 0) {
      return true
    }

    left.set(i.key, n - 1)
    return false
  })
}

const summary = {
  axe: after.axe,
  base: !noBase,
  pages: Object.keys(after.pages).length,
  cleanPages: 0,
  issues: 0,
  new: [],
  fixed: [],
  newPages: [],
  errors: [],
  byRule: {}
}

for (const [page, result] of Object.entries(after.pages)) {
  if (result.error) {
    summary.errors.push({ page, message: result.error })
    continue
  }

  const now = issuesOf(result)
  summary.issues += now.length
  if (now.length === 0) {
    summary.cleanPages++
  }

  for (const i of now) {
    summary.byRule[i.rule] ||= {
      impact: i.impact, help: i.help, helpUrl: i.helpUrl, issues: 0, pages: new Set()
    }
    const r = summary.byRule[i.rule]
    r.issues++
    r.pages.add(page)
  }

  if (noBase) {
    continue
  }

  const was = before.pages[page]
  if (!was) {
    summary.newPages.push(page)
  }

  if (was?.error) {
    continue
  } // Can't tell what's new; the page loads now.

  const then = issuesOf(was)
  summary.new.push(...minus(now, then).map(i => ({ page, ...i })))
  summary.fixed.push(...minus(then, now).map(i => ({ page, ...i })))
}

if (!noBase) {
  for (const [page, result] of Object.entries(before.pages)) {
    if (!after.pages[page] && !result.error) {
      summary.fixed.push(...issuesOf(result).map(i => ({ page, ...i, removedPage: true })))
    }
  }
}

for (const r of Object.values(summary.byRule)) {
  r.pages = r.pages.size
}

summary.blocking = summary.new.filter(i => BLOCKING.has(i.impact)).length

// ---------------------------------------------------------------------------
// The comment.

const esc = s => s.replace(/[|]/g, '\\|').replace(/\n/g, ' ')
const code = (s, max = 120) => {
  const t = s.replace(/\s+/g, ' ').trim()
  const cut = t.length > max ? `${t.slice(0, max - 1)}…` : t
  return `\`${cut.replace(/`/g, '\'')}\``
}

// axe adds a tracking parameter to its rule links.
const cleanUrl = u => u.replace(/\?application=[^&]*$/, '')
const ruleLink = i => `[${i.rule}](${cleanUrl(i.helpUrl)})`
const MAX_ROWS = 30

const pageList = pages => {
  const shown = pages.slice(0, 3).map(p => `\`${p}\``).join(', ')
  return pages.length > 3 ? `${shown} and ${pages.length - 3} more` : shown
}

// One row per rule and element, listing the pages it's on: a change to a
// shared template shows up once, not once per page.
const table = issues => {
  const groups = new Map()
  for (const i of issues) {
    const g = groups.get(i.key) || { ...i, pages: [] }
    g.pages.push(i.page)
    groups.set(i.key, g)
  }

  const rows = [...groups.values()]
    .sort((a, b) => IMPACT_ORDER.indexOf(a.impact) - IMPACT_ORDER.indexOf(b.impact) || b.pages.length - a.pages.length || a.rule.localeCompare(b.rule))

  const lines = ['| Impact | Rule | Element | Pages |', '|---|---|---|---|']
  for (const g of rows.slice(0, MAX_ROWS)) {
    lines.push(`| ${g.impact} | ${ruleLink(g)}: ${esc(g.help)} | ${esc(code(g.html))} | ${pageList([...new Set(g.pages)])} |`)
  }

  if (rows.length > MAX_ROWS) {
    lines.push(`| | …and ${rows.length - MAX_ROWS} more (run scripts/fork-a11y.sh locally for all of them) | | |`)
  }

  return lines.join('\n')
}

const parts = []
if (summary.errors.length) {
  parts.push(`**Accessibility:** ❌ ${summary.errors.length} page(s) failed to load or scan, so the results are incomplete.`)
} else if (noBase) {
  parts.push(`**Accessibility:** ${summary.issues} issue(s) on ${summary.pages - summary.cleanPages} of ${summary.pages} pages (no base to compare with).`)
} else if (summary.blocking) {
  parts.push(`**Accessibility:** ❌ this PR adds ${summary.new.length} accessibility issue(s), ${summary.blocking} of them serious or critical.`)
} else if (summary.new.length) {
  parts.push(`**Accessibility:** ⚠️ this PR adds ${summary.new.length} minor or moderate accessibility issue(s). They don't fail the check.`)
} else {
  parts.push('**Accessibility:** ✅ this PR adds no accessibility issues.')
}

if (summary.new.length) {
  parts.push(`**New in this PR:**\n\n${table(summary.new)}`)
}

if (summary.fixed.length) {
  parts.push(`**Fixed by this PR** 🎉: ${summary.fixed.length} issue(s).\n\n<details><summary>Show</summary>\n\n${table(summary.fixed)}\n\n</details>`)
}

if (summary.errors.length) {
  parts.push(`**Pages that failed:**\n${summary.errors.slice(0, MAX_ROWS).map(e => `- \`${e.page}\`: ${e.message}`).join('\n')}`)
}

const rules = Object.entries(summary.byRule)
  .sort(([, a], [, b]) => IMPACT_ORDER.indexOf(a.impact) - IMPACT_ORDER.indexOf(b.impact) || b.pages - a.pages)
if (rules.length) {
  const lines = ['| Impact | Rule | Pages | Issues |', '|---|---|---|---|']
  for (const [id, r] of rules) {
    lines.push(`| ${r.impact} | [${id}](${cleanUrl(r.helpUrl)}): ${esc(r.help)} | ${r.pages} | ${r.issues} |`)
  }

  parts.push(`<details><summary>All ${summary.issues} issue(s) on ${summary.pages - summary.cleanPages} of ${summary.pages} pages, including ones already on the base</summary>\n\n${lines.join('\n')}\n\n</details>`)
} else {
  parts.push(`All ${summary.pages} pages pass every rule checked.`)
}

parts.push(`<sub>axe-core ${summary.axe}, WCAG 2.0–2.2 level A and AA rules. Automated checks find some accessibility problems, not all. The check fails only on new serious or critical issues.</sub>`)

const comment = parts.join('\n\n')
fs.mkdirSync(outDir, { recursive: true })
fs.writeFileSync(path.join(outDir, 'summary.json'), JSON.stringify(summary, null, 1))
fs.writeFileSync(path.join(outDir, 'comment.md'), comment)
console.log(comment)

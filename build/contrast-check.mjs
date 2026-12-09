#!/usr/bin/env node
/* eslint-env node */
/* global document, getComputedStyle -- used inside page.evaluate(), which runs in the browser */
// Checks the color contrast of every text/background pairing the compiled
// theme generates, straight from dist/css/arizona-bootstrap.css, not from the
// docs pages. See "Color contrast" in FORK.md.
//
// Usage: node build/contrast-check.mjs [--update-known] [--json report.json]
//
// Needs the CSS built first: npm run css-compile
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from '@playwright/test'

const here = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(here, '..')
const cssFile = path.join(root, 'dist/css/arizona-bootstrap.css')
const knownFile = path.join(here, 'contrast-known-failures.json')

const args = process.argv.slice(2)
const updateKnown = args.includes('--update-known')
const jsonIndex = args.indexOf('--json')
const jsonOut = jsonIndex === -1 ? null : args[jsonIndex + 1]

// WCAG 2.2 AA, success criterion 1.4.3: 4.5:1 for normal-size text. Button,
// alert and badge text in this theme is under the large-text size
// (24px, or 18.66px bold), so 4.5:1 applies to every pairing checked here.
const MIN_RATIO = 4.5

// Button classes that aren't color variants.
const NOT_BUTTON_VARIANTS = new Set([
  'arizona-header',
  'arrow',
  'check',
  'close',
  'close-white',
  'group',
  'group-justified',
  'group-vertical',
  'lg',
  'sm',
  'toolbar'
])

// Variants made for dark backgrounds, checked on $blue instead of white.
// A variant not listed here is checked on the white page.
const ON_DARK = new Set([
  'btn-outline-rain',
  'btn-outline-sky',
  'btn-outline-white',
  'btn-white-text-blue',
  'btn-white-text-red',
  'link-light'
])

if (!fs.existsSync(cssFile)) {
  console.error(`${path.relative(root, cssFile)} not found. Build it first: npm run css-compile`)
  process.exit(2)
}

const css = fs.readFileSync(cssFile, 'utf8')
const classNames = prefix => [...new Set([...css.matchAll(new RegExp(`\\.${prefix}([a-z0-9-]+)[\\s,{:]`, 'g'))].map(m => m[1]))].sort()

// Solid backgrounds only: the -gradient- and -transparent- helpers sit over
// images or other backgrounds, so their contrast depends on what's under them.
const solid = name => !name.startsWith('gradient-') && !name.startsWith('transparent-')
const buttons = classNames('btn-').filter(n => !NOT_BUTTON_VARIANTS.has(n))
const textBgs = classNames('text-bg-').filter(solid)
const alerts = classNames('alert-').filter(n => !new Set(['dismissible', 'heading', 'link']).has(n))
const links = classNames('link-').filter(n => !/^(offset|opacity|underline)/.test(n))

const browser = await chromium.launch(process.env.CONTRAST_CHROMIUM_PATH ? { executablePath: process.env.CONTRAST_CHROMIUM_PATH } : {})
const page = await browser.newPage()
await page.setContent('<!doctype html><html><head></head><body></body></html>')
await page.addStyleTag({ content: css })
// Read colors at their end state, not partway through a transition.
await page.addStyleTag({ content: '*, ::before, ::after { transition: none !important; animation: none !important; }' })

// In the page: one element per pairing, built the way the docs use them.
// Each pairing names the element whose text color counts (fg) and the
// element its background starts from (bg), and the states to check besides
// rest. Colors are read later from the rendered page, so a class that sets
// its colors directly is measured as correctly as one that uses variables.
const specs = await page.evaluate(({ buttons, textBgs, alerts, links, onDark }) => {
  const specs = []
  let next = 0
  const key = el => {
    el.dataset.k ||= String(next++)
    return el.dataset.k
  }

  const add = (id, group, fgEl, bgEl, states) => {
    specs.push({
      id, group, fg: key(fgEl), bg: key(bgEl), states
    })
  }

  // eslint-disable-next-line unicorn/consistent-function-scoping -- Runs in the page.
  const make = (tag, className, parent = document.body) => {
    const el = document.createElement(tag)
    el.className = className
    el.textContent = 'Aa'
    if (tag === 'a') {
      el.href = '#'
    }

    parent.append(el)
    return el
  }

  // Variants made for dark backgrounds sit on .bg-blue instead of the page.
  const dark = make('div', 'bg-blue')
  dark.textContent = ''
  const parentFor = id => (onDark.includes(id) ? dark : document.body)

  // Buttons: rest, hover, keyboard focus and active. Disabled buttons are
  // exempt in WCAG.
  for (const name of buttons) {
    const id = `btn-${name}`
    const el = make('button', `btn ${id}`, parentFor(id))
    add(id, 'Buttons', el, el, ['hover', 'focus', 'focus-visible', 'active'])
  }

  // .text-bg-* helpers, and a plain link inside each one.
  for (const name of textBgs) {
    const id = `text-bg-${name}`
    const el = make('div', id)
    add(id, 'Text on background', el, el, [])
    add(`${id} a`, 'Links on background', make('a', '', el), el, ['hover'])
  }

  // Alerts: their text and their .alert-link.
  for (const name of alerts) {
    const id = `alert-${name}`
    const el = make('div', `alert ${id}`)
    add(id, 'Alerts', el, el, [])
    add(`${id} .alert-link`, 'Alerts', make('a', 'alert-link', el), el, ['hover'])
  }

  // Colored links, at rest, on hover and on keyboard focus.
  for (const name of links) {
    const id = `link-${name}`
    const el = make('a', id, parentFor(id))
    add(id, 'Colored links', el, el, ['hover', 'focus'])
  }

  // Body text and links on the page itself.
  const p = make('p', '')
  add('body text', 'Page', p, p, [])
  add('body link', 'Page', make('a', '', p), p, ['hover', 'focus'])

  return specs
}, {
  buttons,
  textBgs,
  alerts,
  links,
  onDark: [...ON_DARK]
})

// Read each pairing's text color, and every background from its bg element
// up to <html>, as raw [r, g, b, a] values; the math is done below.
const measure = list => page.evaluate(list => {
  const probe = document.createElement('span')
  document.body.append(probe)
  // Any CSS color (hex, rgb(), rgba(), var()) to [r, g, b, a], or null.
  const toRgba = value => {
    probe.style.color = ''
    probe.style.color = value
    if (!probe.style.color) {
      return null
    }

    const m = getComputedStyle(probe).color.match(/[\d.]+/g)
    if (!m) {
      return null
    }

    return [Number(m[0]), Number(m[1]), Number(m[2]), m[3] === undefined ? 1 : Number(m[3])]
  }

  const find = k => document.querySelector(`[data-k="${k}"]`)
  const out = list.map(spec => {
    const layers = []
    for (let el = find(spec.bg); el; el = el.parentElement) {
      layers.push(toRgba(getComputedStyle(el).backgroundColor))
    }

    return { ...spec, fgColor: toRgba(getComputedStyle(find(spec.fg)).color), layers }
  })
  // The theme's color custom properties (--bs-red, ...), to name colors by.
  const rootStyle = getComputedStyle(document.documentElement)
  const rootRules = [...document.styleSheets].flatMap(sheet => [...sheet.cssRules])
    .filter(rule => rule.selectorText?.split(',').some(sel => sel.trim() === ':root'))
  const props = [...new Set(rootRules.flatMap(rule => [...rule.style]))]
    .filter(prop => prop.startsWith('--bs-') && !prop.endsWith('-rgb'))
  const palette = props.map(prop => [prop.slice(5), toRgba(rootStyle.getPropertyValue(prop).trim())])
    .filter(([, rgba]) => rgba && rgba[3] === 1)
  probe.remove()
  return { out, palette }
}, list)

const atRest = await measure(specs)
const { palette } = atRest
const measured = atRest.out

// Other states: force :hover, :focus, :focus-visible or :active on each element through the
// DevTools protocol, the way the Elements panel's ":hov" toggles do.
const cdp = await page.context().newCDPSession(page)
await cdp.send('DOM.enable')
await cdp.send('CSS.enable')
const { root: doc } = await cdp.send('DOM.getDocument')
const nodeIds = new Map()
const nodeOf = async k => {
  if (!nodeIds.has(k)) {
    const { nodeId } = await cdp.send('DOM.querySelector', { nodeId: doc.nodeId, selector: `[data-k="${k}"]` })
    nodeIds.set(k, nodeId)
  }

  return nodeIds.get(k)
}

// Keyboard focus matches :focus and :focus-visible together, so the
// focus-visible sample forces both.
const forced = {
  hover: ['hover'],
  focus: ['focus'],
  'focus-visible': ['focus', 'focus-visible'],
  active: ['active']
}
for (const state of Object.keys(forced)) {
  const list = specs.filter(spec => spec.states.includes(state))
  for (const spec of list) {
    // eslint-disable-next-line no-await-in-loop -- One protocol call at a time.
    await cdp.send('CSS.forcePseudoState', { nodeId: await nodeOf(spec.fg), forcedPseudoClasses: forced[state] })
  }

  // eslint-disable-next-line no-await-in-loop -- States are measured one at a time.
  const { out } = await measure(list.map(spec => ({ ...spec, id: `${spec.id}:${state}` })))
  measured.push(...out)
  for (const spec of list) {
    // eslint-disable-next-line no-await-in-loop -- One protocol call at a time.
    await cdp.send('CSS.forcePseudoState', { nodeId: await nodeOf(spec.fg), forcedPseudoClasses: [] })
  }
}

await browser.close()

// Lay a translucent color over an opaque one.
const over = (top, bottom) => [0, 1, 2].map(i => Math.round((top[i] * top[3]) + (bottom[i] * (1 - top[3])))).concat(1)

// WCAG relative luminance and contrast ratio.
const luminance = rgb => {
  const [r, g, b] = rgb.slice(0, 3).map(v => {
    const c = v / 255
    return c <= 0.040_45 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return (0.2126 * r) + (0.7152 * g) + (0.0722 * b)
}

const contrast = (a, b) => {
  const [l1, l2] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (l1 + 0.05) / (l2 + 0.05)
}

const hex = rgb => `#${rgb.slice(0, 3).map(v => v.toString(16).padStart(2, '0')).join('')}`

// Name a color after the theme's color variables (red, gray-500, primary),
// leaving out component variables (body-bg, form-valid-color) that happen to
// share the value, so a failure points at the variable to change.
const label = rgb => {
  const all = palette.filter(([, rgba]) => hex(rgba) === hex(rgb)).map(([name]) => name)
  const colors = all.filter(n => !/(bg|border|color|carousel|emphasis|subtle|form)/.test(n))
  return (colors.length > 0 ? colors : all).slice(0, 3).join(', ')
}

// The canvas behind <html> is white; lay each background over it in turn,
// from <html> down to the pairing's own element, then the text on top.
const results = measured.filter(m => m.fgColor).map(m => {
  let bg = [255, 255, 255, 1]
  for (const layer of m.layers.toReversed()) {
    if (layer) {
      bg = over(layer, bg)
    }
  }

  const fg = over(m.fgColor, bg)
  return {
    id: m.id,
    group: m.group,
    fg: hex(fg),
    fgName: label(fg),
    bg: hex(bg),
    bgName: label(bg),
    // Rounded down, so 4.499 never shows as a passing 4.50.
    ratio: Math.floor(contrast(fg, bg) * 100) / 100
  }
})

const failing = results.filter(r => r.ratio < MIN_RATIO)
const known = fs.existsSync(knownFile) ? JSON.parse(fs.readFileSync(knownFile, 'utf8')).failures : []
const knownSet = new Set(known)
const isNew = failing.filter(r => !knownSet.has(r.id))
const fixed = known.filter(id => !failing.some(r => r.id === id))

if (updateKnown) {
  const ids = failing.map(r => r.id).sort()
  fs.writeFileSync(knownFile, `${JSON.stringify({
    $comment: 'Pairings below 4.5:1 that already existed when they were listed. The check fails only on pairings not listed here. Remove an entry once it is fixed; regenerate with: node build/contrast-check.mjs --update-known',
    failures: ids
  }, null, 2)}\n`)
  console.log(`Wrote ${ids.length} known failures to ${path.relative(root, knownFile)}.`)
}

if (jsonOut) {
  fs.writeFileSync(jsonOut, `${JSON.stringify({ minRatio: MIN_RATIO, results }, null, 2)}\n`)
}

const color = (h, n) => (n ? `${h} (${n})` : h)
const row = r => `| \`${r.id}\` | ${color(r.fg, r.fgName)} | ${color(r.bg, r.bgName)} | ${r.ratio.toFixed(2)} |`
const table = rows => ['| Pairing | Text | Background | Ratio |', '| --- | --- | --- | --- |', ...rows.map(r => row(r))].join('\n')

const lines = [
  `## Color contrast: ${isNew.length === 0 ? 'no new failures' : `${isNew.length} new failure${isNew.length === 1 ? '' : 's'}`}`,
  '',
  `Checked ${results.length} text/background pairings from the compiled CSS against WCAG AA (${MIN_RATIO}:1). ${failing.length} are below it, ${failing.length - isNew.length} of them already known.`,
  ''
]
if (isNew.length > 0) {
  lines.push('### New failures', '', 'Raise the contrast, for example by changing the color variable named, or add the pairing to `build/contrast-known-failures.json` with a reason in the PR.', '', table(isNew), '')
}

if (fixed.length > 0) {
  lines.push('### Fixed', '', 'These known failures now pass. Remove them from `build/contrast-known-failures.json`:', '', ...fixed.map(id => `- \`${id}\``), '')
}

if (failing.length - isNew.length > 0) {
  lines.push('<details><summary>Known failures</summary>', '', table(failing.filter(r => knownSet.has(r.id))), '', '</details>', '')
}

const summary = lines.join('\n')
console.log(summary)
if (process.env.GITHUB_STEP_SUMMARY) {
  fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${summary}\n`)
}

process.exit(isNew.length > 0 && !updateKnown ? 1 : 0)

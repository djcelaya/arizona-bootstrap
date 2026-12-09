# Color contrast check

`npm run css-contrast` checks the color contrast of every text/background
pairing the compiled theme generates, against WCAG 2.2 AA (4.5:1 for text).
It reads `dist/css/arizona-bootstrap.css`, not the docs, so it covers pairings
no docs page shows, and it names the color variable behind each failing color.
It runs on every PR as **Lint / Color contrast (tokens)**.

## Run it

```sh
npm ci
npx playwright install chromium   # once
npm run css-compile
npm run css-contrast
```

Set `CONTRAST_CHROMIUM_PATH` to use a Chromium already on the machine (in a
Claude cloud session: `/opt/pw-browsers/chromium`). Add `-- --json report.json`
to write every pairing and its ratio to a file.

## What it checks

Classes are found in the compiled CSS, so a new color or variant is checked
without changing this script.

| Group | Pairings |
| --- | --- |
| Buttons | Every `.btn-*` color variant: text on background at rest, on hover and when active. Outline buttons are on the white page. |
| Text on background | Every solid `.text-bg-*` helper (brand colors, grays, theme colors) |
| Links on background | A plain link inside each `.text-bg-*` helper |
| Alerts | Every `.alert-*`: its text and its `.alert-link` |
| Colored links | Every `.link-*` color on the white page |
| Page | Body text and links on the white page |

Variants made for dark backgrounds (`ON_DARK` in `check.mjs`, such as
`.btn-outline-white`) are checked on `$blue` instead of white.

Not checked: the `-gradient-` and `-transparent-` helpers (their contrast
depends on the image or color under them), disabled states (exempt in WCAG),
focus rings and borders (non-text contrast, 3:1), and dark mode (off in this
theme).

## Known failures

`known-failures.json` lists the pairings that were already below 4.5:1 when
the check was added. The check fails only on a pairing that isn't listed, so
existing problems don't block unrelated PRs, and it says when a listed one
starts to pass so the list can shrink. Fix a known failure, then remove its
entry. Regenerate the list (only for a deliberate reset) with
`node fork/contrast/check.mjs --update-known`.

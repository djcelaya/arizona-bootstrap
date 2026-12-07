# AGENTS.md

Guidance for AI coding assistants working in this repository. Humans should
start with [README.md](./README.md) and [CONTRIBUTING.md](./CONTRIBUTING.md);
this file only adds what an assistant needs to work safely here.

## What this repository is

Arizona Bootstrap is the University of Arizona's customization of
[Bootstrap](https://getbootstrap.com/) 5, maintained by the Arizona Digital
volunteer team. It ships compiled CSS and JS (also published to a CDN) and a
documentation site.

- `main` is Arizona Bootstrap 5, based on Bootstrap 5.3 (`bootstrap` in
  `package.json`).
- `2.x` is Arizona Bootstrap 2, based on Bootstrap 4. It is a separate line:
  don't port changes between branches unless asked.

## Repository map

- `scss/arizona-bootstrap.scss`: the Sass entry point. Its import order
  matters: Bootstrap functions, then Arizona design tokens and variables, then
  Arizona overrides of Bootstrap variables, then Bootstrap's required parts,
  then Bootstrap's optional components interleaved with the matching
  `override/` and `custom/` partials, and `deprecated/` partials last.
  - `scss/_design-tokens*.scss`: design tokens copied from `az-digital/design`.
    Don't hand-edit them except to resync.
  - `scss/custom/`: Arizona-specific components and their variables
    (`_variables.scss`).
  - `scss/override/`: changes to upstream Bootstrap variables and components.
  - `scss/mixins/`, `scss/deprecated/`: Arizona mixins and deprecated styles
    kept for backwards compatibility.
- `js/src/`: Arizona JavaScript plugins, bundled with Rollup
  (`build/rollup.config.mjs`). `js/index.esm.js` and `js/index.umd.js` are the
  entry points.
- `build/`: build helpers (PostCSS, Rollup, SVG minification, SRI hashes, vnu).
- `site/`: the documentation site, built with Hugo.
  - `site/content/docs/<version>/`: docs pages, grouped like Bootstrap's docs
    (`components/`, `utilities/`, `customize/` and so on).
  - `site/layouts/shortcodes/`: Hugo shortcodes used in docs pages, such as
    `example`, `docsref`, `added-in` and `deprecated-in`.
  - `site/data/`: data files such as brand colors that pages loop over.
- `hugo_template.yml` and `scripts/create-hugo-config.sh`: the Hugo config is
  generated into `hugo.yml` (git-ignored). Edit the template, not `hugo.yml`.
- `dist/` and `js/dist/`: compiled output. They are git-ignored but
  force-added by the release and review-site workflows. Never edit them by
  hand and don't commit rebuilt copies in ordinary PRs.
- `tests/`: Playwright visual regression tests that compare two deployed
  sites. See `tests/README.md`.
- `.github/workflows/`: release, CDN deploy, review site and visual
  regression workflows.

## Setup and commands

Use Node.js 22 (what CI uses) and install with `npm ci`.

| Command | What it does |
| --- | --- |
| `npm run dist` | Build CSS and JS into `dist/` |
| `npm run css` | Build CSS only |
| `npm run js` | Build JS only |
| `npm run lint` | ESLint and Stylelint, plus unused SCSS variable check (fusv) |
| `npm run css-lint-stylelint` | Stylelint only |
| `npm run css-lint-vars` | Unused SCSS variables only |
| `npm run js-lint` | ESLint only (also lints JS code blocks in root Markdown files) |
| `npm run docs-serve-config && npm run docs-build` | Generate the Hugo config, then build the docs into `_site/` |
| `npm run docs-lint` | HTML validation (vnu) and link checking (linkinator) on `_site/` |
| `npm test` | Lint, build, docs build and docs lint |
| `npm start` | Watch files and serve the docs at <http://localhost:9001> |

Before saying a change works, run the narrowest check that covers it:
`npm run css` for SCSS, `npm run js` for JavaScript, a docs build for docs
pages, and `npm run lint` for anything. Say what you ran and what you didn't.

## Conventions

- **Stay close to upstream Bootstrap.** Prefer changing Bootstrap through its
  Sass variables, maps and utilities API over overriding compiled selectors.
  Put changes to Bootstrap behavior in `scss/override/` and new components in
  `scss/custom/`.
- **New components** need a partial in `scss/custom/`, an import in
  `scss/arizona-bootstrap.scss`, and a docs page in
  `site/content/docs/<version>/` using the `example` shortcode for live
  examples. Mark Arizona-only components and new features the way existing
  pages do (for example the `added-in` shortcode).
- **Removing or renaming** a class, variable or mixin breaks downstream sites
  (many load the CDN build). Deprecate first: move it to `scss/deprecated/`
  and document it with the `deprecated-in` shortcode, as
  `backwards-compatibility.md` does.
- **Unused variables fail lint.** Every new SCSS variable must be used.
- **Pinned dependencies.** `npm run update-deps` deliberately skips
  `bootstrap`, `eslint`, `eslint-config-xo`, `eslint-plugin-unicorn`,
  `jquery`, `sass`, `stylelint` and `vnu-jar`. Don't upgrade those without
  being asked; they need coordinated changes.
- **Docs URLs are public.** Keep page paths and `redirect_from` entries
  stable so existing links don't break.

## Contribution process

Follow [CONTRIBUTING.md](./CONTRIBUTING.md):

1. Every change starts from a GitHub issue created with the right issue
   template.
2. Branch from `main` as `<issue-type>/<issue-number>`, for example
   `feature/123` or `bug/456`.
3. Open a pull request that references the issue. Each PR gets a review site
   at `https://review.digital.arizona.edu/arizona-bootstrap/<branch>/`.

Keep PRs focused on one issue, and don't commit build output, `hugo.yml`,
`_site/`, or local tooling files.

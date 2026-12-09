# AGENTS.md

Guidance for AI coding agents working in this repository. It is tool-neutral; `CLAUDE.md` points here.

Arizona Bootstrap is the University of Arizona's customized version of [Bootstrap](https://getbootstrap.com/) 5.3. It adds Arizona components, brand colors and design tokens on top of Bootstrap's Sass and JavaScript. The docs site is built with Hugo.

This copy is the personal fork `djcelaya/arizona-bootstrap`. Read [`FORK.md`](FORK.md) for the fork's previews, visual regression and other fork-only checks.

## Quick commands

Use Node 22. Run `npm ci` once before anything else.

- `npm run dist`: build CSS and JS into `dist/`
- `npm run css`: build CSS only (compile, prefix, minify)
- `npm run js`: build JS only (Rollup, then Terser)
- `npm run lint`: ESLint and Stylelint, plus the unused-variable check (fusv)
- `npm run docs-serve-config && npm run dist && npm run docs-build`: write `hugo.yml`, build the CSS and JS the docs load from `dist/`, then build the docs into `_site/`. Skip `dist` only when no Sass or JS changed: the committed `dist/` is from the last release.
- `npm run docs-lint`: HTML validator (vnu) and link checker (linkinator) on `_site/`
- `npm run css-contrast`: check WCAG AA contrast of every color pairing in the compiled CSS (needs `npm run css-compile` first and Playwright's Chromium; see "Color contrast" in `FORK.md`)
- `npm start`: watch the source and serve the docs on port 9001
- `npm test`: lint, dist, docs build and docs lint

Build the docs with `AZ_SITE_HOST=internal_files npm run docs-serve-config` before `docs-lint`. With a `localhost` host, linkinator reports about 170 false broken links.

Run the narrowest check that covers the change. Report what you ran and what you did not run.

## Repository layout

- `scss/arizona-bootstrap.scss`: the Sass entry point. Read it to see the import order.
- `scss/_design-tokens.scss`: Arizona Digital design tokens, copied from [az-digital/design](https://github.com/az-digital/design). Do not edit it by hand. Copy the source file again to update it.
- `scss/_design-tokens-headings.scss`: a temporary early copy of heading tokens from an unmerged az-digital/design PR, with two local changes its header explains (`!default`, and `calc()` around clamp() middles for Hugo's libsass). Keep those changes if you edit it. Once `_design-tokens.scss` has the heading tokens, delete the file, its `@import` in `scss/custom/_variables.scss`, and its line in `.stylelintignore`, as the file's header says.
- `scss/custom/`: Arizona components and additions (`_navbar.scss`, `_callouts.scss`, `_background-wrapper.scss` and others). `scss/custom/_variables.scss` holds Arizona variables.
- `scss/override/`: changes to Bootstrap's own components and variables. `scss/override/_variables.scss` sets Bootstrap variable defaults.
- `scss/mixins/`: Arizona mixins. `scss/deprecated/`: styles kept for old markup. Do not add new features there.
- `js/src/`: Arizona JavaScript (navbar, full-screen navbar, modal, photo gallery, accordion anchors). Rollup bundles it with Bootstrap's JavaScript into `dist/js/` (`build/rollup.config.mjs`).
- `site/content/docs/<version>/`: docs pages in Markdown, one folder per sidebar group. `<version>` is `config.version_short` in `package.json`.
- `site/data/sidebar.yml`: sidebar order. A new docs page needs an entry here.
- `site/layouts/`: Hugo templates. `site/layouts/shortcodes/` holds the docs shortcodes.
- `site/layouts/_default/home.llms.txt`, `home.llmsfull.txt`: build `/llms.txt` and `/llms-full.txt` from `sidebar.yml` and each page's front matter. A new page appears there once it is in the sidebar.
- `site/assets/scss/`, `site/assets/js/`: styles and scripts for the docs site only.
- `tests/`: Playwright visual regression tests.
- `.github/workflows/fork-*.yml`: the fork's own CI. The other workflows are upstream's and are turned off in this fork.

## Sass conventions

- This is Bootstrap 5.3 Sass. Use `@import`, as the entry point does. Do not switch to `@use` or `@forward`.
- Use Bootstrap's variables, maps, mixins and utility API before you write new CSS.
- Put a change to a Bootstrap component in `scss/override/`. Put a new Arizona component in `scss/custom/` and import it from `scss/arizona-bootstrap.scss`.
- Give new variables `!default` in the variables files.
- Use brand colors through variables (for example `$az-color-brand-red`), never as hex values.
- Stylelint uses `stylelint-config-twbs-bootstrap` with extra rules. Do not use `border-radius` or `transition` properties directly (use Bootstrap's mixins). Do not use `calc()`, `lighten()`, `darken()`, `border: none` or `outline: none`.
- Wrap CSS variable blocks that the docs show in `// scss-docs-start <name>` and `// scss-docs-end <name>` markers.

## JavaScript conventions

- Source is plain ES modules in `js/src/`, entry points `js/index.esm.js` and `js/index.umd.js`. ESLint (`xo` and `unicorn` configs) checks it.
- Build on Bootstrap's own components and data attributes (`data-bs-toggle`, `shown.bs.collapse` and so on) rather than replacing them. Name Arizona custom events with an `az.` prefix, for example `az.navbar-fullscreen.reset`.
- Do not require jQuery.

## Docs conventions

- Each page has front matter with `layout: docs`, `title`, `description`, `group` and usually `toc: true`. Keep `description` to one sentence. It also feeds machine-readable docs.
- Use the shortcodes: `{{< example >}}` for live examples with code, `{{< callout >}}` for notes, `{{< docsref "/path" >}}` for internal links, `{{< scss-docs >}}` to show Sass from the source.
- Examples must be accessible markup that people can copy: correct semantics, labels and ARIA.
- Keep the quote style of the page you edit. Do not change curly quotes to straight quotes or the reverse.

## Do not edit

- `dist/`: built CSS and JS, committed at each release. Do not commit `dist/` changes unless the task is a release. After a local build, `git checkout -- dist` drops them.
- `_site/`, `hugo.yml`, `resources/`: generated by the docs build.
- `scss/_design-tokens.scss`: copied from az-digital/design (see above).
- `package-lock.json`: change it only through `npm install`.

## Downstream impact

Arizona Bootstrap concerns come first. Then check who downstream is affected:

- [Arizona Quickstart](https://github.com/az-digital/az_quickstart) (the University's Drupal distribution) depends on Arizona Bootstrap's classes, markup and JavaScript. A renamed or removed class can break Quickstart sites.
- [Arizona Digital Design System](https://github.com/az-digital/design) supplies the design tokens and copies some Arizona Bootstrap markup.

Say in the PR when a change can affect either one. [`RELEASES.md`](RELEASES.md) says which changes need a patch, minor or major release.

## Issues and pull requests

- Use the templates in `.github/ISSUE_TEMPLATE/` and `.github/pull_request_template.md`. Keep every heading. Write "None" rather than delete a section.
- Write "How to test" so a person or an agent can repeat it from a clean checkout.
- Tick a check box only after you did the check, or the check is green.
- Link the issue with `Closes #<number>`.

## Writing style

Use plain, short English for docs, code comments, commit messages and PR text.

- Write short sentences, about 20 words or fewer.
- Use the active voice and simple verbs.
- Use one term for one thing, across the project.
- Keep paragraphs short, one topic each.
- Commit messages say what changed and why, in a few lines.

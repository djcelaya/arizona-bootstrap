# Hugo → Astro docs migration: inventory

Working notes for the `experiment/astro-docs` track ([#9](https://github.com/djcelaya/arizona-bootstrap/issues/9)). This is experiment scaffolding, not something to promote upstream as-is.

## Starting point

- **Arizona's Hugo docs are a customized copy of Bootstrap's Hugo docs from v5.3.4/v5.3.5.** Those two releases match the most Arizona files exactly (128 identical files, compared with 108 for v5.3.3).
- **Bootstrap moved its docs to Astro in v5.3.6.** v5.3.5 is the last Hugo release, and v5.3.8 (the version Arizona depends on, `bootstrap: ^5.3.8`) uses Astro 5.
- **Plan:** start from Bootstrap v5.3.8's Astro site, then re-apply Arizona's changes, using the diff between Arizona's `site/` and Bootstrap v5.3.5's `site/` as the list of what to re-apply. Pages Arizona never changed can be taken from v5.3.8 as they are.

## What Arizona changed, by area

Arizona's `site/` compared with Bootstrap v5.3.5's `site/`. "Same" means the file is byte-identical.

### Content pages (`site/content/docs/5.3/`, excluding examples)

| Section | Same | Modified | Arizona-only |
|---|---|---|---|
| about | 0 | 2 | 1 (`get-involved`) |
| components | 1 | 23 | 6 (`arizona-header`, `background-wrappers`, `callouts`, `horizontal-rule`, `photo-gallery`, `search`) |
| content | 0 | 5 | 2 (`code`, `font`) |
| customize | 2 | 6 | 0 |
| forms | 3 | 6 | 0 |
| getting-started | 0 | 8 | 1 (`color-contrast`) |
| helpers | 6 | 6 | 0 |
| layout | 8 | 0 | 0 |
| utilities | 12 | 8 | 2 (`column-split`, `hover`) |
| top level | 0 | 2 (`docsref`, `migration`) | 2 (`backwards-compatibility`, `icons`) |

- 67 modified pages, with 4,375 changed lines in total. 17 of them differ by 6 lines or fewer.
- The biggest rewrites are `components/navbar` (~1,000 lines), `buttons`, `dropdowns`, `card`, `content/typography` and `customize/sass`. Port those by hand, not by patching.
- Bootstrap itself changed 20 content files between v5.3.6 and v5.3.8. Starting from v5.3.8 picks those changes up.

### Examples (`site/content/docs/5.3/examples/`)

- 46 files same, 37 modified, 13 Arizona-only.
- Arizona-only: `navbar-az` (with `secondary/` and `tertiary/` sub-pages) and `navbar-az-fullscreen` (with 8 sub-pages).
- Bootstrap's Astro examples are `.astro` files under `site/src/assets/examples/`, found with a `**` glob, so nested sub-pages should work. Confirm this with `navbar-az` first.

### Shortcodes (`site/layouts/shortcodes/`, 20 in total)

| Hugo shortcode | Pages using it | Status | Astro equivalent in v5.3.8 |
|---|---|---|---|
| `added-in`, `deprecated-in`, `bs-table`, `callout`, `callout-deprecated-dark-variants`, `js-dismiss`, `placeholder`, `table` | 27 / 3 / 27 / 51 / 0 / 4 / 20 / 1 | Same as Bootstrap | `AddedIn`, `DeprecatedIn`, `BsTable`, `Callout`, `CalloutDeprecatedDarkVariants`, `JsDismiss`, `Placeholder`, `Table` |
| `example` | 84 | Modified: StackBlitz button removed | `Example` (drop the StackBlitz button and plugin) |
| `scss-docs` | 72 | Modified: `scssroot` parameter (default `node_modules/bootstrap`), so pages can read Arizona's own `scss/` or `site/assets/` | `ScssDocs`. Its `file` is a path from the repo root, so fold the root into `file` (e.g. `node_modules/bootstrap/scss/_buttons.scss`) and leave the component unchanged |
| `js-docs` | 5 | Modified: `jsroot` parameter, same idea | `JsDocs`, same approach |
| `docsref` | 104 | Same as Bootstrap | `[[docsref:/path]]` syntax, handled by `libs/remark.ts` |
| `param` | 19 | Hugo built-in | `[[config:key]]` syntax |
| `partial` | 28 | Hugo built-in | MDX imports of the callout partials |
| `markdown`, `year` | 14 / 11 | Hugo built-in | Plain MDX / an expression |
| `docsextraref`, `docsrefazold` | 18 / 7 | **Arizona-only**: versioned URLs for non-page files | Probably `[[docsref:]]` or `getVersionedDocsPath()`. Check against the base path issue below. |
| `ourname` | 8 | **Arizona-only**: prints the site title | `[[config:title]]` or a tiny component |
| `alert` | 0 | **Arizona-only**, unused | Drop it |

Inline shortcodes (`{{< name.inline >}}` Go templates) appear in 27 pages. Bootstrap rewrote its own as JSX expressions in MDX. Arizona's versions that read Arizona data (`border`, `colors`, `contrast` and so on) need their own rewrite.

### Layouts and partials

- **Default layouts:** 5 modified (`baseof`, `docs`, `examples`, `home`, `single`), 1 Arizona-only (`about`). These map to Bootstrap's `BaseLayout`, `DocsLayout`, `ExamplesLayout` and `SingleLayout`, plus the home page.
- **Partials:** 18 same, 23 modified, 15 Arizona-only. The Arizona-only ones are mostly brand SVG icons (11), plus `docs-sidebar-about`, `home/masthead-followup` and `alert-warning-material-design`. The modified ones include the navbar, sidebar, header, footer, versions menu, favicons, scripts, stylesheet, theme toggler and most home sections.
- Arizona also has its own `sitemap.xml` and a modified `robots.txt`.

### Data files (`site/data/`)

- Same: `breakpoints`, `plugins`.
- Modified: `colors`, `grays`, `theme-colors`, `docs-versions`, `examples`, `sidebar`.
- Arizona-only: `pnc-colors`, `border-colors`, `contrast`, `nav-about`.
- Bootstrap's Astro site loads YAML through `libs/data.ts` with a schema per file, so each Arizona file needs a schema added.

### Docs styles and scripts (`site/assets/`)

- `scss`: 12 same, 8 modified, 1 Arizona-only (`_custom-docs.scss`).
- `js`: `application.js` and `partials/snippets.js` modified (StackBlitz removed and other changes).

## Configuration and build

- **Config:** Hugo's config is generated from `hugo_template.yml` by `scripts/create-hugo-config.sh`. Bootstrap's Astro site reads `config.yml` through a Zod schema in `libs/config.ts`, so Arizona's values (CDN URLs and hashes, `repo`, `azdigital`, color mode settings and so on) need moving and the schema extending. Algolia keys are required by Bootstrap's schema, but Arizona has none.
- **Search:** docs search doesn't work in the Hugo docs. The navbar shows a DocSearch box, but there are no Algolia keys behind it. For the port, make `algolia` optional in the config schema and hide the search box when it's missing, so Astro matches today's behavior without a broken box. Then add working search with **Pagefind** as its own step after parity (step 8 below, done).
  - Pagefind is what Bootstrap's own `main` (Bootstrap 6) uses. It builds a static search index during the docs build, with no outside service or keys, so every branch preview gets its own search.
  - Bootstrap 6's setup to copy: the `pagefind` and `@pagefind/component-ui` packages, `pagefind --site _site` after `astro build`, a `pagefind.yml` that keeps `$`, `-`, `<`, `>`, `:` and `.` searchable (for Sass variables, CSS variables and tags), `data-pagefind-body` on the docs content wrapper, a navbar search component, about 14 lines of SCSS, and a step that copies the index into `public/` for `astro dev`.
  - The search box must load the index from under the base path (`<base>/pagefind/`), not the site root.
  - Keep it a separate stacked PR: the navbar change alters every page's screenshot, and search can be proposed upstream on its own, apart from the migration.
- **Base path (the biggest structural gap).** Arizona serves the docs under a path prefix (`AZ_SITE_BASE_URL`, for example `/arizona-bootstrap/<branch>` for fork previews), and Hugo applies it through `relURL`. Bootstrap's Astro site assumes it's hosted at the root: `getVersionedDocsPath()` returns `/docs/<version>/...`, and `astro.config.ts` sets `site` but not `base`. Supporting a prefix means setting Astro's `base` and making every generated link respect it. Prove this early, because the fork preview can't switch to Astro without it.
- **Hugo-specific tooling** that will need an Astro path:
  - `package.json` `docs-*` scripts, and `npm test`
  - `.github/workflows/fork-preview.yml` (runs `docs-serve-config` and `docs-build`)
  - `scripts/fork-vr.sh` and `tests/utils/discover-pages.ts` (build Hugo and walk `_site`)
  - Upstream-only, untouched in this track: `scripts/build-review-site.sh`, `serve-review-site.sh`, `expose-review-site.sh`, `lint.sh` and `vr-url-test.sh`, and the `version` script used by releases
- **Visual regression:** while Astro builds to a separate folder, the check keeps comparing Hugo against Hugo. For the parity check, `fork-vr.sh` would need a mode that compares this branch's Hugo build with its Astro build. Both run offline with fallback fonts, so layout and CSS differences show up and font loading doesn't.

## Layout decision: match upstream Bootstrap

The Astro site uses Bootstrap v5.3.8's layout from the first commit, so nothing needs moving when Hugo is removed:

- `site/astro.config.ts`, `site/src/` (components, layouts, pages, libs, content as `.mdx`), `site/data/`, `site/static/docs/[version]/`, and `config.yml` at the repo root.
- **During the side-by-side period these can share `site/` with Hugo**, because the two use mostly different folders. Hugo uses `site/content`, `site/layouts`, `site/assets` and `site/static/docs/5.3`; Astro uses `site/src`, `site/astro.config.ts` and `site/static/docs/[version]`.
- **Shared:** `site/data/` YAML is read by both. Astro's schemas must accept what Hugo needs, and vice versa.
- **To handle in step 1:**
  - Bootstrap's `astro-build` copies `site/dist` to `_site`, which is Hugo's output folder. Write Astro's output to `_site-astro` instead until the switch.
  - Hugo mounts all of `site/static`, so it would also publish the Astro `[version]` folder. Exclude it in the Hugo mount, or keep a single copy of the images that both read.
- If sharing `site/` turns out messier than expected, fall back to a temporary `site-astro/` folder and move it in at the end.

## Steps 1 and 2: scaffold and base path (done)

- `site/src`, `site/astro.config.ts`, `site/tsconfig.json` and a root `config.yml` are copied from Bootstrap v5.3.8, without the 6 RTL examples. `npm run astro-build` writes to `_site-astro`; `npm run astro-dev` serves on port 9001. Hugo is unchanged and still builds the same `_site`.
- Pages load Arizona's `dist/` CSS and JS, and the docs Sass uses Arizona's variables plus `_custom-docs.scss`. The bundle's `arizonaBootstrap` global is aliased to `bootstrap` for Bootstrap's docs scripts.
- Removed, as in Arizona's Hugo docs: Algolia search (hidden, see "Search"), StackBlitz, Carbon ads, Fathom analytics, Bootstrap-only links, and the pages Arizona doesn't have (`about/brand`, `about/team`, `about/translations`, `extend/icons`, and the `best-practices`, `parcel`, `rtl`, `vite` and `webpack` guides).
- **Base path:** `AZ_SITE_HOST` and `AZ_SITE_BASE_URL` work like they do for Hugo. `getBasePath()` sets Astro's `base`, `getVersionedDocsPath()` (and so `[[docsref:]]`) includes it, and a new `getSitePath()` handles other root links. Content links written as `/docs/[[config:docs_version]]/...` became `[[docsref:...]]`. A build under `/arizona-bootstrap/<branch>` crawled with linkinator has no broken links besides upstream placeholders (`href="/"` in example markup, `localhost:9001` in `contribute`).
- **Temporary, until the content port:** the sidebar and examples list skip entries in the shared `site/data/*.yml` that have no Astro page yet. `config.yml` has a few Bootstrap placeholder values that unported pages still read. Unported pages still read Bootstrap's own Sass and JS from `node_modules/bootstrap/`. Content is still Bootstrap's (layouts and the home page are ported in step 4).
- Static files stay in Hugo's `site/static/docs/5.3/`. A helper maps Bootstrap's `docs/[version]` paths to it, so Hugo needs no mount change.
- PostCSS config is inline in `astro.config.ts`, so no `site/postcss.config.cjs` can affect Hugo's PostCSS step.

## Step 3: config, data and shortcodes (done)

- **One config source.** `config.yml` uses the same `{{az_version}}`, `{{az_short_version}}` and `{{az_site_base_url}}` placeholders as `hugo_template.yml`, filled in from `package.json` and the environment like `create-hugo-config.sh` does. The `cdn.*_hash` values are read from `hugo_template.yml`, so `npm run release-sri` keeps updating one file. The resolved values match Hugo's generated `hugo.yml` exactly, with or without a base path.
- **Data:** schemas for Arizona's `pnc-colors`, `border-colors` and `contrast`. All 11 shared data files pass their schemas. `nav-about` isn't used by any Hugo page (the `about` layout has no pages), so it gets no schema and can go with Hugo.
- **Shortcodes:**
  - `ourname` → `<OurName />`, or `[[config:title]]` in text.
  - `docsextraref` and `docsrefazold` → `[[docsref:/assets/...]]`. `docsref` now also works for files, in Markdown images, in HTML elements and in an `<Example>`'s `code`, and gets the base path. A wrong file path fails the build, like a wrong page path.
  - `scss-docs` `scssroot` and `js-docs` `jsroot` → folded into `file`: `node_modules/bootstrap/...` for Bootstrap's files (the old default), `scss/...` or `site/...` for Arizona's. The file link goes to Bootstrap's repository at the installed version for Bootstrap's files, and to Arizona's for Arizona's.
  - `example` without StackBlitz was done in step 2. `alert` is unused and not ported. Arizona's callout partials only differ from Bootstrap's to get the base path, which `[[docsref:]]` now handles.
- **Still Bootstrap placeholders** (for unported pages): `blog`, `x`, `download.dist`, `download.dist_examples`, `cdn.css_rtl*`, and `icons`, which links to Bootstrap Icons until Arizona's icons page is ported.
- Inline shortcodes that read Arizona data (`colors`, `contrast`, `border` and so on) are rewritten as MDX with their pages, in step 5.

## Step 4: layouts and partials (done)

- **Shared chrome**, ported from Arizona's Hugo partials:
  - Navbar: Arizona brand icon, Icons link in the same tab, `bd-navbar-nav` on both lists.
  - Versions menu: Latest, v2.x and All releases (on GitHub). No links to Bootstrap's own versions.
  - Footer: Arizona's text, links and cactus icon.
  - Favicons: theme color `#850000`.
  - Every layout loads Material Symbols, az-icons and Typekit, through a new `ArizonaStylesheets.astro`.
  - The two Arizona SVG icons used here are now Astro components. The other Arizona icon partials come with the pages that use them.
- **Color mode:** `<html data-bs-theme>` comes from `color_mode`. `color-modes.js` and the theme toggler (navbar and examples) are only included when `enable_color_mode_toggler` is on, as in Hugo. The examples toggler button is `btn-red`.
- **Layouts:**
  - No Carbon ads.
  - The examples page has no "Download examples" button, and its source button is `btn-outline-blue`.
  - No social meta tags, since Arizona's Hugo header has none.
  - Docs pages always have a source file in Astro, so "View on GitHub" needs no check.
- **Home:**
  - Masthead with the Arizona logo, heading, lead, a `btn-bd-red` button, and "All releases" on GitHub.
  - Red and tinta accents in the sections.
  - No Icons section, and no bundler guides in Get started (those pages were removed in step 2).
- **Docs Sass:** Arizona's changes to the docs partials (masthead, navbar, content, colors, component examples, scrolling, variables) were applied on top of Bootstrap v5.3.8's copies. The unused `_ads.scss` and `_search.scss` are gone.
- **Table content:** the shared `<Table>` rows use Arizona's "Larry the Bird" row.
- **Fix:** with a base path, Astro gives the home page's pathname without a trailing slash, so the home title and the versions menu didn't treat it as home. `isHomePath()` now ignores the trailing slash.
- **Checks:**
  - Home, docs, examples and single pages have the same navbar, footer, `<title>`, theme color, stylesheets and color mode setup as Hugo, built under a base path. The one exception is the intro page's title, which comes from its content (step 5).
  - Linkinator under the prefix finds only the upstream placeholders.
  - The browser console is clean.
- Arizona's `about` layout and `docs-sidebar-about` aren't ported, because no Hugo page uses them.

## Step 5: content (done)

- **Every Hugo docs page now exists in Astro** (113 pages, 175 built pages with the examples). The examples come in step 6.
  - The 32 pages Arizona never changed are Bootstrap v5.3.8's as they are, apart from the `node_modules/bootstrap/` prefix on `ScssDocs` files (step 2).
  - The 67 modified pages carry Arizona's changes on top of v5.3.8. A script applied the diff between Bootstrap v5.3.5 and Arizona's Hugo page to v5.3.8's MDX, matching lines while ignoring the shortcode syntax, the `<Example>` wrapper, indentation and quote style. It placed 555 of the 683 changes. The other 128 (mostly Hugo inline templates and whole new sections) were ported by hand.
  - The 14 Arizona-only pages were converted from Hugo shortcodes to MDX.
- **Hugo templates became MDX expressions.** Loops over data files use `getData()`, and Hugo's `title` on a color name became a `titleCase()` helper (`sonoran-red` → `Sonoran-Red`, as Hugo prints it).
- **Data:** the `colors` and `grays` schemas now keep Arizona's `contrast_color`, which zod was dropping.
- **`[[config:]]`** now also works in inline HTML attributes, such as a link in a table cell.
- **`snippets.js`:** the copy that the docs show and run now has Arizona's changes (`arizonaBootstrap.*`, no StackBlitz wording).
- **Raw HTML MDX can't parse** (the font page's sample modal) is rendered with `set:html`. Void elements are self-closed and HTML comments became MDX comments outside code.
- **Left out on purpose:**
  - The two download-page sections that Bootstrap added after v5.3.5, Bun and the IntelliSense extension. Both are Bootstrap-only, like the package managers Arizona already removed from that page.
  - `addStackblitzJs` flags, which do nothing now.
- **Shims removed:** the sidebar fails the build for a missing page again. The placeholder config keys (`blog`, `x`, `download.dist*`, `cdn.css_rtl*`) are gone. `icons` points to Arizona's icons page, the same value as Hugo.
- **Waiting for step 6:** the navbar page's link to the `navbar-az-fullscreen` example was plain text until that example was ported (done in step 6).
- **Checks:**
  - Every page's visible text and the classes used in its examples were compared with Hugo's. The remaining differences are Bootstrap v5.3.6–5.3.8 changes, code highlighting, and the shared JS options tables (`JsDataAttributes`).
  - Linkinator under a base path finds only the upstream `href="/"` placeholders.
  - In the browser: images load on the image-heavy pages, and the color contrast filter, background wrapper demo, tooltips and live toast work.
- **Found, not caused by this port:** `js/src/accordion-anchors.js` throws `Cannot read properties of undefined (reading 'classList')` when the URL hash points at an element without a button (it checks `targetButton[0] === null`, but an empty `NodeList` gives `undefined`). Hugo does the same, for example on `components/navbar/#az-navbar`. It's a library bug, so it gets its own fix.

## Step 6: examples (done)

- **All of Arizona's examples now exist in Astro** (187 built pages).
  - The 30 upstream examples Arizona changed carry those changes on top of v5.3.8, applied the same way as the step 5 pages (152 changes).
  - The Arizona-only `navbar-az` (with `secondary` and `tertiary` sub-pages) and `navbar-az-fullscreen` (with 8 sub-pages) were converted from Hugo. Their front matter became `export const title` / `extra_css`, and `docsref` became `getVersionedDocsPath()`, with the trailing slash Hugo's `docsref` adds. Without that slash, relative `extra_css` such as `navbar-az.css` resolves one folder too high.
  - The 6 RTL examples stay dropped (see "Guiding rule").
- **Nested examples:** `src/libs/examples.ts` took only the first folder under `assets/examples/` as the example name, so sub-pages such as `navbar-az/secondary` were not built. It now takes the whole path, and asset paths keep their sub-folders, so `../navbar-az.css` works.
- **Examples list:** Navbar AZ and Navbar AZ fullscreen appear on the examples page, and the navbar docs page links to the fullscreen example again (the step 5 TODO is gone).
- **Checks:**
  - Every example's body was compared with Hugo's. All match apart from upstream changes: trailing-slash differences in two links, the cheatsheet's RTL link (RTL is dropped) and code snippet wrapper, and a missing space in a class on `navbars` that upstream fixed.
  - Linkinator under a base path finds only the upstream `href="/"` placeholders.
  - In the browser: `navbar-az.css` loads on the sub-pages, the fullscreen navbar's collapse menus work, and the pages log no errors.
- **Found, not caused by this port:** a scripted click on a `navbar-az` dropdown doesn't leave the menu open, on Hugo as well as Astro. Worth a manual check, not part of this port.

## Step 7: preview and Hugo-vs-Astro comparison (done)

- **Fork preview:** branches that have `site/astro.config.ts` also build the Astro docs and publish them inside their Hugo preview, at `https://<owner>.github.io/<repo>/<branch>/astro/` (Hugo has no `astro` page, so the folder is free). The run summary links both.
- **Hugo-vs-Astro visual regression:** `scripts/fork-vr.sh --astro` builds this checkout's Hugo docs as "before" and its Astro docs as "after" and compares every page, with the same screenshots and summary as the base comparison. The visual regression workflow runs it as a second job, "Compare Hugo and Astro docs screenshots", on branches with the Astro site. It posts its own PR comment ("Hugo vs Astro") and publishes its report at `vr-astro/<branch>/`, removed with the branch. On branches without the Astro site the job does nothing. Like the base comparison, it passes whenever the comparison ran.
- **Parity gaps fixed** (found by that comparison):
  - Page descriptions lost their inline HTML, such as the "Custom Arizona Bootstrap Component" badge: `remark-html` sanitized it. Descriptions now render like Hugo's `markdownify`.
  - A badge on a line of its own is a paragraph in Hugo but a bare `<span>` in MDX, so the space after it was missing (37 badges on 16 pages). Same for the download page's button.
  - MDX wrapped text on its own line inside HTML in `<p>`, adding space in the font and icons alerts and the get-involved channels table. Their text is now on the tag's line.
  - A typo carried over from the conversion: `<hr />` instead of `<hr>` in the horizontal rule page's prose.
- **Remaining differences, all expected:** in CI, 113 of 161 pages still differ, for these reasons:
  - Bootstrap v5.3.6–5.3.8 changes: rewritten sections (list group, pagination, input group, range, checks and radios, floating labels, offcanvas, migration), the card quote example, the placeholders description, the accordion's new Usage section, and the integrity note on the introduction page.
  - Code blocks: Astro's Prism output and Bootstrap v5.3.8's code snippet wrapper are a few pixels taller than Hugo's, and `ScssDocs` labels show the full `node_modules/bootstrap/` path. Almost every page has code, so this alone marks most pages as changed.
  - Heading anchor links: Astro adds a `#` link to every heading, as upstream does; Arizona's Hugo build has none. Long headings wrap to two lines because of it.
  - Quote style: Hugo turns straight quotes in Markdown into curly ones; Astro (like upstream) prints them as written. Turning on Astro's `smartypants` would also curl the quotes upstream already writes by hand in its examples, so it stays off.
  - Pages that only one side has: the dropped RTL examples and `/docs` (removed), `/docs/versions` (new).
- **Decided: keep upstream's heading anchors and quote style.** Astro keeps the `#` link on each heading, as upstream Bootstrap does, and prints quotes as written (`smartypants` stays off). These two differences from Hugo are expected from now on, not gaps to close.
- **Small fix to the existing comment:** a changed home page was linked as `<preview>//`; both comparisons now link it as `<preview>/`.
- **Checks:** CI ran both comparisons on the PR (both pass), the Astro preview and the `vr-astro` report are live on GitHub Pages, and a spot check of the preview's links resolves under the `/astro` base.

## Step 8: search with Pagefind (done, in its own PR)

- **Stacked PR:** djcelaya/arizona-bootstrap#18, on top of the migration branch, so search can be reviewed and proposed upstream on its own.
- **Index:** `npm run astro-build` runs `pagefind --site _site-astro` after `astro build`. Only the docs content (`data-pagefind-body` on `.bd-content`) is indexed: 113 pages. Examples have no docs body and aren't indexed. `pagefind.yml`, from Bootstrap's `main`, keeps `$&-_<>:.` so Sass variables, CSS variables and tags are searchable.
- **UI:** `src/components/header/Search.astro`, in the navbar where Bootstrap 5.3 had its DocSearch box. It uses Pagefind's own modal components (`@pagefind/component-ui`), with the bundle path set under the base path, and `_search.scss` maps Pagefind's `--pf-*` properties to the docs' colors.
  - Bootstrap's `main` has since moved its search UI into its shared `@twbs/bui` package, built from Bootstrap 6 components (its dialog). That doesn't fit Bootstrap 5.3, so this uses Pagefind's modal instead. The index setup is the same as upstream's.
- **`astro dev`:** copies the index from the last build into `site/public/pagefind/` (dev only; a build makes its own afterwards).
- **Config:** the `algolia` key is removed from the schema.
- **Checks:** searches for a page name, a Sass variable, a CSS variable and an Arizona utility class all find the right pages under a base path; Cmd/Ctrl+K and Escape work; console is clean; lint passes.

## Proposed order

1. Scaffold the Astro site from Bootstrap v5.3.8 in the upstream layout above, with Arizona's CSS and JS, building to `_site-astro` next to Hugo's `_site`.
2. Solve the base path: build with `/arizona-bootstrap/<branch>` and check that the links work.
3. Port config, data files and the shortcode changes (`docsextraref`, `docsrefazold`, `ourname`, dropping StackBlitz).
4. Port the layouts and partials (navbar, sidebar, home, about).
5. Content: take the 32 unchanged pages (mostly `layout/`, `utilities/` and `helpers/`) from v5.3.8, then port the modified and Arizona-only pages section by section, from the smallest diffs to the biggest.
6. Examples, starting with `navbar-az` to confirm nested sub-pages work.
7. Add an Astro build to the fork preview, then a Hugo-vs-Astro visual regression mode, and close the parity gaps.
8. Search with Pagefind, in its own PR (see "Search" above).

## Guiding rule

When a choice comes up, match what upstream Bootstrap does, or what it's moving to in Bootstrap 6 (its `main` branch).

- **Layout:** the `site/` layout above is the same in v5.3.8 and in Bootstrap 6's `main`.
- **RTL examples: drop them.** They load `arizona-bootstrap.rtl.min.css`, which Arizona's build never produces, so they're unstyled today. Bootstrap 6's `main` has no RTL examples and no separate `css-rtl` build step (v5.3.8 still has both). Don't port the 6 `*-rtl` examples; their URLs simply go away.

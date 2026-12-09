# About this fork

This is a personal sandbox fork of
[az-digital/arizona-bootstrap](https://github.com/az-digital/arizona-bootstrap)
for trying ideas before they're proposed upstream.

## Review sites

Upstream's review site deploys to az-digital's AWS, which this fork doesn't
have. Here, every branch gets a preview on GitHub Pages instead, and
`.github/workflows/fork-preview-comment.yml` posts the link on each pull
request when it's opened:

- `https://djcelaya.github.io/arizona-bootstrap/<branch>/` (slashes in the
  branch name become `-`)
- `https://djcelaya.github.io/arizona-bootstrap/` redirects to `main`'s preview

Nothing is committed to the repository for this. `fork-preview.yml` builds the
docs on every push and uploads them as a workflow artifact, and so does the
visual regression check with its report. `fork-pages.yml` then puts the newest
artifact of every existing branch together and deploys the whole site
(`scripts/fork-pages-assemble.sh`), a minute or two after the run that built
it. A deleted branch drops out of the next deploy. A branch with no push for
90 days loses its preview (its artifact expires) until the next push. Pages
must be set to deploy from GitHub Actions (Settings > Pages > Source).

The upstream review site, CDN deploy and release workflows are disabled in this
fork's Actions settings.

## Lint checks

Every push and pull request runs each linter as its own check
(`.github/workflows/fork-lint.yml`). The check's name says which npm script to
run to reproduce a failure:

| Check | Reproduce with |
|---|---|
| Lint / CSS & SCSS (Stylelint) | `npm run css-lint-stylelint` |
| Lint / Unused SCSS variables (fusv) | `npm run css-lint-vars` |
| Lint / JavaScript (ESLint) | `npm run js-lint` |
| Lint / Docs HTML (vnu) | `npm run docs-vnu` |
| Lint / Docs links (linkinator) | `npm run docs-linkinator` |
| Lint / Color contrast (tokens) | `npm run css-compile && npm run css-contrast` |

The two docs checks run on the built docs. Build them the way the checks do
first:

```bash
AZ_SITE_HOST=internal_files npm run docs-serve-config
npm run dist && npm run docs-build
```

The HTML validator (vnu) needs Java, and a UTF-8 locale: under a POSIX/C
locale its ignore list (`build/vnu-jar.mjs`) matches nothing and it reports
hundreds of errors upstream means to skip. If that happens, run it with
`LC_ALL=C.UTF-8`.

See [Color contrast](#color-contrast) for the contrast check.

## Color contrast

The **Lint / Color contrast (tokens)** check (`build/contrast-check.mjs`)
computes the contrast of every text/background pairing the compiled theme
generates, against WCAG 2.2 AA (4.5:1 for text). It reads
`dist/css/arizona-bootstrap.css`, not the docs, so it covers pairings no docs
page shows, and it names the color variable behind each failing color.

```bash
npx playwright install chromium   # once
npm run css-compile
npm run css-contrast              # add -- --json report.json for every ratio
```

Set `CONTRAST_CHROMIUM_PATH` to use a Chromium already on the machine (in a
Claude cloud session: `/opt/pw-browsers/chromium`).

Classes are found in the compiled CSS, so a new color or variant is checked
without changing the script:

| Group | Pairings |
|---|---|
| Buttons | Every `.btn-*` color variant at rest, on hover, on `:focus`, on keyboard focus (`:focus` and `:focus-visible` together) and when active |
| Text on background | Every solid `.text-bg-*` helper (brand colors, grays, theme colors) |
| Links on background | A plain link inside each `.text-bg-*` helper, at rest and on hover |
| Alerts | Every `.alert-*`: its text, and its `.alert-link` at rest and on hover |
| Colored links | Every `.link-*` color at rest, on hover and on focus |
| Page | Body text, and links at rest, on hover and on focus |

Colors are read from the rendered page, so a class that sets its colors
directly is measured as correctly as one that uses Bootstrap's variables.
Hover, focus, focus-visible and active are forced the way the browser DevTools' ":hov"
toggles do. Backgrounds are composited from the pairing's element up through
`<body>` (its `--bs-body-bg`). Variants made for dark backgrounds (`ON_DARK`
in the script, such as `.btn-outline-white`) sit on `.bg-blue`. Not checked: the `-gradient-` and `-transparent-` helpers
(their contrast depends on what's under them), disabled states (exempt in
WCAG), focus rings and borders (non-text contrast, 3:1), and dark mode (off in
this theme).

`build/contrast-known-failures.json` lists the pairings that were already
below 4.5:1 when the check was added. The check fails only on a pairing that
isn't listed, so existing problems don't block unrelated PRs, and it says when
a listed one starts to pass so the list can shrink. Fix a known failure, then
remove its entry. `node build/contrast-check.mjs --update-known` regenerates
the list, for a deliberate reset only.

## Accessibility

Every pull request gets an accessibility check
(`.github/workflows/fork-a11y.yml`). It builds the docs from the PR's base and
from the PR, scans every page of both with
[axe-core](https://github.com/dequelabs/axe-core) (the WCAG 2.0 to 2.2 level A
and AA rules), and posts one PR comment: the issues the PR adds, the ones it
fixes, and a count of every issue still in the docs.

The check fails only when the PR adds a **serious** or **critical** issue, or
when the scan broke. Issues already on the base never fail it, so existing
problems don't block unrelated work. Automated checks find some accessibility
problems, not all: keyboard behavior, focus handling and whether alt text
makes sense still need a person.

Run the same check locally (needs Playwright's Chromium:
`npx playwright install chromium`):

```bash
scripts/fork-a11y.sh --base origin/main                       # compare with main
scripts/fork-a11y.sh --no-base                                # list every issue
scripts/fork-a11y.sh --base origin/main --grep components/    # some pages only
```

Results go to `.a11y/`: `comment.md` (what the PR comment says),
`summary.json` (every new and fixed issue) and the raw scans. The run
rebuilds `dist/` in your checkout; `git checkout -- dist` undoes that.

## Visual regression

Every pull request gets a visual regression check
(`.github/workflows/fork-visual-regression.yml`). It builds the docs from the
PR's base and from the PR, serves both on the runner, and compares screenshots
of every page. The result is one PR comment: "no visual changes", or the
changed pages with a link to a report of before, after and diff images at
`https://djcelaya.github.io/arizona-bootstrap/vr-reports/<branch>/` (deployed
with the previews, see above). A report too big for GitHub Pages (over 500
MB, or the site over its 1 GB limit) is replaced there by a link to download
it from the workflow run.

The check fails when pages look different, until a person approves them:

1. **No changed, new or removed pages:** the check passes.
2. **Changed, new or removed pages:** the check fails. The PR comment lists
   the pages, links the report and says "Needs approval".
3. **The reviewer approves:** they look at the report and the preview. If
   every difference is intended, they add the label **visual changes
   approved**. The check turns green without comparing again: that run
   carries the newest comparison forward, and the comment says "Approved".
   If the differences aren't intended, the red check has done its job.
4. **A new push resets the approval.** The workflow removes the label on
   every push and on a new base, and compares again. If pages still differ,
   the check fails until someone adds the label again.

Removing the label turns the check red again. Unstable pages (never settled
into two identical screenshots) are only reported; they don't fail the check
(#43). The label never approves a broken run (build error, page that didn't
load).

Only a person adds **visual changes approved**, after looking at the report.
Agents never add it, even when asked to make a check green. It is not the
**visual change** label: that one marks PRs that change how things look,
as a record, and stays on the PR.

A PR skips the comparison only when every file it changes is on a short list of
files that can't affect the docs' appearance (Markdown outside `site/`, other
workflows, lint settings and the like); any other file runs the comparison.

Editing a PR's title or description, or changing a label, doesn't compare
again: the run waits for the newest comparison of the PR's latest commit and
passes only if that one passed (or found differences that the approval label
approves). An older pass doesn't count, because a retarget or a rerun since then
may have failed. The
check is never skipped, because GitHub counts a skipped required check as
passing and a later failure doesn't undo that. A PR from another repository
fails the check (it isn't compared there), rather than skipping it.

To rerun the check for a PR (for example when GitHub failed to start the
automatic run, or a run broke for reasons unrelated to the PR), add the label
**rerun visual regression** to the PR. It runs a full comparison (even when
every file the PR changes is on the non-visual list), updates the
required check and the PR comment, and removes the label when done; no extra
commit or reopening is needed. Starting the workflow from the Actions tab
wouldn't work: GitHub doesn't count such runs toward a PR's required check.

Don't put `[skip ci]` (or `[ci skip]`, `[no ci]`…) in a PR's latest commit
message. GitHub then starts no run for that PR at all, not for title edits and
not for the rerun label either, so the required check is missing and the PR
stays blocked until you push a commit without it.

Run the same comparison locally (needs Playwright's Chromium:
`npx playwright install chromium`):

```bash
scripts/fork-vr.sh --base origin/main
scripts/fork-vr.sh --base origin/main --grep components/buttons   # some pages only
```

Results go to `.vr-baselines/` (open `.vr-baselines/report/index.html`). The
run rebuilds `dist/` in your checkout; `git checkout -- dist` undoes that.

The upstream visual regression workflow is left as is and only runs by hand.

## Working in the fork

- Every PR closes an issue in this fork, created first.
- Experiment branches are named `experiment/<slug>` and start from this fork's
  `main`.
- The fork's `main` is upstream `main` plus the fork-only workflow. Sync by
  merging upstream into it, never by force-pushing.

## Rules for fork workflows

No check should end as **skipped** in the normal course of work. A skipped
check is easy to misread as "fine", and GitHub counts a skipped required check
as passing.

- **Every job runs on every event that starts its workflow.** GitHub creates a
  check for each job of a triggered workflow, and a job whose `if:` is false
  shows up as skipped. So don't put event conditions (`github.event_name`,
  `github.event.action`, `ref_type`…) in a job's `if:`.
- **One workflow per event shape.** Work meant for different events goes in
  separate workflows, each with only those events in `on:`. For example,
  `fork-preview.yml` builds previews on `push`, `fork-pages.yml` deploys on
  `workflow_run`/`delete`, and
  `fork-preview-comment.yml` comments on `pull_request`.
- **Conditional work goes in steps.** When a job sometimes has nothing to do
  (a deleted tag, a PR from another fork), let it run, say why with a notice,
  and end with an honest pass or failure.
- **Give each workflow the concurrency group its own work needs.** Don't share
  a group between unrelated work: GitHub keeps one pending run per group and a
  newer run cancels the one waiting, so unrelated runs can silently cancel
  each other.
- **No `paths:` filters** on a workflow that is or may become a required
  check. A filtered-out required check stays pending forever.

The one allowed job-level `if:` is `github.event.repository.fork`, which keeps
fork workflows from running in az-digital and is always true here.

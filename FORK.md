# About this fork

This is a personal sandbox fork of
[az-digital/arizona-bootstrap](https://github.com/az-digital/arizona-bootstrap)
for trying ideas before they're proposed upstream.

## Review sites

Upstream's review site deploys to az-digital's AWS, which this fork doesn't
have. Here, `.github/workflows/fork-preview.yml` publishes every branch to
GitHub Pages instead:

- `https://djcelaya.github.io/arizona-bootstrap/<branch>/` (slashes in the
  branch name become `-`)
- `https://djcelaya.github.io/arizona-bootstrap/` redirects to `main`'s preview

The upstream review site, CDN deploy and release workflows are disabled in this
fork's Actions settings.

## Visual regression

Every pull request gets a visual regression check
(`.github/workflows/fork-visual-regression.yml`). It builds the docs from the
PR's base and from the PR, serves both on the runner, and compares screenshots
of every page. The result is one PR comment: "no visual changes", or the
changed pages with a link to a report of before, after and diff images at
`https://djcelaya.github.io/arizona-bootstrap/vr-reports/<branch>/`.

The check passes whenever the comparison ran; it fails only if something
broke. A PR skips it only when every file it changes is on a short list of
files that can't affect the docs' appearance (Markdown outside `site/`, other
workflows, lint settings and the like); any other file runs the comparison.

Editing a PR's title or description doesn't compare again: the run waits for
the comparison of the PR's latest commit and passes only if it passed. The
check is never skipped, because GitHub counts a skipped required check as
passing and a later failure doesn't undo that. A PR from another repository
fails the check (it isn't compared there), rather than skipping it.

To rerun the check for a PR (for example when GitHub failed to start the
automatic run), open the Actions tab, choose **Visual regression**, then **Run
workflow** on the PR's branch. It compares exactly as the automatic run does and
updates the PR's required check and comment; no extra commit or reopening is
needed. A run that finished can also be rerun from its own page.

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

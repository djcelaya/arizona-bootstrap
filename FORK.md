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

## Working in the fork

- Every PR closes an issue in this fork, created first.
- Experiment branches are named `experiment/<slug>` and start from this fork's
  `main`.
- The fork's `main` is upstream `main` plus the fork-only workflow. Sync by
  merging upstream into it, never by force-pushing.

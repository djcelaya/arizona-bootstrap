---
name: Bug report
about: Something in the CSS, JS, or docs doesn't work as it should
title: ''
labels: 'bug'
assignees: ''

---

<!--
⚠️ Public content warning ⚠️
Issues in this repository are public. Don't include sensitive or internal information.

🔒 Security vulnerabilities 🔒
Don't open issues about security vulnerabilities. Follow the security policy:
https://github.com/az-digital/az_quickstart/security/policy

Notes for agents and people filling this in:
- Keep every heading below, in this order. Write "None" or "Unknown" rather than deleting a section.
- Comments like this one don't render. Replace the placeholder text, keep or delete the comments.
- Link pages, not descriptions of pages: a production docs URL, a fork preview URL
  (https://djcelaya.github.io/arizona-bootstrap/<branch>/), or a file path with line numbers.
- Acceptance criteria are checkboxes a reviewer can verify by looking at a page or running a command.
-->

## Problem

<!-- One or two sentences: what is broken, and who it affects. -->

### Steps to reproduce

1. Go to '...'
2. Click on '...'
3. See error

### Expected behavior

<!-- What should happen instead. -->

### Actual behavior

<!-- What happens now. Paste console errors or failing check output in a code block. -->

## Where

- Pages: <!-- URLs where the bug shows up -->
- Source: <!-- e.g. scss/custom/_buttons.scss, js/src/..., site/content/docs/... ; "Unknown" is fine -->
- Version or commit: <!-- e.g. v5.0.3, or a commit SHA -->
- Browser and OS: <!-- e.g. Chrome 131 on macOS 15; Safari on iOS 18 -->

## Impact

<!-- Arizona Bootstrap comes first: say how this relates to Bootstrap itself, then who downstream is affected.
     Tick what applies; leave unknowns unticked and say so in a note. -->

- Bootstrap: <!-- Is this Arizona-specific, or does Bootstrap itself behave this way? Link a twbs/bootstrap issue or docs page if there is one. -->
- Release level: <!-- patch, minor, or major, per RELEASES.md. "Unknown" is fine. -->
- [ ] Changes compiled CSS or JS in `dist/` (every consumer gets it in the next release)
- [ ] Affects **Arizona Quickstart** (az-digital/az_quickstart): its markup, classes, or theme depend on this. Link an az_quickstart issue if one exists.
- [ ] Affects the **Arizona Digital Design System** (az-digital/design): its `components-html` markup or `patches/` copy this.
- [ ] Involves **design tokens**: `scss/_design-tokens*.scss` are copied from az-digital/design. Change the token there first, then copy it here.

## Proposed resolution

<!-- Optional. The fix you'd suggest, and any workaround people can use now. -->

## Acceptance criteria

- [ ] <!-- testable condition, e.g. "The page above shows no console errors" -->
- [ ] <!-- e.g. "The axe scan reports no new serious or critical issues on the page" -->

## Screenshots

<!-- If it's visual, add before/after screenshots or a screen recording. -->

## Additional context

<!-- Anything else: related issues or PRs, links to discussions. -->

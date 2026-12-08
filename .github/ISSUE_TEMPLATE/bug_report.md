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

## Prerequisites

<!-- From Bootstrap's own bug report form. -->

- [ ] I searched open and closed issues for duplicates
- [ ] I [validated the HTML](https://html5.validator.nu/) involved, so the bug isn't a markup error
- [ ] I checked whether plain Bootstrap has the same bug (if so, link the twbs/bootstrap issue, or the browser's bug tracker if it's a browser bug)

## Problem

<!-- One or two sentences: what is broken, and who it affects. -->

### Steps to reproduce

<!-- Write steps anyone can follow without asking you: a person in a browser, or an agent with a shell
     and a headless browser. Start from a URL or a command, not from "my site". One action per step. -->

1. Open <!-- exact URL, e.g. https://digital.arizona.edu/arizona-bootstrap/docs/5.3/components/buttons/ -->
2. <!-- action, e.g. "Resize the window to 375px wide" -->
3. <!-- what you see -->

### Minimal reproduction

<!-- A reduced test case (https://css-tricks.com/reduced-test-cases/): the smallest HTML that shows the bug, loading Arizona Bootstrap from the CDN
     (https://cdn.digital.arizona.edu/lib/arizona-bootstrap/<version>/css/arizona-bootstrap.min.css) or a built dist/.
     Or a command, e.g. "npm run dist" with its error output. "None" if the steps above are enough. -->

```html

```

### Expected behavior

<!-- What should happen instead. -->

### Actual behavior

<!-- What happens now. Paste console errors or failing check output in a code block. -->

## Where

- Pages: <!-- URLs where the bug shows up -->
- Source: <!-- e.g. scss/custom/_buttons.scss, js/src/..., site/content/docs/... ; "Unknown" is fine -->
- Version or commit: <!-- the exact release (e.g. v5.0.3) or commit SHA where it reproduces -->
- Reproduces every time? <!-- yes, sometimes (how often), or only once -->
- Browsers where it happens: <!-- with versions and OS, e.g. Safari 18 on iOS 18 -->
- Browsers where it doesn't: <!-- e.g. Chrome 131 on macOS 15; "Not checked" is fine -->
- Accessibility: <!-- does this block keyboard, screen reader, zoom, or contrast use? "No" or "Unknown" is fine -->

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

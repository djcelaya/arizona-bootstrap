---
name: Feature request
about: Suggest a new component, utility, docs page, or tooling improvement
title: ''
labels: 'enhancement'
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
- State the problem before the solution, so a reviewer can judge other solutions.
- Acceptance criteria are checkboxes a reviewer can verify by looking at a page or running a command.
- Prefer extending Bootstrap's own components, utilities and Sass API over new Arizona-only CSS; say why if not.
- List what is out of scope, so an agent picking this up doesn't build more than was asked.
-->

## Motivation

<!-- The problem this solves, and who has it. Example use cases. -->

## Proposed resolution

<!-- What you'd like to happen. For a component: its markup, classes, and where its docs page goes.
     Link prior art: how Bootstrap (v5 or v6), other design systems, or live sites do it. -->

### Alternatives considered

<!-- Other approaches, and why they're worse. "None" is fine. -->

## Affected areas

- [ ] SCSS (`scss/`)
- [ ] JavaScript (`js/`)
- [ ] Docs site (`site/`)
- [ ] Build, dependencies, or CI (`build/`, `package.json`, `.github/`)

## Impact

<!-- Arizona Bootstrap comes first: say how this relates to Bootstrap itself, then who downstream is affected.
     Tick what applies; leave unknowns unticked and say so in a note. -->

- Bootstrap: <!-- Is this Arizona-specific, or does Bootstrap itself behave this way? Link a twbs/bootstrap issue or docs page if there is one. -->
- Release level: <!-- patch, minor, or major, per RELEASES.md. "Unknown" is fine. -->
- [ ] Changes compiled CSS or JS in `dist/` (every consumer gets it in the next release)
- [ ] Affects **Arizona Quickstart** (az-digital/az_quickstart): its markup, classes, or theme depend on this. Link an az_quickstart issue if one exists.
- [ ] Affects the **Arizona Digital Design System** (az-digital/design): its `components-html` markup or `patches/` copy this.
- [ ] Involves **design tokens**: `scss/_design-tokens*.scss` are copied from az-digital/design. Change the token there first, then copy it here.

## Accessibility and browser support

<!-- Expectations the work must meet. Keep the defaults unless there's a reason not to. -->

- Accessibility: meets WCAG 2.2 AA; keyboard and screen reader behavior: <!-- describe for interactive components -->
- Browsers: every browser in `.browserslistrc`; note any CSS or JS feature that may need a fallback: <!-- e.g. :has(), container queries -->
- Review: link the fork preview and visual regression report in the PR

## Acceptance criteria

- [ ] <!-- testable condition, e.g. "A docs page at /docs/<version>/components/<name>/ shows each variant" -->
- [ ] <!-- e.g. "npm run dist and npm run lint pass" -->

## How to verify

<!-- How a reviewer, person or agent, confirms it's done. Give exact commands (e.g. `npm run dist`)
     and pages to open with what they should show. Each acceptance criterion should map to a step here. -->

1. 

## Out of scope

<!-- What this issue deliberately doesn't cover. -->

## Open questions

<!-- Decisions still needed, and who should make them. -->

## Additional context

<!-- Mockups, screenshots, links to related issues, PRs, or upstream discussions. -->

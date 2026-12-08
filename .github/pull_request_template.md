<!--
Notes for agents and people filling this in:
- Keep every heading below, in this order. Write "None" or "N/A" rather than deleting a section.
- Comments like this one don't render. Replace the placeholder text, keep or delete the comments.
- Write "How to test" so someone with only this PR and a clean checkout can repeat it and get the same result.
- Report what you actually ran. If you didn't run a check, say so under "Not verified"; don't tick its box.
- Tick a check box only after the check is green on this PR, or note why it's red or skipped.
-->

## Summary

<!-- One or two sentences: what this PR does and why. -->

Closes #

## Changes

<!-- The notable changes, as a short list. Name files or areas a reviewer should look at first. -->

-

## How to test

<!-- Write this so a reviewer, a person or an agent, can repeat it exactly and get the same result.
     Start from a clean checkout of this branch. Give commands to copy, and pages with what they should show. -->

### Automated

<!-- Commands you ran, in order, and their result. Add others you ran (e.g. npx playwright test). -->

```sh
npm ci
npm run dist        # result:
npm run lint        # result:
npm run docs-build  # result:
```

### Manual

<!-- Numbered steps: open this URL, do this, expect that. Include viewport and browser where it matters. -->

1. Open <!-- preview URL -->
2. <!-- action -->
3. Expect: <!-- result -->

### Environment

<!-- Node version (`node -v`), OS, browser(s), and whether this ran locally, in a cloud session, or only in CI. -->

### Not verified

<!-- Anything you couldn't run or check, and why (no network, needs a real device, etc.). "None" if everything was verified. -->

## Preview

<!-- The fork preview bot comments the link on this PR. Paste the pages a reviewer should open:
     https://djcelaya.github.io/arizona-bootstrap/<branch>/docs/... (slashes in the branch name become -)
     For visual changes, add before/after screenshots. -->

-

## Impact

<!-- Arizona Bootstrap comes first: Bootstrap alignment, then who downstream is affected. -->

- [ ] Follows Bootstrap's own conventions (Sass API, utilities, component markup); any departure is explained above
- [ ] Changes compiled CSS or JS in `dist/`
- [ ] Renames or removes classes, variables, or markup that sites may rely on (breaking or visual change)
- [ ] Affects **Arizona Quickstart** (az-digital/az_quickstart): linked an az_quickstart issue or PR, or explained why none is needed
- [ ] Affects the **Arizona Digital Design System** (az-digital/design): its `components-html` markup or `patches/` need matching changes
- [ ] Changes **design tokens**: the change was made in az-digital/design first and `scss/_design-tokens*.scss` copied from it, not edited by hand

### Release notes

<!-- For changes consumers will notice: a short note for the release, with how to use or migrate. "None" otherwise. -->

## Types of changes

<!-- Tick every box that applies. The highest level ticked is the release this change needs,
     following RELEASES.md. Unsure? Tick "Other or unknown" and say why above. -->

### Arizona Bootstrap (CSS, JS, docs)
- **Patch release changes**
   - [ ] Bug fix
   - [ ] Accessibility, performance, or security improvement
   - [ ] Code change to satisfy automated linting checks
   - [ ] Documentation clarification
   - [ ] Critical institutional link or brand change
   - [ ] Adding or updating an experimental feature
- **Minor release changes**
   - [ ] New feature (component, utility, variable, or option)
   - [ ] Change to behavior or appearance that existing sites might rely on
   - [ ] Change that risks regressions
   - [ ] Non-critical institutional link or brand change
   - [ ] Risky or disruptive cleanup to comply with coding standards
   - [ ] Tracking a significant upstream Bootstrap update
   - [ ] Promoting an experimental feature to stable
- **Major release changes**
   - [ ] Incompatible change to the CSS or JavaScript (e.g. removed classes or variables, a new Bootstrap major version)
- **Other or unknown**
   - [ ] Other or unknown

### Development dependencies and tooling
- **Patch release changes**
   - [ ] Version bump that dependabot suggests
   - [ ] Change matching minor upstream Bootstrap maintenance
   - [ ] Minor improvement to local development or CI
- **Minor release changes**
   - [ ] Significant refactoring of the build environment
   - [ ] Major change to CI configuration (such as GitHub Actions)
- **Other or unknown**
   - [ ] Other or unknown

### Fork only
- [ ] Fork-only tooling or experiment, not meant for an Arizona Bootstrap release as is

## Checks

<!-- Names match the Checks tab. Note anything red, skipped, or expected to fail, with the reason. -->

- [ ] **Lint**: CSS & SCSS (Stylelint), Unused SCSS variables (fusv), JavaScript (ESLint)
- [ ] **Lint**: Docs HTML (vnu) and Docs links (linkinator)
- [ ] **Accessibility**: Scan docs pages with axe, with no new serious or critical issues
- [ ] **Visual regression**: Compare docs screenshots with base. Every diff is intended and explained above
- [ ] **Fork preview**: the preview link works and shows the change

## Checklist

- [ ] My code follows the code style of this project.
- [ ] I updated the docs for any change to components, classes, or variables.
- [ ] I added or updated tests where it makes sense.
- [ ] I have read the **CONTRIBUTING** document.

## Experiment notes

<!-- For experiment/* branches; delete for other PRs. This PR is the lab notebook a later upstream
     session uses to recreate the work, so keep it current as the work changes. -->

- **Tried and why:**
- **Works:**
- **Broken or unfinished:**
- **Open questions:**

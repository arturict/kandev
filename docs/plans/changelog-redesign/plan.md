---
created: 2027-01-02
status: implemented
requirements:
  - REQ-RELEASE-PR-CHANGELOG-006
system_design:
  - ../../specs/release/system-design/pr-changelog.md
legacy_specs: []
---

# Implementation Plan: Changelog redesign

## Overview

Show each Kandev release as compact, expandable rows and widen What's New.
One work order: the parser, rows and toggle only deliver value together.

## Scope

### In scope

- Rows, groups, severity labels and the Highlights / All commits choice in
  What's New and Settings > Changelog.
- A 768 px desktop dialog and a phone layout.
- A PR-specific user-facing release highlight for this feature.

### Out of scope

- Plugin release entries, release tooling, authored titles and new avatars
  loaded from GitHub.

## Technical approach

- New `apps/web/lib/changelog-entries.ts`: the pure parser from the design.
- New `apps/web/components/release-notes/release-entry-list.tsx`: groups and
  rows, using `@kandev/ui/collapsible`.
- `release-entry-body.tsx`: rows, `@kandev/ui/toggle-group`, Markdown fallback.
- `release-heading.tsx`: localized date through `lib/i18n/formats.ts`.
- `release-notes-dialog.tsx`: `sm:max-w-3xl` instead of `sm:max-w-[560px]`.
- `system.json` in every locale: `changelogHighlights`,
  `changelogAllCommits`, and `changelogReleaseTitle`. Remove
  `changelogViewCommits` and `changelogViewEntries`.
- `.changelog/pr-<number>.json`: the short highlight added after GitHub assigns
  the feature PR number.

## UI mocks

Mock images are shown in the design conversation and are not committed. The
structure below is the requirement.

- **UI-01 desktop dialog** (AC-006.1, .2, .3, .5): fixed header with title,
  version picker and close; scrolling body; fixed Changelog link. Each release
  shows its heading, date, GitHub link and toggle, then groups of one-line
  rows: chevron, optional label, headline, then PR and author at the end.
  Before: a bulleted paragraph per entry, severity sections first, 560 px.
- **UI-02 phone dialog** (AC-006.5): the same order; PR and author move below
  the headline; the toggle takes its own row.

## Tests

| AC | Evidence |
| --- | --- |
| 006.1, .2, .4 | `apps/web/lib/changelog-entries.test.ts` |
| 006.1, .2, .3, .4 | `apps/web/components/release-notes/release-entry-body.test.tsx` |

## E2E tests

Extend `apps/web/e2e/helpers/plugin-changelog.ts`, run by
`tests/system/changelog-redirect.spec.ts` (chromium) and
`tests/system/mobile-plugin-changelog.spec.ts` (mobile-chrome). Update the
`View commits` click in `tests/layout/navigation-hierarchy.spec.ts`.

## Work orders

- [x] [Task 01: Compact release rows](task-01-release-rows.md)

## Verification results

Review fixes completed on 2027-01-02. The [work order](task-01-release-rows.md#results)
records scenario evidence, and [review-fix implementation results](evidence/implementation-results-review-fix.md)
records the current commands and UI review. The initial-session recheck is pending.

- Focused Vitest: 2 files / 8 tests passed.
- Managed Chromium: changelog journey 1 passed; navigation hierarchy 8 passed.
- Managed phone Chromium: changelog journey 1 passed.
- Web typecheck, lint, i18n checks, format check and specification validators passed.
- The plan's parser scenario checked every generated release. Captured Desktop and
  Phone dialogs were reviewed for row hierarchy, wrapping and metadata placement.
- Phone behavior was exercised with mobile Chromium emulation. No physical device
  was available; physical-device validation remains an issue-closure gate.

## Risks

- Headlines are commit titles and can be terse.
- Physical-device validation remains open until checked on a real phone.
- A release body with an unexpected shape falls back to plain Markdown. The
  parser test shall run every generated release and require rows for each one
  that has highlights.

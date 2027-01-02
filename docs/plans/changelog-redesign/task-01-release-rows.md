---
id: "01-release-rows"
specification_version: 1
title: "Compact release rows"
status: done
wave: 1
depends_on: []
finishes_after: []
plan: "plan.md"
requirements:
  - REQ-RELEASE-PR-CHANGELOG-006
acceptance_criteria:
  - AC-RELEASE-PR-CHANGELOG-006.1
  - AC-RELEASE-PR-CHANGELOG-006.2
  - AC-RELEASE-PR-CHANGELOG-006.3
  - AC-RELEASE-PR-CHANGELOG-006.4
  - AC-RELEASE-PR-CHANGELOG-006.5
system_design:
  - ../../specs/release/system-design/pr-changelog.md
---

# Task 01: Compact release rows

## Summary

Render Kandev releases as grouped, expandable rows in both changelog surfaces
and widen What's New.

## In scope

- The files listed under Files likely touched.

## Out of scope

- Plugin entry layout and release tooling.

## Acceptance

- Rows, groups, labels, toggle and fallback match AC-006.1 to .4.
- The dialog matches AC-006.5 on desktop and phone.

## UI mocks

UI-01 desktop dialog and UI-02 phone dialog, described in `plan.md`.

## Scenarios

```json
{"version":1,"inputs":[".changelog/pr-6624.json","apps/web/components/release-notes/release-entry-body.test.tsx","apps/web/components/release-notes/release-entry-body.tsx","apps/web/components/release-notes/release-entry-list.tsx","apps/web/components/release-notes/release-heading.tsx","apps/web/components/release-notes/release-notes-dialog.tsx","apps/web/e2e/helpers/plugin-changelog.ts","apps/web/e2e/tests/layout/navigation-hierarchy.spec.ts","apps/web/lib/changelog-entries.test.ts","apps/web/lib/changelog-entries.ts","apps/web/src/locales/en/system.json","apps/web/src/locales/fr/system.json","apps/web/src/locales/ja/system.json","apps/web/src/locales/ko/system.json","apps/web/src/locales/pseudo/system.json","apps/web/src/locales/pt-pt/system.json","apps/web/src/locales/ru/system.json","apps/web/src/locales/zh-cn/system.json","apps/web/src/locales/zh-hk/system.json","apps/web/src/locales/zh-tw/system.json"],"scenarios":[{"id":"parse-releases","ac":["AC-RELEASE-PR-CHANGELOG-006.1","AC-RELEASE-PR-CHANGELOG-006.2","AC-RELEASE-PR-CHANGELOG-006.4"],"owner":"01-release-rows","setup":"severity, media, unmatched PR, prose and every generated release","action":"parse","expected":"titled grouped rows, or fallback for prose","check":"vitest changelog-entries","surfaces":[]},{"id":"row-behavior","ac":["AC-RELEASE-PR-CHANGELOG-006.2","AC-RELEASE-PR-CHANGELOG-006.3"],"owner":"01-release-rows","setup":"one highlighted and one commit-only release","action":"open rows and switch to All commits","expected":"severity rows start open; only that release switches","check":"vitest release-entry-body","surfaces":[]},{"id":"dialog-journey","ac":["AC-RELEASE-PR-CHANGELOG-006.1","AC-RELEASE-PR-CHANGELOG-006.3","AC-RELEASE-PR-CHANGELOG-006.5"],"owner":"01-release-rows","setup":"seeded plugin changelog fixture","action":"open What's New, expand a row, switch the toggle, open Settings changelog","expected":"rows behave on both surfaces, 768 px desktop, no phone sideways scroll","check":"managed Playwright plus UI review","surfaces":["desktop","phone"]}]}
```

## Verification

The likeliest failure is a real release body that drops or hides an entry.
Compare the parsed entry count with the bullet count for every release.

```bash
(cd apps && pnpm install --frozen-lockfile)
(cd apps/web && pnpm exec vitest run lib/changelog-entries.test.ts components/release-notes hooks/use-release-notes.test.tsx)
(cd apps/web && pnpm run typecheck && pnpm run lint && pnpm run i18n:check)
(cd apps/web && pnpm e2e:run --host --shards 1 --project chromium tests/system/changelog-redirect.spec.ts tests/layout/navigation-hierarchy.spec.ts)
(cd apps/web && pnpm e2e:run --host --shards 1 --project mobile-chrome tests/system/mobile-plugin-changelog.spec.ts)
```

## Files likely touched

- `apps/web/lib/changelog-entries.ts` and its test
- `apps/web/components/release-notes/`
- `apps/web/src/locales/*/system.json`
- `.changelog/pr-<number>.json`
- `apps/web/e2e/helpers/plugin-changelog.ts`
- `apps/web/e2e/tests/layout/navigation-hierarchy.spec.ts`

## Dependencies

None.

## Risks

- E2E helpers select the old `View commits` button and heading text.

## Parallelism

`sequential`

## Inputs

- System design, "Release rows".
- `apps/web/scripts/changelog-section.mjs`: `formatEntries`, the input format.
- `scripts/release/pr-changelog.mjs`: how media follows a bullet.

## Results

```json
[
  {
    "id": "parse-releases",
    "attempt": 1,
    "revision": "a68c7b244aabb8f360ba9ffb3e720737fdd9d9d8 + working tree",
    "digest": "c98a881e5e37fe35518b106d2406c664f735e84529f30266248c46c8afb66f7b",
    "observed": "The parser produced a highlight row for every generated release bullet, preserved author and PR metadata, kept severity and media details, and returned Markdown fallback for unsupported prose. Focused parser tests passed.",
    "evidence": [
      "docs/plans/changelog-redesign/evidence/implementation-results.md"
    ],
    "sha256": {
      "docs/plans/changelog-redesign/evidence/implementation-results.md": "770deb29656ff12c78f83a461579510a09a7fc184b72005a11f8204eb34600f4"
    },
    "verdict": "pass"
  },
  {
    "id": "row-behavior",
    "attempt": 1,
    "revision": "a68c7b244aabb8f360ba9ffb3e720737fdd9d9d8 + working tree",
    "digest": "c98a881e5e37fe35518b106d2406c664f735e84529f30266248c46c8afb66f7b",
    "observed": "Severity rows opened by default, ordinary rows stayed closed, Highlights and All commits were local to each release, and commit-only rows remained static. The focused component tests passed.",
    "evidence": [
      "docs/plans/changelog-redesign/evidence/implementation-results.md"
    ],
    "sha256": {
      "docs/plans/changelog-redesign/evidence/implementation-results.md": "770deb29656ff12c78f83a461579510a09a7fc184b72005a11f8204eb34600f4"
    },
    "verdict": "pass"
  },
  {
    "id": "dialog-journey",
    "attempt": 1,
    "revision": "a68c7b244aabb8f360ba9ffb3e720737fdd9d9d8 + working tree",
    "digest": "c98a881e5e37fe35518b106d2406c664f735e84529f30266248c46c8afb66f7b",
    "observed": "The desktop and phone What's New journeys and the settings changelog interaction passed. The desktop dialog stayed within 768 px; phone headlines wrapped, metadata stacked below, touch targets met the test threshold, and the page had no horizontal overflow.",
    "evidence": [
      "docs/plans/changelog-redesign/evidence/implementation-results.md",
      "apps/web/.pr-assets/plugin-changelog-browses-independent-plugin-releases-before-and-after-a-real-package-update--whats-new-dialog-desktop.png",
      "apps/web/.pr-assets/plugin-changelog-browses-independent-plugin-releases-before-and-after-a-real-package-update--whats-new-dialog-phone.png"
    ],
    "sha256": {
      "docs/plans/changelog-redesign/evidence/implementation-results.md": "770deb29656ff12c78f83a461579510a09a7fc184b72005a11f8204eb34600f4",
      "apps/web/.pr-assets/plugin-changelog-browses-independent-plugin-releases-before-and-after-a-real-package-update--whats-new-dialog-desktop.png": "06291443ef9dddc96a9a09f7e12b2df2e12a8a24bae58c069d846c5e0ffc8cd0",
      "apps/web/.pr-assets/plugin-changelog-browses-independent-plugin-releases-before-and-after-a-real-package-update--whats-new-dialog-phone.png": "6242da2f5000245c52fe7e64fee257b1d0451d06a152464f67f2948c1da71fce"
    },
    "review": {
      "desktop": {
        "capture": "apps/web/.pr-assets/plugin-changelog-browses-independent-plugin-releases-before-and-after-a-real-package-update--whats-new-dialog-desktop.png",
        "simplicity_verdict": "pass",
        "simplicity": "The release header keeps the version selector, view choice and GitHub link distinct while each row keeps its headline and metadata aligned.",
        "visual_verdict": "pass",
        "visual": "The dialog fits its 768 px maximum, uses clear group dividers, and keeps row headlines separate from PR and author links."
      },
      "phone": {
        "capture": "apps/web/.pr-assets/plugin-changelog-browses-independent-plugin-releases-before-and-after-a-real-package-update--whats-new-dialog-phone.png",
        "simplicity_verdict": "pass",
        "simplicity": "The selector and row controls remain reachable, and PR and author links sit under each headline.",
        "visual_verdict": "pass",
        "visual": "Long headlines wrap cleanly, details remain within the dialog, and the capture has no sideways overflow."
      }
    },
    "verdict": "pass"
  },
  {
    "id": "parse-releases",
    "attempt": 2,
    "revision": "4ae0d104d87f3d45e0f4690cf3a18fd74bec6520 + working tree",
    "digest": "3b19a564a95329682bc878b68a36d403bfcb8b50cb9a2053e6b6e9337803fe60",
    "observed": "QA: commit-only releases get cleaned headlines without recasing identifiers; every generated release parses with no lost rows.",
    "evidence": [
      "docs/plans/changelog-redesign/evidence/implementation-results.md"
    ],
    "sha256": {
      "docs/plans/changelog-redesign/evidence/implementation-results.md": "d597742bf6ba264d54032ee649fc809092a48b490f2265a28bc837c7caba4fa3"
    },
    "verdict": "pass",
    "resolution": "Rerun after QA fixes changed the parser, row layout, heading and toggle."
  },
  {
    "id": "row-behavior",
    "attempt": 2,
    "revision": "4ae0d104d87f3d45e0f4690cf3a18fd74bec6520 + working tree",
    "digest": "3b19a564a95329682bc878b68a36d403bfcb8b50cb9a2053e6b6e9337803fe60",
    "observed": "QA: severity rows open, others closed, keyboard opens a row, All commits stays scoped to one release.",
    "evidence": [
      "docs/plans/changelog-redesign/evidence/implementation-results.md"
    ],
    "sha256": {
      "docs/plans/changelog-redesign/evidence/implementation-results.md": "d597742bf6ba264d54032ee649fc809092a48b490f2265a28bc837c7caba4fa3"
    },
    "verdict": "pass",
    "resolution": "Rerun after QA fixes changed the parser, row layout, heading and toggle."
  },
  {
    "id": "dialog-journey",
    "attempt": 2,
    "revision": "4ae0d104d87f3d45e0f4690cf3a18fd74bec6520 + working tree",
    "digest": "3b19a564a95329682bc878b68a36d403bfcb8b50cb9a2053e6b6e9337803fe60",
    "observed": "QA: compared with the mocks on desktop, tablet and phone after fixing truncation, toggle, headings, alignment and focus; no sideways overflow; chromium and phone specs passed.",
    "evidence": [
      "docs/plans/changelog-redesign/evidence/implementation-results.md",
      "apps/web/.pr-assets/plugin-changelog-browses-independent-plugin-releases-before-and-after-a-real-package-update--whats-new-dialog-desktop.png",
      "apps/web/.pr-assets/plugin-changelog-browses-independent-plugin-releases-before-and-after-a-real-package-update--whats-new-dialog-phone.png"
    ],
    "sha256": {
      "docs/plans/changelog-redesign/evidence/implementation-results.md": "d597742bf6ba264d54032ee649fc809092a48b490f2265a28bc837c7caba4fa3",
      "apps/web/.pr-assets/plugin-changelog-browses-independent-plugin-releases-before-and-after-a-real-package-update--whats-new-dialog-desktop.png": "69297ebadd1cabc08386ebbaa9be8ab4f35abd8395097a95ea5ae5fdc571ff3d",
      "apps/web/.pr-assets/plugin-changelog-browses-independent-plugin-releases-before-and-after-a-real-package-update--whats-new-dialog-phone.png": "eac845f7c8243edc0139f09578fe66288e49de650d07876f8bd8c58613cd1646"
    },
    "review": {
      "desktop": {
        "capture": "apps/web/.pr-assets/plugin-changelog-browses-independent-plugin-releases-before-and-after-a-real-package-update--whats-new-dialog-desktop.png",
        "simplicity_verdict": "pass",
        "simplicity": "The release header keeps the version selector, view choice and GitHub link distinct while each row keeps its headline and metadata aligned.",
        "visual_verdict": "pass",
        "visual": "The dialog fits its 768 px maximum, uses clear group dividers, and keeps row headlines separate from PR and author links."
      },
      "phone": {
        "capture": "apps/web/.pr-assets/plugin-changelog-browses-independent-plugin-releases-before-and-after-a-real-package-update--whats-new-dialog-phone.png",
        "simplicity_verdict": "pass",
        "simplicity": "The selector and row controls remain reachable, and PR and author links sit under each headline.",
        "visual_verdict": "pass",
        "visual": "Long headlines wrap cleanly, details remain within the dialog, and the capture has no sideways overflow."
      }
    },
    "verdict": "pass",
    "resolution": "Rerun after QA fixes changed the parser, row layout, heading and toggle."
  },
  {
    "id": "parse-releases",
    "attempt": 3,
    "revision": "fc6e184128da897835f5be4675da3ef2f881bb6e + working tree",
    "digest": "ae8b8b1d7afd96a1567f23c908df35c010090a7ab8412420b8c3abd877ca48eb",
    "observed": "All matching highlight details and media remain in the corresponding All commits row; all generated releases retained their expected rows. The parser suite passed.",
    "evidence": [
      "docs/plans/changelog-redesign/evidence/implementation-results-review-fix.md"
    ],
    "sha256": {
      "docs/plans/changelog-redesign/evidence/implementation-results-review-fix.md": "3ec344f24a60739991accba59549e95db27af17304ebb082927aa0bde72a348d"
    },
    "verdict": "pass",
    "resolution": "Rerun after review fixes preserved all matching highlight content and updated the parser contract."
  },
  {
    "id": "row-behavior",
    "attempt": 3,
    "revision": "fc6e184128da897835f5be4675da3ef2f881bb6e + working tree",
    "digest": "ae8b8b1d7afd96a1567f23c908df35c010090a7ab8412420b8c3abd877ca48eb",
    "observed": "Commit-only releases render commit rows without a mode toggle. Heading-only parsed releases keep readable Markdown, and Markdown formatting in row headlines renders correctly. Focused component tests passed.",
    "evidence": [
      "docs/plans/changelog-redesign/evidence/implementation-results-review-fix.md"
    ],
    "sha256": {
      "docs/plans/changelog-redesign/evidence/implementation-results-review-fix.md": "3ec344f24a60739991accba59549e95db27af17304ebb082927aa0bde72a348d"
    },
    "verdict": "pass",
    "resolution": "Rerun after review fixes added missing component coverage and Markdown handling."
  },
  {
    "id": "dialog-journey",
    "attempt": 3,
    "revision": "fc6e184128da897835f5be4675da3ef2f881bb6e + working tree",
    "digest": "ae8b8b1d7afd96a1567f23c908df35c010090a7ab8412420b8c3abd877ca48eb",
    "observed": "The desktop Chromium run passed 9 tests and the mobile Chromium run passed 1 test. Fresh desktop and phone captures showed the grouped changelog within the intended dialog sizes, wrapped phone headlines and reachable metadata. Phone behavior was tested with mobile emulation; physical-device validation remains an issue-closure gate.",
    "evidence": [
      "docs/plans/changelog-redesign/evidence/implementation-results-review-fix.md",
      "apps/web/.pr-assets/plugin-changelog-browses-independent-plugin-releases-before-and-after-a-real-package-update--whats-new-dialog-desktop.png",
      "apps/web/.pr-assets/plugin-changelog-browses-independent-plugin-releases-before-and-after-a-real-package-update--whats-new-dialog-phone.png"
    ],
    "sha256": {
      "docs/plans/changelog-redesign/evidence/implementation-results-review-fix.md": "3ec344f24a60739991accba59549e95db27af17304ebb082927aa0bde72a348d",
      "apps/web/.pr-assets/plugin-changelog-browses-independent-plugin-releases-before-and-after-a-real-package-update--whats-new-dialog-desktop.png": "07fd7fa6111e64d8ffdd2628bdbd2c1a6a070bae5b2bc4f38a68ac62dde58226",
      "apps/web/.pr-assets/plugin-changelog-browses-independent-plugin-releases-before-and-after-a-real-package-update--whats-new-dialog-phone.png": "b2c9ed7e1253a2aaaa71a2bea2730a5c62a4840e2ca70595587876d0668ebe5d"
    },
    "review": {
      "desktop": {
        "capture": "apps/web/.pr-assets/plugin-changelog-browses-independent-plugin-releases-before-and-after-a-real-package-update--whats-new-dialog-desktop.png",
        "simplicity_verdict": "pass",
        "simplicity": "The release title, view toggle, release link and row metadata remain distinct and easy to scan.",
        "visual_verdict": "pass",
        "visual": "The 768 px dialog contains the grouped rows and keeps headlines separate from PR and author links."
      },
      "phone": {
        "capture": "apps/web/.pr-assets/plugin-changelog-browses-independent-plugin-releases-before-and-after-a-real-package-update--whats-new-dialog-phone.png",
        "simplicity_verdict": "pass",
        "simplicity": "The release selector and view choice remain reachable, and row metadata stays associated with its headline.",
        "visual_verdict": "pass",
        "visual": "Phone headlines wrap, metadata follows each headline, and the capture has no horizontal overflow."
      }
    },
    "verdict": "pass",
    "resolution": "Rerun after review fixes changed headline rendering, fallback behavior, row aggregation and the navigation readability assertion."
  }
]
```

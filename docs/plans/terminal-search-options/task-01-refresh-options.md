---
id: "01-refresh-options"
specification_version: 1
title: "Refresh xterm results on option changes"
status: done
wave: 1
depends_on: []
finishes_after: []
plan: "plan.md"
requirements:
  - REQ-UI-TERMINAL-RENDERING-003
acceptance_criteria:
  - AC-UI-TERMINAL-RENDERING-003.1
  - AC-UI-TERMINAL-RENDERING-003.2
system_design:
  - ../../specs/ui/system-design/terminal-rendering.md
---

# Task 01: Refresh xterm results on option changes

## Summary

Reset xterm search decorations and cached results when an existing terminal
search option changes. The current query and new options determine the count.

## In scope

- The shared terminal search hook and focused browser coverage.

## Out of scope

- Other panel searches, terminal input and transport.

## Acceptance

- Toggling Match case and Regular expression refreshes the count and highlights for the unchanged query.
- With no matches the counter shows `0 / 0`. Next and Previous retain traversal on stable options.

## UI mocks

[UI-01](mocks.html) for AC-UI-TERMINAL-RENDERING-003.1 and .2 shows the same
search bar and controls with the corrected count and highlights.

## Scenarios

```json
{"version":1,"inputs":["apps/web/components/task/use-terminal-search.ts","apps/web/e2e/tests/search/terminal-search.spec.ts"],"scenarios":[{"id":"refresh-option-results","ac":["AC-UI-TERMINAL-RENDERING-003.1","AC-UI-TERMINAL-RENDERING-003.2"],"owner":"01-refresh-options","setup":"Open terminal search on lowercase shell output","action":"Toggle Match case or Regular expression without editing the query","expected":"Counter and decorations follow the current options, including zero matches","check":"managed Playwright","surfaces":["desktop"]}]}
```

## Verification

Run the existing T4 case first and confirm the mismatch. Extend it to toggle
back, verify the regex toggle with the same query, and run the entire spec for
the resulting count and unchanged navigation. Set the suite's explicit retry
count to zero in the verification checkout for this run and restore it afterward.

```bash
cd apps/web
pnpm e2e:run --host tests/search/terminal-search.spec.ts -- --retries=0
```

## Files likely touched

- `apps/web/components/task/use-terminal-search.ts`
- `apps/web/e2e/tests/search/terminal-search.spec.ts`

## Dependencies

None.

## Risks

An invalidation during ordinary match traversal can reset selection.

## Parallelism

Sequential.

## Inputs

- [Terminal search requirement](../../specs/ui/requirements/terminal-rendering.md#req-ui-terminal-rendering-003-current-terminal-search-results).
- [Terminal search design](../../specs/ui/system-design/terminal-rendering.md#terminal-search).
- The existing T4 Playwright case and the installed xterm addon's `findNext` and `clearDecorations` methods.

## Results

```json
[
  {
    "id": "refresh-option-results",
    "attempt": 1,
    "revision": "461f211a822ed45fa7236202aaa457ccfe096505",
    "digest": "d882676776a061ad58c53436dfead028aee8d6cd200b71232456e3c59bbbb74e",
    "observed": "Match case and regular expression changes recomputed the unchanged query in Chromium, including zero matches.",
    "evidence": [
      "/home/worker/.kandev/tasks/check-main-ci-look-f_arjzv1xm/.kandev-artifacts/runs/search-fixes/e2e.log"
    ],
    "verdict": "pass",
    "review": {
      "desktop": {
        "capture": "/home/worker/.kandev/tasks/check-main-ci-look-f_arjzv1xm/.kandev-artifacts/runs/search-fixes/terminal-search.png",
        "simplicity": "The search controls and count remain in one row.",
        "visual": "The active Match case control appears with the corrected zero count.",
        "simplicity_verdict": "pass",
        "visual_verdict": "pass"
      }
    },
    "sha256": {
      "/home/worker/.kandev/tasks/check-main-ci-look-f_arjzv1xm/.kandev-artifacts/runs/search-fixes/e2e.log": "7f7fbf5fffc2221b5fecfa845df8642e7af097fbd0f6f1eaae7fb2b58d444fdc",
      "/home/worker/.kandev/tasks/check-main-ci-look-f_arjzv1xm/.kandev-artifacts/runs/search-fixes/terminal-search.png": "5d92eba8d65c438a5710bc6deab07412ca76c7d13a77b0ff466d8fd11422283e"
    }
  }
]
```

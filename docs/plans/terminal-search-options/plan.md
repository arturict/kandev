---
created: 2027-01-02
status: done
requirements:
  - REQ-UI-TERMINAL-RENDERING-003
system_design:
  - ../../specs/ui/system-design/terminal-rendering.md
legacy_specs: []
---

# Implementation Plan: Refresh terminal search after option changes

## Overview

Main CI reproduced a stale count when changing Match case while searching for
uppercase `HELLO` in lowercase shell output. The pinned xterm addon records the
new options before checking for an options change, so the active selection
updates but the highlights and count can still reflect the previous search.
[E2E job](https://github.com/kdlbs/kandev/actions/runs/53298919899/job/165062148449)

## Scope

### In scope

- Refresh terminal results when the existing Match case and Regular expression options change.

### Out of scope

- Search layout, terminal transport, dependency updates, and search in other panels.

## Technical approach

Invalidate the addon's cached term and decorations on option changes in
`useTerminalSearch`. Let the existing effect run the valid query with the new
options and publish the addon's result event.

## UI mocks

[UI-01](mocks.html) shows the desktop terminal search bar after enabling Match case
for AC-UI-TERMINAL-RENDERING-003.1 and .2. The before count comes from the failed
test. The search field, count, toggle and navigation buttons keep their current
order and position. The terminal search bar uses the same component on phone.

## Tests

Use the existing T4 case-sensitivity regression to check zero matches and
extend it to switch back without editing the query. Verify a same-query regex
toggle against distinguishing terminal text.

## E2E tests

Run `apps/web/e2e/tests/search/terminal-search.spec.ts` in Chromium for
AC-UI-TERMINAL-RENDERING-003.1 and .2.

## Work orders

- [x] [Task 01: Refresh xterm results on option changes](task-01-refresh-options.md)

## Verification results

The managed Chromium run passed all six search tests on the first attempt.


## Risks

Invalidating on every navigation could reset match traversal. Limit invalidation
to option changes and retain the existing Next and Previous coverage.

---
created: 2027-01-02
status: implemented
requirements:
  - REQ-PLATFORM-RESOURCES-001
system_design:
  - ../../specs/platform/system-design/session-resources.md
legacy_specs: []
---

# Implementation Plan: Task Manager refresh timing

## Overview

Give users two seconds to read the table between automatic updates. One web change covers all tabs because they share the same session readings.

## Scope

### In scope

Group routine updates in the visible dialog on desktop and phone. Preserve immediate interaction and invalidation.

### Out of scope

Sampling settings, backend scheduling, other meters, layout and copy. Publication is deferred to the assigned PR step.

## Technical approach

In `apps/web/components/system-metrics/task-manager.tsx`, let TaskManagerDialog pass one snapshot to TaskManagerContent and derive selectedEntry from it. Individual streams already target two seconds but can arrive out of phase. Use one fixed two-second interval for the visible dialog and keep eligibility checks live. No protocol changes.

## Tests

For AC-PLATFORM-RESOURCES-001.7 extend TaskManagerDialog in `task-manager.test.tsx` with fake timers for staggered readings, immediate removal and reopening.

## E2E tests

For AC-PLATFORM-RESOURCES-001.7 verify stable ordering between updates and responsive selection in `apps/web/e2e/tests/task/session-resources.spec.ts` (chromium) and `mobile-session-resources.spec.ts` (mobile-chrome).

## Work orders

- [x] [Task 01: Group Task Manager updates](task-01-refresh.md)

## Verification results

The focused Task Manager suite passed 22 tests. Desktop session-resources passed 7 browser tests and mobile session-resources passed 2. Typecheck, changed-file lint, E2E sleep lint, formatting, spec validation and spec lint passed. The PR release highlight validated against its base and head. Phone coverage uses mobile Chrome emulation; no physical iOS or Android device was tested, so physical-device validation remains an issue-closure gate.

Review found that withdrawn process details remained visible between updates. The corrected candidate clears an execution-A snapshot on a fresh same-session execution-B frame, refreshes the authorized page with coalesced requests, and ignores superseded or delayed stale frames. Both browser journeys passed on the unchanged production implementation; after a test-only fixture ID correction, the 22-test dialog suite, typecheck and changed-file lint passed again. Mobile coverage uses emulation.

The delivery correction at `999a42687f174a522d4636e39c9dd2eebf512b5d` keeps the two-second batch boundary across an unchanged background page refresh. It also sanitizes unavailable frames on initial load and scheduled snapshots, so residual process commands cannot appear in expanded rows or search. All 25 Task Manager tests, web typecheck, changed-file Oxlint and formatting passed. Desktop Chromium passed 7 tests and mobile Chrome emulation passed 2. Physical-device validation remains untested.

## Risks

A timer reset on every incoming reading could freeze a busy table. Holding a removed session could expose stale details.

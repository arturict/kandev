---
id: "01-refresh"
specification_version: 1
title: "Group Task Manager updates"
status: done
wave: 1
depends_on: []
finishes_after: []
plan: "plan.md"
requirements:
  - REQ-PLATFORM-RESOURCES-001
acceptance_criteria:
  - AC-PLATFORM-RESOURCES-001.7
system_design:
  - ../../specs/platform/system-design/session-resources.md
---

# Task 01: Group Task Manager updates

## Summary

Refresh all visible session readings together. Keep the dialog responsive between updates.

## In scope

TaskManagerDialog snapshot timing, live validity checks and regression coverage.

## Out of scope

Collection rates, history retention, settings and rendered layout.

## Acceptance

- Show current valid readings on entry and the latest batch every 2000 ms across all tabs.
- Apply controls and invalidations immediately. Stop on hide or close and start fresh on return.

## Scenarios

```json
{
  "version": 1,
  "inputs": [
    "apps/web/components/system-metrics/task-manager.tsx",
    "apps/web/components/system-metrics/task-manager.test.tsx",
    "apps/web/components/system-metrics/use-task-manager-frames.ts",
    "apps/web/hooks/use-resource-demand.ts",
    "apps/web/lib/session-resource-activity.ts",
    "apps/web/e2e/tests/task/session-resources.spec.ts",
    "apps/web/e2e/tests/task/mobile-session-resources.spec.ts",
    "apps/web/e2e/tests/task/task-manager-refresh-helpers.ts",
    ".changelog/pr-6629.json"
  ],
  "scenarios": [
    {
      "id": "batch",
      "ac": ["AC-PLATFORM-RESOURCES-001.7"],
      "owner": "01-refresh",
      "setup": "two sessions sorted by CPU",
      "action": "send staggered updates that reverse CPU order and change tabs",
      "expected": "latest values and order change together at two seconds, controls respond immediately",
      "check": "Vitest fake clock and managed Playwright on desktop and phone",
      "surfaces": []
    },
    {
      "id": "release",
      "ac": ["AC-PLATFORM-RESOURCES-001.7"],
      "owner": "01-refresh",
      "setup": "open Processes with current details",
      "action": "remove access mid-interval, hide, resume, close and reopen",
      "expected": "details clear immediately, no hidden timer or obsolete data on return",
      "check": "Vitest dialog lifecycle with fake timers",
      "surfaces": []
    },
    {
      "id": "highlight",
      "ac": ["AC-PLATFORM-RESOURCES-001.7"],
      "owner": "01-refresh",
      "setup": "PR-scoped highlight for the completed Task Manager behavior",
      "action": "validate the highlight against the PR base and current head",
      "expected": "the current PR number has a schema-valid summary of the synchronized refresh",
      "check": "pr-changelog validator against the PR base and head",
      "surfaces": []
    }
  ]
}
```

## Verification

Timing only, with unchanged layouts. For batch, insert frames at 500 and 1500 ms. Assert initial values at 1999 ms and the newest values and footer at 2000 ms. Repeat under continuous input to catch timer starvation. Record the assertions and both browser results for a CPU order reversal and immediate selection. For release, record immediate removal and one fresh update cycle after return. Both scenarios cover AC-PLATFORM-RESOURCES-001.7.

```bash
(cd apps && pnpm install --frozen-lockfile)
(cd apps/web && pnpm exec vitest run components/system-metrics/task-manager.test.tsx && pnpm run typecheck)
(make build-backend build-web && cd apps/web && pnpm e2e:run --project=chromium tests/task/session-resources.spec.ts && pnpm e2e:run --project=mobile-chrome tests/task/mobile-session-resources.spec.ts)
git diff --check
```

## Files likely touched

- `apps/web/components/system-metrics/task-manager.tsx`
- `apps/web/components/system-metrics/task-manager.test.tsx`
- `apps/web/components/system-metrics/use-task-manager-frames.ts`
- `apps/web/e2e/tests/task/session-resources.spec.ts`
- `apps/web/e2e/tests/task/mobile-session-resources.spec.ts`
- `apps/web/e2e/tests/task/task-manager-refresh-helpers.ts`
- `.changelog/pr-6629.json`

## Dependencies

None.

## Risks

Never retain invalid process details until the next tick. Check session and execution identity against live data.

## Parallelism

sequential

## Inputs

- [Scoped usage](../../specs/platform/requirements/session-resources.md#req-platform-resources-001-scoped-usage)
- [Collection rates](../../specs/platform/system-design/session-resources.md#collection-rates)
- `task-manager.tsx` uses useDocumentVisible and useResourceDemand in TaskManagerDialog.
- Extend “shows machine footer totals and default CPU descending sort” in `task-manager.test.tsx`.

## Results

Browser evidence uses desktop Chromium and mobile Chrome emulation. No physical iOS or Android device was tested, so physical-device validation remains an issue-closure gate.

```json
[
  {
    "id": "batch",
    "attempt": 1,
    "revision": "2c97a22c2c3367135006e7ed5410ea5dd3d369ea + working tree",
    "digest": "e5bef97be05133845e5a3b14efbd2e7b17d6686c9febc95528508e2c8a137d65",
    "command": "cd apps/web && pnpm exec vitest run components/system-metrics/task-manager.test.tsx --reporter=dot; CAPTURE_PR_ASSETS=1 scripts/run-quiet e2e --summary -- pnpm --dir apps/web e2e:run --host --shards 1 --project chromium e2e/tests/task/session-resources.spec.ts; CAPTURE_PR_ASSETS=1 scripts/run-quiet e2e --summary -- pnpm --dir apps/web e2e:run --host --reuse-build --shards 1 --project mobile-chrome -- e2e/tests/task/mobile-session-resources.spec.ts",
    "observed": "The fake-clock test held the initial values at 1,999 ms, applied both readings and the CPU order reversal at 2,000 ms, then held updates arriving at 2,500 and 3,500 ms until the 4,000 ms tick. The focused suite passed 21 tests; Chromium passed 7 browser tests and mobile-chrome passed 2. During TDD, the first harness attempt exposed store capture outside StateProvider and was corrected; the intended red then showed the 500 ms value publishing early before the implementation passed.",
    "evidence": [
      "~/.cache/kdev-control/runs/task-manager-refresh/01/vitest.log",
      "~/.cache/kdev-control/runs/task-manager-refresh/01/desktop-e2e.log",
      "~/.cache/kdev-control/runs/task-manager-refresh/01/phone-e2e.log",
      "apps/web/.pr-assets/task-manager-batched-refresh-desktop.png",
      "apps/web/.pr-assets/task-manager-batched-refresh-phone.png"
    ],
    "sha256": {
      "~/.cache/kdev-control/runs/task-manager-refresh/01/vitest.log": "e47d58aeb3d663982c38d5ab8a983520ceb1afaeb15bd95499958b367a0681ab",
      "~/.cache/kdev-control/runs/task-manager-refresh/01/desktop-e2e.log": "8affd0360c907cfe6395bd7f9e0a6aafd4fc8e7dcdd1e9923c90b455372b526e",
      "~/.cache/kdev-control/runs/task-manager-refresh/01/phone-e2e.log": "ce2fe3e1d3ab626436c7c677b56bedc2a95ae84d17baa67eef9f8abad9e28324",
      "apps/web/.pr-assets/task-manager-batched-refresh-desktop.png": "e4dc62a6fe5006afd43f6bfa4d382dcc4448990bac37005bce1afe334fb7973a",
      "apps/web/.pr-assets/task-manager-batched-refresh-phone.png": "ceaf5a7cfa1c63b2d4028d89ed32a744ed06f8f33312cbf1499e36d18a78e1ae"
    },
    "verdict": "pass",
    "review": {
      "desktop": {
        "capture": "apps/web/.pr-assets/task-manager-batched-refresh-desktop.png",
        "simplicity_verdict": "pass",
        "visual_verdict": "pass",
        "simplicity": "CPU order changes with the published readings, leaving each session easy to compare.",
        "visual": "The Task Manager title, tabs, row labels, metrics and host footer are readable without clipping or overlap."
      },
      "phone": {
        "capture": "apps/web/.pr-assets/task-manager-batched-refresh-phone.png",
        "simplicity_verdict": "pass",
        "visual_verdict": "pass",
        "simplicity": "Session cards keep CPU, RAM and disk values together while the latest CPU order is visible.",
        "visual": "Both session cards and the host footer fit the phone dialog with readable labels and no clipping."
      }
    }
  },
  {
    "id": "release",
    "attempt": 1,
    "revision": "2c97a22c2c3367135006e7ed5410ea5dd3d369ea + working tree",
    "digest": "e5bef97be05133845e5a3b14efbd2e7b17d6686c9febc95528508e2c8a137d65",
    "command": "cd apps/web && pnpm exec vitest run components/system-metrics/task-manager.test.tsx --reporter=dot",
    "observed": "The selected process details cleared immediately after identity and access invalidation. Hiding cleared the interval; resume and close/reopen used fresh current readings. The focused Task Manager suite passed 21 tests.",
    "evidence": [
      "~/.cache/kdev-control/runs/task-manager-refresh/01/vitest.log"
    ],
    "sha256": {
      "~/.cache/kdev-control/runs/task-manager-refresh/01/vitest.log": "e47d58aeb3d663982c38d5ab8a983520ceb1afaeb15bd95499958b367a0681ab"
    },
    "verdict": "pass",
    "review": {}
  },
  {
    "id": "batch",
    "attempt": 2,
    "revision": "9891b5350335e2aa443e07f2f16b47c0e04194af + working tree",
    "digest": "87ccbf5b130bd08dad71b070f0d3a7f2f77b75547689e510103726cb9c94c5d1",
    "command": "cd apps/web && pnpm exec vitest run components/system-metrics/task-manager.test.tsx --reporter=dot; pnpm run typecheck; CAPTURE_PR_ASSETS=1 scripts/run-quiet e2e --summary -- pnpm --dir apps/web e2e:run --host --shards 1 --project chromium e2e/tests/task/session-resources.spec.ts; CAPTURE_PR_ASSETS=1 scripts/run-quiet e2e --summary -- pnpm --dir apps/web e2e:run --host --reuse-build --shards 1 --project mobile-chrome -- e2e/tests/task/mobile-session-resources.spec.ts",
    "observed": "The fake-clock test held the initial values at 1,999 ms, applied both readings and the CPU order reversal at 2,000 ms, then held updates arriving at 2,500 and 3,500 ms until the 4,000 ms tick. Typecheck passed, Chromium passed 7 browser tests, mobile-chrome passed 2 and the focused suite passed 21.",
    "evidence": [
      "~/.cache/kdev-control/runs/task-manager-refresh/01/vitest.log",
      "~/.cache/kdev-control/runs/task-manager-refresh/01/typecheck.log",
      "~/.cache/kdev-control/runs/task-manager-refresh/01/desktop-e2e.log",
      "~/.cache/kdev-control/runs/task-manager-refresh/01/phone-e2e.log",
      "apps/web/.pr-assets/task-manager-batched-refresh-desktop.png",
      "apps/web/.pr-assets/task-manager-batched-refresh-phone.png"
    ],
    "sha256": {
      "~/.cache/kdev-control/runs/task-manager-refresh/01/vitest.log": "9524f97e86a9377b361b6c3e7e817bc7d3491b7284ea57acadb90ce12ac95061",
      "~/.cache/kdev-control/runs/task-manager-refresh/01/typecheck.log": "22ae4ea3ae2b5c7f50c49b2bea810eb1844ed4fb96a3cce59e27cc4fd8f1902a",
      "~/.cache/kdev-control/runs/task-manager-refresh/01/desktop-e2e.log": "dee14ae70619f07aba547339fbfce6e0c7ccbb4168e4177f4e1bfdc178280c61",
      "~/.cache/kdev-control/runs/task-manager-refresh/01/phone-e2e.log": "5a4fc361c16e1da8ac38d5befd11ad8276f26fe7b30295cc123bdfb4d57799a1",
      "apps/web/.pr-assets/task-manager-batched-refresh-desktop.png": "56a4acacb2560a8f41d924db051439df7b3117b5c3be5bc2e159433e0ea4bf22",
      "apps/web/.pr-assets/task-manager-batched-refresh-phone.png": "ceaf5a7cfa1c63b2d4028d89ed32a744ed06f8f33312cbf1499e36d18a78e1ae"
    },
    "verdict": "pass",
    "review": {
      "desktop": {
        "capture": "apps/web/.pr-assets/task-manager-batched-refresh-desktop.png",
        "simplicity_verdict": "pass",
        "visual_verdict": "pass",
        "simplicity": "CPU order changes with the published readings, leaving each session easy to compare.",
        "visual": "The Task Manager title, tabs, row labels, metrics and host footer are readable without clipping or overlap."
      },
      "phone": {
        "capture": "apps/web/.pr-assets/task-manager-batched-refresh-phone.png",
        "simplicity_verdict": "pass",
        "visual_verdict": "pass",
        "simplicity": "Session cards keep CPU, RAM and disk values together while the latest CPU order is visible.",
        "visual": "Both session cards and the host footer fit the phone dialog with readable labels and no clipping."
      }
    },
    "resolution": "Added the PR highlight to the declared work-order inputs and reran the focused tests and both managed browser journeys at the final input digest."
  },
  {
    "id": "release",
    "attempt": 2,
    "revision": "9891b5350335e2aa443e07f2f16b47c0e04194af + working tree",
    "digest": "87ccbf5b130bd08dad71b070f0d3a7f2f77b75547689e510103726cb9c94c5d1",
    "command": "cd apps/web && pnpm exec vitest run components/system-metrics/task-manager.test.tsx --reporter=dot",
    "observed": "The selected process details cleared immediately after identity and access invalidation. Hiding cleared the interval; resume and close/reopen used fresh current readings. The focused Task Manager suite passed 21 tests.",
    "evidence": [
      "~/.cache/kdev-control/runs/task-manager-refresh/01/vitest.log"
    ],
    "sha256": {
      "~/.cache/kdev-control/runs/task-manager-refresh/01/vitest.log": "9524f97e86a9377b361b6c3e7e817bc7d3491b7284ea57acadb90ce12ac95061"
    },
    "verdict": "pass",
    "review": {},
    "resolution": "Added the PR highlight to the declared work-order inputs and reran the dialog lifecycle test at the final input digest."
  },
  {
    "id": "highlight",
    "attempt": 1,
    "revision": "9891b5350335e2aa443e07f2f16b47c0e04194af + working tree",
    "digest": "87ccbf5b130bd08dad71b070f0d3a7f2f77b75547689e510103726cb9c94c5d1",
    "command": "node scripts/release/pr-changelog.mjs validate 6629 ee40ad82d905ac572d3777807f5731f392be7d07 HEAD",
    "observed": "The PR 6629 release highlight passed schema and base/head validation against the current PR base and branch head.",
    "evidence": [
      "~/.cache/kdev-control/runs/task-manager-refresh/01/highlight-validation.log"
    ],
    "sha256": {
      "~/.cache/kdev-control/runs/task-manager-refresh/01/highlight-validation.log": "1a21931bab6d87bfda84b21e051f33e0a65e86c74bb15a4c90584f7194120136"
    },
    "verdict": "pass",
    "review": {}
  },
  {
    "id": "batch",
    "attempt": 3,
    "revision": "e6c289ac2886a60b0953b5198173322ed2cc4d93 + review correction",
    "digest": "1ef9cbed98bf9d354787469dc1901f21059e3ed38265c029b881d1b7fe22a63a",
    "command": "cd apps/web && pnpm exec vitest run components/system-metrics/task-manager.test.tsx --reporter=verbose && pnpm run typecheck. Managed Chromium and mobile-chrome commands in the private qa6629/run script.",
    "observed": "All 21 tests passed. Both browsers passed the existing picker or Status journey and a separate staggered frame probe. CPU order and footer changed together.",
    "evidence": [
      "~/.cache/kdev-control/runs/qa6629/vitest",
      "~/.cache/kdev-control/runs/qa6629/types",
      "~/.cache/kdev-control/runs/qa6629/chromium",
      "~/.cache/kdev-control/runs/qa6629/mobile-chrome",
      "~/.cache/kdev-control/runs/qa6629/desktop.png",
      "~/.cache/kdev-control/runs/qa6629/phone.png"
    ],
    "sha256": {
      "~/.cache/kdev-control/runs/qa6629/vitest": "36559df9aac7f6d76d2f0fd876918b6b087ab199f6eaf3da31980d2ce050777c",
      "~/.cache/kdev-control/runs/qa6629/types": "22ae4ea3ae2b5c7f50c49b2bea810eb1844ed4fb96a3cce59e27cc4fd8f1902a",
      "~/.cache/kdev-control/runs/qa6629/chromium": "6251ab1b16c5b685441deb5767d7c791dccfd88aca7ef641f8e06db56ee7efad",
      "~/.cache/kdev-control/runs/qa6629/mobile-chrome": "544d2c1bb6ca495d4761a141f8cc3791b37da314f85de1ac2099c2d395fc735e",
      "~/.cache/kdev-control/runs/qa6629/desktop.png": "75fe57f5067ac3d6ce4943e5a1c0ec67e2135ca8deef387a9d147f80df50c51e",
      "~/.cache/kdev-control/runs/qa6629/phone.png": "4142fa8076ce00b18afb82551c0eea7c2783d52b21aab9836e83ee0964d84588"
    },
    "verdict": "pass",
    "review": {},
    "resolution": "Rechecked after dropping withdrawn process details immediately between scheduled updates."
  },
  {
    "id": "release",
    "attempt": 3,
    "revision": "e6c289ac2886a60b0953b5198173322ed2cc4d93 + review correction",
    "digest": "1ef9cbed98bf9d354787469dc1901f21059e3ed38265c029b881d1b7fe22a63a",
    "command": "cd apps/web && pnpm exec vitest run components/system-metrics/task-manager.test.tsx --reporter=verbose",
    "observed": "The new assertion failed before the fix. With the correction, a totals-only update cleared the process immediately. Details returned at the next tick. Hide, close and Retry passed.",
    "evidence": [
      "~/.cache/kdev-control/runs/qa6629/vitest",
      "~/.cache/kdev-control/runs/qa6629/red"
    ],
    "sha256": {
      "~/.cache/kdev-control/runs/qa6629/vitest": "36559df9aac7f6d76d2f0fd876918b6b087ab199f6eaf3da31980d2ce050777c",
      "~/.cache/kdev-control/runs/qa6629/red": "e86f3d2c33276047bfced49d59ac331becf87388649c2399c4208865fdc2a35c"
    },
    "verdict": "pass",
    "review": {},
    "resolution": "Rechecked after dropping withdrawn process details immediately between scheduled updates."
  },
  {
    "id": "highlight",
    "attempt": 2,
    "revision": "e6c289ac2886a60b0953b5198173322ed2cc4d93 + review correction",
    "digest": "1ef9cbed98bf9d354787469dc1901f21059e3ed38265c029b881d1b7fe22a63a",
    "command": "node scripts/release/pr-changelog.mjs validate 6629 origin/main HEAD",
    "observed": "The unchanged release highlight validated successfully.",
    "evidence": ["~/.cache/kdev-control/runs/qa6629/highlight"],
    "sha256": {
      "~/.cache/kdev-control/runs/qa6629/highlight": "6f8a4ee9d9c0badbd0e34e353f1527ff57fb3da8556ba3fff245dc3b392dd234"
    },
    "verdict": "pass",
    "review": {},
    "resolution": "Rechecked after dropping withdrawn process details immediately between scheduled updates."
  },
  {
    "id": "batch",
    "attempt": 4,
    "revision": "7247ff953a80c2277340cd1cf921567d7465523f + working tree",
    "digest": "53be99d5f6ce9785dbe7e4096c1b69f69f0f18da650e81bfa8a33d65dd448518",
    "command": "cd apps/web && pnpm exec vitest run components/system-metrics/task-manager.test.tsx --reporter=dot && pnpm run typecheck; changed-file oxlint and e2e sleep lint; CAPTURE_PR_ASSETS=1 scripts/run-quiet e2e --summary -- pnpm --dir apps/web e2e:run --host --shards 1 --project chromium e2e/tests/task/session-resources.spec.ts; CAPTURE_PR_ASSETS=1 scripts/run-quiet e2e --summary -- pnpm --dir apps/web e2e:run --host --reuse-build --shards 1 --project mobile-chrome -- e2e/tests/task/mobile-session-resources.spec.ts",
    "observed": "All 22 focused tests passed, including immediate clearing on a fresh same-session execution mismatch, coalescing while a list read was in flight, recovery after a later fresh execution-B frame, ignoring a superseded response, and keeping a delayed execution-A frame out of the selected Processes tab. The access-denial retry budget stayed at one recovery. Typecheck, changed-file oxlint, E2E sleep lint, formatter and git diff checks passed. Desktop Chromium passed 7 tests and mobile Chrome emulation passed 2 on the unchanged production implementation; the only later edit was a test-fixture execution ID correction, and the focused suite was rerun.",
    "evidence": [
      "~/.cache/kdev-control/runs/qa6629/correction/vitest.log",
      "~/.cache/kdev-control/runs/qa6629/correction/typecheck.log",
      "~/.cache/kdev-control/runs/qa6629/correction/desktop-e2e.log",
      "~/.cache/kdev-control/runs/qa6629/correction/mobile-e2e.log",
      "~/.cache/kdev-control/runs/qa6629/correction/changed-file-oxlint.log",
      "~/.cache/kdev-control/runs/qa6629/correction/e2e-sleep-lint.log"
    ],
    "sha256": {
      "~/.cache/kdev-control/runs/qa6629/correction/vitest.log": "481c276a1fbb107877c53a5c81f56a3f0b1d41890475b4684cb2745b0bab3103",
      "~/.cache/kdev-control/runs/qa6629/correction/typecheck.log": "22ae4ea3ae2b5c7f50c49b2bea810eb1844ed4fb96a3cce59e27cc4fd8f1902a",
      "~/.cache/kdev-control/runs/qa6629/correction/desktop-e2e.log": "6041b1be8785c2fa5da9b46c67ab15c766fa356a724af1814dd3e639fac3e511",
      "~/.cache/kdev-control/runs/qa6629/correction/mobile-e2e.log": "ee0d402f81a13ada6b4e1b192642be43e6e0cbe1e2a344ac798946c709993d67",
      "~/.cache/kdev-control/runs/qa6629/correction/changed-file-oxlint.log": "19eaf43821a7660ec323a87c8457bf74823beb296c39f5e01aa8a683aa50f061",
      "~/.cache/kdev-control/runs/qa6629/correction/e2e-sleep-lint.log": "598310e749bf964898074e1a078a081301ee41bc533e552495953100ebbc8203"
    },
    "verdict": "pass",
    "review": {},
    "resolution": "Restored the approved execution-mismatch contract without changing scope; repeated current checks before sending the candidate for scoped recheck."
  },
  {
    "id": "release",
    "attempt": 4,
    "revision": "7247ff953a80c2277340cd1cf921567d7465523f + working tree",
    "digest": "53be99d5f6ce9785dbe7e4096c1b69f69f0f18da650e81bfa8a33d65dd448518",
    "command": "cd apps/web && pnpm exec vitest run components/system-metrics/task-manager.test.tsx --reporter=dot",
    "observed": "All 22 dialog tests passed. A fresh execution-B frame cleared execution-A process details immediately, refreshed the authorized row without switching tabs, recovered after a subsequent fresh B reading when the list lagged, and did not restore A from a delayed stale frame. The superseded response and second access-denial retry were ignored.",
    "evidence": ["~/.cache/kdev-control/runs/qa6629/correction/vitest.log"],
    "sha256": {
      "~/.cache/kdev-control/runs/qa6629/correction/vitest.log": "481c276a1fbb107877c53a5c81f56a3f0b1d41890475b4684cb2745b0bab3103"
    },
    "verdict": "pass",
    "review": {},
    "resolution": "Added lifecycle coverage for the approved execution mismatch recovery and reran the full Task Manager dialog suite."
  },
  {
    "id": "highlight",
    "attempt": 3,
    "revision": "114e9121c245c7c0b3a652e48e2e9faf1c794136",
    "digest": "53be99d5f6ce9785dbe7e4096c1b69f69f0f18da650e81bfa8a33d65dd448518",
    "command": "node scripts/release/pr-changelog.mjs validate 6629 origin/main HEAD",
    "observed": "The PR 6629 release highlight passed schema and base/head validation against the current origin/main and corrected candidate commit.",
    "evidence": ["~/.cache/kdev-control/runs/qa6629/correction/highlight-validation.log"],
    "sha256": {
      "~/.cache/kdev-control/runs/qa6629/correction/highlight-validation.log": "19eaf43821a7660ec323a87c8457bf74823beb296c39f5e01aa8a683aa50f061"
    },
    "verdict": "pass",
    "review": {},
    "resolution": "Revalidated the existing PR highlight on the corrected execution-mismatch candidate."
  },
  {
    "id": "batch",
    "attempt": 5,
    "revision": "999a42687f174a522d4636e39c9dd2eebf512b5d",
    "digest": "adb069f861dd3f22b5d18f5d649e3bb39047b2067f92c5e5702349af330805c8",
    "command": "Focused Task Manager Vitest; web typecheck; changed-file Oxlint; verification formatter check; managed Chromium and mobile-chrome session-resource journeys; git diff check; merge-tree checks against recorded and live PR bases.",
    "observed": "All 25 Task Manager tests passed. At 500 ms, s1 stayed at 1.5 cores after its live value changed to 0.25 and s2 triggered a mismatch refresh whose authorized page still reported execution A. The 1.5 reading remained through 1,999 ms and changed at 2,000 ms. Existing lifecycle coverage still passed for B recovery after a lagging list, stale A suppression, coalesced requests and the access-denial retry budget. Typecheck, changed-file Oxlint and formatting passed. Desktop Chromium passed 7 tests and mobile Chrome emulation passed 2. The recorded base ee40ad82d905ac572d3777807f5731f392be7d07 and live base ad87e7a6c8757320b7e6e8148c8bc5a2e8a30bbd both merged cleanly with the prior PR head; changed paths did not overlap.",
    "evidence": [
      "~/.cache/kdev-control/runs/qa6629/fixup2/red-regressions.log",
      "~/.cache/kdev-control/runs/qa6629/fixup2/vitest.log",
      "~/.cache/kdev-control/runs/qa6629/fixup2/typecheck.log",
      "~/.cache/kdev-control/runs/qa6629/fixup2/changed-file-lint.log",
      "~/.cache/kdev-control/runs/qa6629/fixup2/format.log",
      "~/.cache/kdev-control/runs/qa6629/fixup2/desktop-e2e.log",
      "~/.cache/kdev-control/runs/qa6629/fixup2/mobile-e2e.log"
    ],
    "sha256": {
      "~/.cache/kdev-control/runs/qa6629/fixup2/red-regressions.log": "ad34b284732a88bffc2422de7ce28be510a0f471572e11b61f66e4a0f1f75a4f",
      "~/.cache/kdev-control/runs/qa6629/fixup2/vitest.log": "28f1784cb1106c67ad3c064ed09402b775cfffe1bc290852b126ddb324b612f8",
      "~/.cache/kdev-control/runs/qa6629/fixup2/typecheck.log": "22ae4ea3ae2b5c7f50c49b2bea810eb1844ed4fb96a3cce59e27cc4fd8f1902a",
      "~/.cache/kdev-control/runs/qa6629/fixup2/changed-file-lint.log": "19eaf43821a7660ec323a87c8457bf74823beb296c39f5e01aa8a683aa50f061",
      "~/.cache/kdev-control/runs/qa6629/fixup2/format.log": "8dff17cfc1b63f651c621132586f109f110c87c198e199f7455c6b0ec4712ce5",
      "~/.cache/kdev-control/runs/qa6629/fixup2/desktop-e2e.log": "3f7f31f69ac40cebf06db3aa3dcd59ccd4d506470923f7a9467b78eb2a30d1f2",
      "~/.cache/kdev-control/runs/qa6629/fixup2/mobile-e2e.log": "ce570af8a738e2037e682f4cfeb7f6c7462469e03cfa2a171eb168751b423755"
    },
    "verdict": "pass",
    "review": {},
    "resolution": "Added a fake-clock regression for unchanged page responses, then verified the corrected snapshot cadence and current execution recovery on the same input digest."
  },
  {
    "id": "release",
    "attempt": 5,
    "revision": "999a42687f174a522d4636e39c9dd2eebf512b5d",
    "digest": "adb069f861dd3f22b5d18f5d649e3bb39047b2067f92c5e5702349af330805c8",
    "command": "cd apps/web && pnpm exec vitest run components/system-metrics/task-manager.test.tsx --reporter=dot",
    "observed": "All 25 dialog tests passed. Unavailable frames with residual process commands were sanitized on initial load and stayed clear after a full two-second refresh; search and expanded row detail did not expose the withdrawn command. Fresh B recovery, delayed stale A suppression, coalescing and access-denial retry behavior remained passing.",
    "evidence": [
      "~/.cache/kdev-control/runs/qa6629/fixup2/red-regressions.log",
      "~/.cache/kdev-control/runs/qa6629/fixup2/vitest.log"
    ],
    "sha256": {
      "~/.cache/kdev-control/runs/qa6629/fixup2/red-regressions.log": "ad34b284732a88bffc2422de7ce28be510a0f471572e11b61f66e4a0f1f75a4f",
      "~/.cache/kdev-control/runs/qa6629/fixup2/vitest.log": "28f1784cb1106c67ad3c064ed09402b775cfffe1bc290852b126ddb324b612f8"
    },
    "verdict": "pass",
    "review": {},
    "resolution": "Added distinct initial-load and scheduled-refresh regression cases for unavailable frames and reran the complete dialog suite."
  },
  {
    "id": "highlight",
    "attempt": 4,
    "revision": "999a42687f174a522d4636e39c9dd2eebf512b5d",
    "digest": "adb069f861dd3f22b5d18f5d649e3bb39047b2067f92c5e5702349af330805c8",
    "command": "node scripts/release/pr-changelog.mjs validate 6629 origin/main HEAD",
    "observed": "PR 6629 release highlight validation passed against live origin/main ad87e7a6c8757320b7e6e8148c8bc5a2e8a30bbd and candidate 999a42687f174a522d4636e39c9dd2eebf512b5d.",
    "evidence": ["~/.cache/kdev-control/runs/qa6629/fixup2/highlight-validation.log"],
    "sha256": {
      "~/.cache/kdev-control/runs/qa6629/fixup2/highlight-validation.log": "19eaf43821a7660ec323a87c8457bf74823beb296c39f5e01aa8a683aa50f061"
    },
    "verdict": "pass",
    "review": {},
    "resolution": "Revalidated the existing PR highlight on the corrected source and test candidate."
  }
]
```

---
id: "01-repository-set-portal"
specification_version: 1
title: "Restore the repository-set branch picker portal"
status: done
wave: 1
depends_on: []
finishes_after: []
plan: "plan.md"
requirements:
  - REQ-WORKSPACES-REPOSITORY-SETS-002
acceptance_criteria:
  - AC-WORKSPACES-REPOSITORY-SETS-002.7
  - AC-WORKSPACES-REPOSITORY-SETS-002.8
  - AC-WORKSPACES-REPOSITORY-SETS-002.9
system_design:
  - ../../specs/workspaces/system-design/repository-sets.md
---

# Restore the repository-set branch picker portal

## Summary

Keep branch popovers reachable inside the repository-set modal and preserve
the touch picker in the phone drawer.

## In scope

- Move the desktop popover host outside the editor's scrolling body.
- Verify refresh, branch selection, branch persistence, and phone scrolling.

## Out of scope

- Branch fetching, saved base representation, and repository-set APIs.

## Acceptance

- Desktop branch results scroll independently, Refresh accepts pointer input,
  and saving preserves the chosen branch.
- The phone picker stays inside the viewport, supports touch scrolling, and
  applies the selected branch.

## UI mocks

- [UI-01](mocks.html?view=ui-01) shows the desktop popover, including a bounded
  branch list below Search and Refresh (`AC-WORKSPACES-REPOSITORY-SETS-002.7`,
  `AC-WORKSPACES-REPOSITORY-SETS-002.8`, `AC-WORKSPACES-REPOSITORY-SETS-002.9`).
- [UI-03](mocks.html?view=ui-03) shows the phone editor and the picker it opens.
  The editor has one scrolling body and safe-area actions. The touch picker
  has its own branch results scroll region (`AC-WORKSPACES-REPOSITORY-SETS-002.7`,
  `AC-WORKSPACES-REPOSITORY-SETS-002.8`, `AC-WORKSPACES-REPOSITORY-SETS-002.9`).

## Scenarios

```json
{
  "version": 1,
  "inputs": [
    "docs/plans/main-settings-regressions/mocks.html",
    "apps/web/app/settings/workspace/workspace-repository-set-editor.tsx",
    "apps/web/app/settings/workspace/workspace-repository-set-editor-members.tsx",
    "apps/web/app/settings/workspace/workspace-repository-set-editor.test.tsx",
    "apps/web/components/settings/settings-dialog.tsx",
    "apps/web/components/task-create-dialog-pill.tsx",
    "apps/web/components/task-create-dialog-pill-surfaces.tsx",
    "apps/web/hooks/use-task-create-dialog-popover-container.tsx",
    "apps/web/e2e/tests/settings/workspace-repository-sets.spec.ts",
    "apps/web/e2e/tests/settings/mobile-workspace-repository-sets.spec.ts"
  ],
  "scenarios": [
    {
      "id": "desktop-branch-picker",
      "ac": [
        "AC-WORKSPACES-REPOSITORY-SETS-002.7",
        "AC-WORKSPACES-REPOSITORY-SETS-002.8",
        "AC-WORKSPACES-REPOSITORY-SETS-002.9"
      ],
      "owner": "01-repository-set-portal",
      "setup": "Open the desktop set editor with a repository containing local and remote branches",
      "action": "Scroll the branch list, filter and refresh it, then choose a branch and save the set",
      "expected": "Refresh is clickable, branch names and origin badges remain usable, and the saved base matches the selected branch",
      "check": "Managed Chromium workspace-repository-sets.spec.ts",
      "surfaces": [
        "desktop"
      ]
    },
    {
      "id": "phone-branch-picker",
      "ac": [
        "AC-WORKSPACES-REPOSITORY-SETS-002.7",
        "AC-WORKSPACES-REPOSITORY-SETS-002.8",
        "AC-WORKSPACES-REPOSITORY-SETS-002.9"
      ],
      "owner": "01-repository-set-portal",
      "setup": "Open a repository set with a long branch list in the phone drawer",
      "action": "Swipe the branch results, search for the last branch, and tap it",
      "expected": "The list scrolls without dismissing the drawer, the picker fits the viewport, and tapping applies the selected branch",
      "check": "Managed mobile-chrome mobile-workspace-repository-sets.spec.ts",
      "surfaces": [
        "phone"
      ]
    }
  ]
}
```

## Verification

Run from `apps/web`.

```bash
pnpm exec vitest run app/settings/workspace/workspace-repository-set-editor.test.tsx
pnpm e2e:run --host tests/settings/workspace-repository-sets.spec.ts -- --retries=0
pnpm e2e:run --host --reuse-build --project mobile-chrome tests/settings/mobile-workspace-repository-sets.spec.ts -- --retries=0
```

## Files likely touched

- `apps/web/app/settings/workspace/workspace-repository-set-editor.tsx`

## Dependencies

None.

## Risks

Mounting the popover inside the form can clip it. Mounting it outside
the modal can block pointer input or take focus out of the editor.

## Parallelism

Sequential.

## Inputs

- [Requirements](../../specs/workspaces/requirements/repository-sets.md) and [system design](../../specs/workspaces/system-design/repository-sets.md#shared-branch-selector).
- Browser scenarios and implementation inputs listed above.

## Results

```json
[
  {
    "id": "desktop-branch-picker",
    "attempt": 1,
    "revision": "85c1a024ade43f41a059fb39d8e9e995e81aa565",
    "digest": "2bd79525e86a3228fa6477e5bae197d65d9a239c823d201f75b9cc57937e49c0",
    "observed": "The branch list scrolled, Refresh remained clickable, and the set retained its saved base.",
    "evidence": [
      "/home/worker/.kandev/tasks/check-main-ci-look-f_arjzv1xm/.kandev-artifacts/runs/settings-review.HQLo3M/desktop.log",
      "/home/worker/.kandev/tasks/check-main-ci-look-f_arjzv1xm/.kandev-artifacts/runs/settings-review.HQLo3M/unit.log"
    ],
    "review": {
      "desktop": {
        "capture": "/home/worker/.kandev/tasks/check-main-ci-look-f_arjzv1xm/.kandev-artifacts/runs/settings-review.HQLo3M/desktop/workspace-repository-sets-creates-edits-and-deletes-a-set-without-touching-its-repositories--desktop-repository-set-branch-scroll.png",
        "simplicity": "Search, Refresh, and branch selection occupy one picker.",
        "visual": "The branch list stays clipped to its scroll region and Refresh stays visible beside Search.",
        "simplicity_verdict": "pass",
        "visual_verdict": "pass"
      }
    },
    "sha256": {
      "/home/worker/.kandev/tasks/check-main-ci-look-f_arjzv1xm/.kandev-artifacts/runs/settings-review.HQLo3M/desktop.log": "86cd9cd1536372d67494d0e7bbb2870074c570e049a6565328aa0727f0a06f2c",
      "/home/worker/.kandev/tasks/check-main-ci-look-f_arjzv1xm/.kandev-artifacts/runs/settings-review.HQLo3M/unit.log": "97f73ac4546faa2faf24dad297a98429ab90d489e871d51ff70ba7da3f63dc6a",
      "/home/worker/.kandev/tasks/check-main-ci-look-f_arjzv1xm/.kandev-artifacts/runs/settings-review.HQLo3M/desktop/workspace-repository-sets-creates-edits-and-deletes-a-set-without-touching-its-repositories--desktop-repository-set-branch-scroll.png": "cba23a99977c2925f59fee1e087c8b4bff44f12342798e069ce00d8536070336"
    },
    "verdict": "pass"
  },
  {
    "id": "phone-branch-picker",
    "attempt": 1,
    "revision": "85c1a024ade43f41a059fb39d8e9e995e81aa565",
    "digest": "2bd79525e86a3228fa6477e5bae197d65d9a239c823d201f75b9cc57937e49c0",
    "observed": "Swiping scrolled the list without closing the editor, and the last branch was reachable and selectable.",
    "evidence": [
      "/home/worker/.kandev/tasks/check-main-ci-look-f_arjzv1xm/.kandev-artifacts/runs/settings-review.HQLo3M/phone.log",
      "/home/worker/.kandev/tasks/check-main-ci-look-f_arjzv1xm/.kandev-artifacts/runs/settings-review.HQLo3M/unit.log"
    ],
    "review": {
      "phone": {
        "capture": "/home/worker/.kandev/tasks/check-main-ci-look-f_arjzv1xm/.kandev-artifacts/runs/settings-review.HQLo3M/phone/mobile-workspace-repository-sets-scrolls-a-long-branch-list-by-touch-without-dismissing-the-editor--mobile-repository-set-branch-scroll.png",
        "simplicity": "Search, Refresh, and branch selection occupy one picker.",
        "visual": "The branch sheet stays within the phone viewport and the rows fit its width.",
        "simplicity_verdict": "pass",
        "visual_verdict": "pass"
      }
    },
    "sha256": {
      "/home/worker/.kandev/tasks/check-main-ci-look-f_arjzv1xm/.kandev-artifacts/runs/settings-review.HQLo3M/phone.log": "9b23a14626bd7a81274f14e7a4252a378d66ebe97719d5db14a658f7caa2162d",
      "/home/worker/.kandev/tasks/check-main-ci-look-f_arjzv1xm/.kandev-artifacts/runs/settings-review.HQLo3M/unit.log": "97f73ac4546faa2faf24dad297a98429ab90d489e871d51ff70ba7da3f63dc6a",
      "/home/worker/.kandev/tasks/check-main-ci-look-f_arjzv1xm/.kandev-artifacts/runs/settings-review.HQLo3M/phone/mobile-workspace-repository-sets-scrolls-a-long-branch-list-by-touch-without-dismissing-the-editor--mobile-repository-set-branch-scroll.png": "1647f726d3b2a9a49233ca27f113c69b735db408ec884dad72a3822802f29957"
    },
    "verdict": "pass"
  }
]
```

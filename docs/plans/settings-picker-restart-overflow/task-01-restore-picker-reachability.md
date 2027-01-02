---
id: "01-restore-picker-reachability"
specification_version: 1
title: "Restore picker reachability"
status: done
wave: 1
depends_on: []
finishes_after: []
plan: "plan.md"
requirements:
  - REQ-WORKSPACES-REMOTE-REPOSITORY-REGISTRATION-001
  - REQ-UI-SETTINGS-FORMS-002
acceptance_criteria:
  - AC-WORKSPACES-REMOTE-REPOSITORY-REGISTRATION-001.2
  - AC-WORKSPACES-REMOTE-REPOSITORY-REGISTRATION-001.9
  - AC-UI-SETTINGS-FORMS-002.7
system_design:
  - ../../specs/workspaces/system-design/remote-repository-registration.md
  - ../../specs/ui/system-design/settings-forms.md
---

# Task 01 — Restore picker reachability

## Acceptance

- The final desktop result can be reached by scrolling or using the keyboard.
- A pasted self-managed GitLab repository can register with the selected branch.
- The phone restart dialog stays within the viewport after opening with a long timings list.

## Scenarios

```json
{"version":1,"inputs":["apps/web/app/settings/workspace/workspace-add-remote-repository-dialog.tsx","apps/web/components/settings/settings-dialog.tsx","apps/web/e2e/tests/settings/repository-add-remote.spec.ts","apps/web/e2e/tests/layout/mobile-startup-progress.spec.ts"],"scenarios":[{"id":"desktop-picker","ac":["AC-WORKSPACES-REMOTE-REPOSITORY-REGISTRATION-001.2","AC-WORKSPACES-REMOTE-REPOSITORY-REGISTRATION-001.9"],"owner":"01-restore-picker-reachability","setup":"Open the workspace remote repository picker with a long provider catalog","action":"Reach the final result by wheel or keyboard and register a GitLab URL with an alternate branch","expected":"The results stay reachable and the selected repository and branch register","check":"Managed Chromium remote repository spec","surfaces":["desktop"]},{"id":"phone-restart","ac":["AC-UI-SETTINGS-FORMS-002.7"],"owner":"01-restore-picker-reachability","setup":"Open the phone restart dialog with a long timings snapshot","action":"Wait for entrance motion and scroll the timing list","expected":"The dialog is contained within the phone viewport and reload stays reachable","check":"Managed mobile Chromium startup spec","surfaces":["phone"]}]}
```

## Verification

```bash
cd apps/web
pnpm e2e:run --host tests/settings/repository-add-remote.spec.ts -- --retries=0
pnpm e2e:run --host --reuse-build --project mobile-chrome tests/layout/mobile-startup-progress.spec.ts -- --retries=0
```

## Files likely touched

- `apps/web/app/settings/workspace/workspace-add-remote-repository-dialog.tsx`
- `apps/web/components/settings/settings-dialog.tsx`
- `apps/web/e2e/tests/layout/mobile-startup-progress.spec.ts`

## Results

```json
[
  {
    "id": "desktop-picker",
    "attempt": 1,
    "revision": "7835717fdbead1a48bf2f25deaab1c2fda4b6850",
    "digest": "0cde6fef82076b8edc17e1064106759812512d6f99dac6fa9c016ad687ea9b51",
    "observed": "The last result was reachable by wheel and keyboard, and the self-managed GitLab flow registered the develop branch.",
    "evidence": [
      "/home/worker/.kandev/tasks/check-main-ci-look-f_arjzv1xm/.kandev-artifacts/runs/settings-picker-restart-overflow/remote-final.log"
    ],
    "review": {
      "desktop": {
        "capture": "/home/worker/.kandev/tasks/check-main-ci-look-f_arjzv1xm/.kandev-artifacts/runs/settings-picker-restart-overflow/desktop.png",
        "simplicity": "Existing controls remain in the same order.",
        "visual": "The final focused repository is fully visible.",
        "simplicity_verdict": "pass",
        "visual_verdict": "pass"
      }
    },
    "sha256": {
      "/home/worker/.kandev/tasks/check-main-ci-look-f_arjzv1xm/.kandev-artifacts/runs/settings-picker-restart-overflow/desktop.png": "db7d5cb7d080ea6507e1dd486e06285636f65cf906202faff58a584f967a6463",
      "/home/worker/.kandev/tasks/check-main-ci-look-f_arjzv1xm/.kandev-artifacts/runs/settings-picker-restart-overflow/remote-final.log": "3459ed7b58945fb55f215bcda2f80de129fcecc2f4f25696af26c7ff05c24701"
    },
    "verdict": "pass"
  },
  {
    "id": "phone-restart",
    "attempt": 1,
    "revision": "7835717fdbead1a48bf2f25deaab1c2fda4b6850",
    "digest": "0cde6fef82076b8edc17e1064106759812512d6f99dac6fa9c016ad687ea9b51",
    "observed": "The settled restart dialog fit the viewport. The timing list scrolled and Reload page remained reachable.",
    "evidence": [
      "/home/worker/.kandev/tasks/check-main-ci-look-f_arjzv1xm/.kandev-artifacts/runs/settings-picker-restart-overflow/phone-final.log"
    ],
    "review": {
      "phone": {
        "capture": "/home/worker/.kandev/tasks/check-main-ci-look-f_arjzv1xm/.kandev-artifacts/runs/settings-picker-restart-overflow/phone.png",
        "simplicity": "Existing controls remain in the same order.",
        "visual": "The restart sheet and its reload action fit inside the phone viewport.",
        "simplicity_verdict": "pass",
        "visual_verdict": "pass"
      }
    },
    "sha256": {
      "/home/worker/.kandev/tasks/check-main-ci-look-f_arjzv1xm/.kandev-artifacts/runs/settings-picker-restart-overflow/phone.png": "d549f67744b3e98e659e44d18c824f258bd0cbe32ea4febacfd3b1c66f94f836",
      "/home/worker/.kandev/tasks/check-main-ci-look-f_arjzv1xm/.kandev-artifacts/runs/settings-picker-restart-overflow/phone-final.log": "db76140acd2e32299324c7b131fcd8f99f6d301d03bb269fdebe321f2e3cd711"
    },
    "verdict": "pass"
  }
]
```

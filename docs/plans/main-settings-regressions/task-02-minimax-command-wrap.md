---
id: "02-minimax-command-wrap"
specification_version: 1
title: "Restore MiniMax login command wrapping"
status: done
wave: 1
depends_on: []
finishes_after: []
plan: "plan.md"
requirements:
  - REQ-AGENTS-MINIMAX-001
acceptance_criteria:
  - AC-AGENTS-MINIMAX-001.2
system_design:
  - ../../specs/agents/system-design/minimax-code.md
---

# Restore MiniMax login command wrapping

## Summary

Restore a readable command preview for the MiniMax quick sign-in
presentation on desktop and phone.

## In scope

- Restore wrapping for the quick presentation.
- Verify the account picker surface at both widths and wait for the model
  options to settle before saving in the browser test.

## Out of scope

- Sign-in requests, region values, terminal sessions, and post-login validation.

## Acceptance

- The full quick sign-in command wraps and remains within the preview.
- Both browser journeys complete sign-in and launch the selected saved model.

## UI mocks

[UI-02](mocks.html?view=ui-02) shows the same command above the terminal
before and after wrapping. The terminal stays below the preview and the
Done action stays in the footer (`AC-AGENTS-MINIMAX-001.2`).

## Scenarios

```json
{
  "version": 1,
  "inputs": [
    "docs/plans/main-settings-regressions/mocks.html",
    "apps/web/components/settings/pty-terminal-dialog.tsx",
    "apps/web/components/settings/pty-terminal-dialog.test.tsx",
    "apps/web/components/settings/settings-dialog.tsx",
    "apps/web/components/settings/agent-login-dialog.tsx",
    "apps/web/components/settings/minimax-login-region.tsx",
    "apps/web/e2e/tests/settings/minimax-agent.spec.ts",
    "apps/web/e2e/tests/settings/mobile-minimax-agent.spec.ts",
    "apps/web/e2e/tests/settings/minimax-agent-helpers.ts",
    "apps/web/e2e/helpers/minimax-acp-fixture.mjs"
  ],
  "scenarios": [
    {
      "id": "desktop-minimax-sign-in",
      "ac": [
        "AC-AGENTS-MINIMAX-001.2"
      ],
      "owner": "02-minimax-command-wrap",
      "setup": "Install the MiniMax fixture and open region selection on desktop",
      "action": "Switch through phone and desktop widths, sign in, and save a different model",
      "expected": "The region picker follows the viewport, the full command fits, and the saved model launches",
      "check": "Managed Chromium minimax-agent.spec.ts",
      "surfaces": [
        "desktop"
      ]
    },
    {
      "id": "phone-minimax-sign-in",
      "ac": [
        "AC-AGENTS-MINIMAX-001.2"
      ],
      "owner": "02-minimax-command-wrap",
      "setup": "Install the MiniMax fixture and open sign-in at phone width",
      "action": "Choose Global by touch, inspect the command, and complete sign-in and model selection",
      "expected": "The full command wraps inside the preview and the selected model persists and launches",
      "check": "Managed mobile-chrome mobile-minimax-agent.spec.ts",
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
pnpm e2e:run --host tests/settings/minimax-agent.spec.ts -- --retries=0
pnpm e2e:run --host --reuse-build --project mobile-chrome tests/settings/mobile-minimax-agent.spec.ts -- --retries=0
```

## Files likely touched

- `apps/web/components/settings/pty-terminal-dialog.tsx`

## Dependencies

None.

## Risks

Keep the wrapping rule scoped to the quick presentation because the
standard preview has a single-line layout.

## Parallelism

Sequential.

## Inputs

- [Requirements](../../specs/agents/requirements/minimax-code.md) and [system design](../../specs/agents/system-design/minimax-code.md#identity-and-setup).
- Browser scenarios and implementation inputs listed above.

## Results

```json
[
  {
    "id": "desktop-minimax-sign-in",
    "attempt": 1,
    "revision": "85c1a024ade43f41a059fb39d8e9e995e81aa565",
    "digest": "8ccfd082b4e8355ecbb31332ca0f7fc611e45e55c8ed695eff2fa33d2d71cd1b",
    "observed": "The picker changed from drawer to dialog, sign-in completed, and the selected saved model launched.",
    "evidence": [
      "/home/worker/.kandev/tasks/check-main-ci-look-f_arjzv1xm/.kandev-artifacts/runs/settings-review.HQLo3M/desktop.log",
      "/home/worker/.kandev/tasks/check-main-ci-look-f_arjzv1xm/.kandev-artifacts/runs/settings-review.HQLo3M/unit.log"
    ],
    "review": {
      "desktop": {
        "capture": "/home/worker/.kandev/tasks/check-main-ci-look-f_arjzv1xm/.kandev-artifacts/runs/settings-review.HQLo3M/desktop/minimax-agent-native-minimax-install-login-and-selected-model-task-work--login.png",
        "simplicity": "The command stays above the terminal in the quick sign-in presentation.",
        "visual": "The full login command wraps within the preview.",
        "simplicity_verdict": "pass",
        "visual_verdict": "pass"
      }
    },
    "sha256": {
      "/home/worker/.kandev/tasks/check-main-ci-look-f_arjzv1xm/.kandev-artifacts/runs/settings-review.HQLo3M/desktop.log": "86cd9cd1536372d67494d0e7bbb2870074c570e049a6565328aa0727f0a06f2c",
      "/home/worker/.kandev/tasks/check-main-ci-look-f_arjzv1xm/.kandev-artifacts/runs/settings-review.HQLo3M/unit.log": "97f73ac4546faa2faf24dad297a98429ab90d489e871d51ff70ba7da3f63dc6a",
      "/home/worker/.kandev/tasks/check-main-ci-look-f_arjzv1xm/.kandev-artifacts/runs/settings-review.HQLo3M/desktop/minimax-agent-native-minimax-install-login-and-selected-model-task-work--login.png": "f8ad1d0545b5262ce7573e37e89089a90929525619ae477126706542c6d0374f"
    },
    "verdict": "pass"
  },
  {
    "id": "phone-minimax-sign-in",
    "attempt": 1,
    "revision": "85c1a024ade43f41a059fb39d8e9e995e81aa565",
    "digest": "8ccfd082b4e8355ecbb31332ca0f7fc611e45e55c8ed695eff2fa33d2d71cd1b",
    "observed": "Global sign-in completed via touch, and the selected saved model launched.",
    "evidence": [
      "/home/worker/.kandev/tasks/check-main-ci-look-f_arjzv1xm/.kandev-artifacts/runs/settings-review.HQLo3M/phone.log",
      "/home/worker/.kandev/tasks/check-main-ci-look-f_arjzv1xm/.kandev-artifacts/runs/settings-review.HQLo3M/unit.log"
    ],
    "review": {
      "phone": {
        "capture": "/home/worker/.kandev/tasks/check-main-ci-look-f_arjzv1xm/.kandev-artifacts/runs/settings-review.HQLo3M/phone/mobile-minimax-agent-native-minimax-setup-and-model-profile-work-on-phone--login.png",
        "simplicity": "The command stays above the terminal in the quick sign-in presentation.",
        "visual": "The wrapped command fits the phone preview without horizontal overflow.",
        "simplicity_verdict": "pass",
        "visual_verdict": "pass"
      }
    },
    "sha256": {
      "/home/worker/.kandev/tasks/check-main-ci-look-f_arjzv1xm/.kandev-artifacts/runs/settings-review.HQLo3M/phone.log": "9b23a14626bd7a81274f14e7a4252a378d66ebe97719d5db14a658f7caa2162d",
      "/home/worker/.kandev/tasks/check-main-ci-look-f_arjzv1xm/.kandev-artifacts/runs/settings-review.HQLo3M/unit.log": "97f73ac4546faa2faf24dad297a98429ab90d489e871d51ff70ba7da3f63dc6a",
      "/home/worker/.kandev/tasks/check-main-ci-look-f_arjzv1xm/.kandev-artifacts/runs/settings-review.HQLo3M/phone/mobile-minimax-agent-native-minimax-setup-and-model-profile-work-on-phone--login.png": "0d4a497e11b601a744527b2502d768e6e246d1b0992855f1f21b288f177eb54f"
    },
    "verdict": "pass"
  }
]
```

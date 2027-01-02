---
created: 2027-01-02
status: done
requirements:
  - REQ-WORKSPACES-REPOSITORY-SETS-002
  - REQ-AGENTS-MINIMAX-001
system_design:
  - ../../specs/workspaces/system-design/repository-sets.md
  - ../../specs/agents/system-design/minimax-code.md
legacy_specs: []
---

# Restore repository-set branch selection and MiniMax command readability

## Overview

Restore the two settings behaviors that fail on `main` at `ad87e7a6`.
The repairs are independent. Verify the shared dialog portal first, then the
login command preview, using the existing failing browser journeys.

## Evidence

- The [repository-set test](https://github.com/kdlbs/kandev/actions/runs/53330854667/job/165164612855)
  reaches the open branch picker but the dialog overlay intercepts clicks on
  Refresh on every attempt. The portal still mounts inside the scrolling form
  after the shared dialog gained a clipped outer surface.
- The [MiniMax test](https://github.com/kdlbs/kandev/actions/runs/53330854667/job/165164612897)
  gets `white-space: nowrap` for the login command on every attempt. The
  settings migration replaced the quick presentation's wrapping rule with
  unconditional truncation.

## Scope

Restore branch picker reachability and MiniMax quick sign-in command wrapping.
Preserve existing repository-set persistence and the agent login protocol.

## Technical approach

Host repository-set desktop popovers in the shared `SettingsDialog` modal
surface, outside its scrolling form. Use the existing quick presentation in
`PtyTerminalDialog` to wrap the command preview. The standard preview retains
its one-line layout.

## Tests

- `workspace-repository-set-editor.test.tsx` verifies lazy branch loading and
  shared search, origin labels, and refresh (`AC-WORKSPACES-REPOSITORY-SETS-002.9`).
- `pty-terminal-dialog.test.tsx` verifies sign-in completion through the
  pending announcement and close behavior. Browser tests verify command
  wrapping and the sign-in flow (`AC-AGENTS-MINIMAX-001.2`).

## E2E tests

| Flow | Playwright project and spec | Criteria |
| --- | --- | --- |
| Desktop branch search, refresh, and saved base | `chromium`, `workspace-repository-sets.spec.ts` | `AC-WORKSPACES-REPOSITORY-SETS-002.7`, `AC-WORKSPACES-REPOSITORY-SETS-002.8`, `AC-WORKSPACES-REPOSITORY-SETS-002.9` |
| Phone drawer, touch scrolling, and branch selection | `mobile-chrome`, `mobile-workspace-repository-sets.spec.ts` | `AC-WORKSPACES-REPOSITORY-SETS-002.7`, `AC-WORKSPACES-REPOSITORY-SETS-002.8`, `AC-WORKSPACES-REPOSITORY-SETS-002.9` |
| MiniMax region selection, command wrapping, and model launch | `chromium`, `minimax-agent.spec.ts`; `mobile-chrome`, `mobile-minimax-agent.spec.ts` | `AC-AGENTS-MINIMAX-001.2` |

## Work orders

- [x] [Restore the repository-set branch picker portal](task-01-repository-set-portal.md)
- [x] [Restore the MiniMax login command wrapping](task-02-minimax-command-wrap.md)

## UI mocks

[Source](mocks.html). The before states use the checked dialog and command
preview source and the CI findings.

- [UI-01](mocks.html?view=ui-01) shows the desktop branch picker. Search and
  Refresh stay above the bounded, independently scrolling results list. The
  picker stays inside the modal focus boundary
  (`AC-WORKSPACES-REPOSITORY-SETS-002.7`, `AC-WORKSPACES-REPOSITORY-SETS-002.8`,
  `AC-WORKSPACES-REPOSITORY-SETS-002.9`).
- [UI-02](mocks.html?view=ui-02) shows the MiniMax command before and after
  wrapping at phone width. The preview stays above the terminal
  (`AC-AGENTS-MINIMAX-001.2`).
- [UI-03](mocks.html?view=ui-03) shows the full-height phone editor and the
  branch sheet it opens. The editor keeps one scroll body and pinned safe-area
  actions. The touch sheet scrolls its results independently
  (`AC-WORKSPACES-REPOSITORY-SETS-002.7`, `AC-WORKSPACES-REPOSITORY-SETS-002.8`,
  `AC-WORKSPACES-REPOSITORY-SETS-002.9`).

## Verification results

Eight targeted unit tests, five repository-set browser tests, and both
MiniMax browser journeys passed. Browser retries were disabled. The web
production build and typecheck passed.


## Risks

- The desktop popover needs to remain inside the dialog's focus and
  pointer-interaction boundary.
- The standard terminal preview still uses its existing one-line layout.

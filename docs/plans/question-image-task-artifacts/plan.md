---
created: 2027-01-02
status: implemented
requirements:
  - REQ-TASKS-QUESTION-IMAGES-002
system_design:
  - ../../specs/tasks/system-design/question-image-previews.md
legacy_specs: []
---

# Implementation Plan: Question images from task artifacts

## Overview

Let question and choice images read `.kandev-artifacts/<file>`, as rich output
file previews already do. One work order covers the reader, its tests, the tool
description and the public documentation.

## Root cause

Agent instructions tell agents to save screenshots in
`$KANDEV_TASK_ARTIFACTS_DIR`, a folder in the task root beside the checkout, and
to refer to them as `.kandev-artifacts/<file>`. Rich output translates that
prefix (`resolveTaskArtifactPath`). `Manager.ReadQuestionImage` joins the path
onto the session workspace, so it returns `not_found`.

Evidence: in a single-repository worktree task, the two mockups existed in
`<task-root>/.kandev-artifacts/`, the question referenced
`.kandev-artifacts/a-headlines.png`, the checkout had no such folder, and the
panel showed "Image file not found." This was established from the code and the
files on disk. The regression test reproduces it before the correction.

## Scope

### In scope

- Read fallback to the task artifacts folder for question and choice images.
- Tool description and public documentation for the prefix.

### Out of scope

- Changes to rich output previews or the artifacts folder lifecycle.
- Frontend changes, new error codes and new routes.
- Keeping copies of images. Archived tasks still lose their artifacts.

## Technical approach

In `apps/backend/internal/agentctl/server/process/question_images.go`, add the
fallback described under "Task artifacts paths" in the system design. Reuse
`taskArtifactRelativePath`, `storageworkspaces.TaskArtifactsDir` and
`openQuestionImageBase`, then run the existing file checks on the new root. This
is a few lines around root selection, so no shared resolver is needed.
`resolveTaskArtifactPath` is not reused: it returns a host path, while question
images require an `os.Root` handle.

## Tests

| Criterion | Evidence |
| --- | --- |
| AC-TASKS-QUESTION-IMAGES-002.7 | `question_images_artifacts_test.go`, `TestQuestionImageTaskArtifacts` |
| Tool description | `ask_user_question_images_test.go` |

## E2E tests

| Flow | File and project |
| --- | --- |
| AC-TASKS-QUESTION-IMAGES-002.7: a question shows an image saved in the artifacts folder | `apps/web/e2e/tests/chat/question-image-artifacts.spec.ts`, `chromium` |

The change is server-side and layout is unchanged, so there are no UI mocks and
no separate phone flow.

## Work orders

- [x] [Task 01: Read question images from task artifacts](task-01-read-task-artifacts.md)

## Verification results

- `artifact-read`: passed focused agentctl and MCP Go tests, including workspace
  precedence, task-root lookup, repository scope, missing marker, traversal,
  and symlink rejection.
- `artifact-question`: passed the managed Chromium task-root question image
  scenario. The runner built the host backend and Vite E2E assets.
- Public docs, specification validation, changed-file format and lint checks
  passed.

- Review found that the changed `openImageQuestions` signature left one caller
  passing a script string, so both choice-image flows failed. E2E files are
  outside the web typecheck. The caller is fixed, and the existing image specs
  pass on desktop and phone.

## Risks

- A running agentctl keeps the old reader until it restarts with the new build.
  Saved references then resolve without being asked again.
- The E2E task needs a worktree executor, the only one with an artifacts folder.

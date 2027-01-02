---
id: "01-read-task-artifacts"
specification_version: 1
title: "Read question images from task artifacts"
status: done
wave: 1
depends_on: []
finishes_after: []
plan: "plan.md"
requirements:
  - REQ-TASKS-QUESTION-IMAGES-002
acceptance_criteria:
  - AC-TASKS-QUESTION-IMAGES-002.7
system_design:
  - ../../specs/tasks/system-design/question-image-previews.md
---

# Task 01: Read question images from task artifacts

## Summary

Resolve `.kandev-artifacts/` image references from the task artifacts folder.
Tell agents and readers that the prefix works.

## In scope

- The read fallback, its regression tests and one E2E flow.
- `questionImageSchemaDescription` and the image section of
  `docs/public/agent-communication.md`.
- Removing the "not implemented yet" notes from the requirement and design.

## Out of scope

- Rich output previews, artifacts lifecycle and frontend components.

## Acceptance

- `.kandev-artifacts/<file>` with no `repo` returns the image from the marked
  task root, both from a single checkout and from a task-root workspace.
- A workspace file at the same path wins. A link or path that leaves the folder,
  a symlinked folder, a set `repo` and a missing marker give no artifact bytes.
- The tool description and public documentation name the prefix.

## Scenarios

```json
{"version":1,"inputs":[".changelog/pr-6623.json","apps/backend/internal/agentctl/server/process/question_images.go","apps/backend/internal/agentctl/server/process/question_images_artifacts_test.go","apps/backend/internal/agentctl/server/process/question_images_repo_scope_test.go","apps/backend/internal/agentctl/server/process/workspace_files.go","apps/backend/internal/system/storage/workspaces/marker.go","apps/backend/internal/mcp/server/question_images.go","apps/backend/internal/mcp/server/ask_user_question_images_test.go","apps/web/e2e/tests/chat/question-image-artifacts.spec.ts","apps/web/e2e/tests/chat/question-image-helpers.ts","apps/web/e2e/tests/chat/choice-image-helpers.ts","apps/web/e2e/fixtures/rich-output-image.png","docs/public/agent-communication.md"],"scenarios":[{"id":"artifact-read","ac":["AC-TASKS-QUESTION-IMAGES-002.7"],"owner":"01-read-task-artifacts","setup":"marked task root with a checkout and a PNG in the artifacts folder","action":"read the image through each accepted and rejected path shape","expected":"only the allowed artifact or workspace file is returned","check":"go test TestQuestionImage","risk":"high","cadence":"early","surfaces":[]},{"id":"artifact-question","ac":["AC-TASKS-QUESTION-IMAGES-002.7"],"owner":"01-read-task-artifacts","setup":"worktree task with a pending question referencing an artifact PNG","action":"open the task","expected":"the thumbnail loads","check":"managed Playwright","surfaces":[]}]}
```

## Verification

Highest-risk journey: a crafted reference reads a file outside the artifacts
folder. Proof: the rejected cases in `artifact-read`.

- `artifact-read` (AC 002.7): write the failing test first and confirm it fails
  with `not_found`, then make it pass.
- `artifact-question` (AC 002.7): the spec asserts the worktree executor, writes
  the PNG into `<task-root>/.kandev-artifacts/` after the question is pending,
  opens the task and expects the thumbnail.

```bash
(cd apps/backend && go test ./internal/agentctl/server/process -run 'TestQuestionImage' -count=1)
(cd apps/backend && go test ./internal/mcp/server -run 'AskUserQuestion|QuestionImage' -count=1)
make build-backend build-web-e2e
(cd apps && pnpm --filter @kandev/web e2e:run tests/chat/question-image-artifacts.spec.ts tests/chat/question-image-previews.spec.ts tests/chat/question-image-items.spec.ts tests/chat/question-image-review.spec.ts --project=chromium)
(cd apps && pnpm --filter @kandev/web e2e:run tests/chat/mobile-question-image-previews.spec.ts --project=mobile-chrome)
python3 scripts/list-docs.py validate
python3 scripts/lint-spec-files.py --all
git diff --check
```

## Files likely touched

- `apps/backend/internal/agentctl/server/process/question_images.go`
- `apps/backend/internal/agentctl/server/process/question_images_artifacts_test.go` (new)
- `apps/backend/internal/mcp/server/question_images.go`
- `apps/backend/internal/mcp/server/ask_user_question_images_test.go`
- `apps/web/e2e/tests/chat/question-image-artifacts.spec.ts` (new)
- `apps/web/e2e/tests/chat/question-image-helpers.ts`
- `apps/web/e2e/tests/chat/choice-image-helpers.ts`
- `docs/public/agent-communication.md`

## Dependencies

None.

## Risks

- The marker check compares the folder name, and `questionImageWorkDir` has
  symlinks resolved. Cover a workspace reached through a symlink.

## Parallelism

`sequential`

## Inputs

- [AC-TASKS-QUESTION-IMAGES-002.7](../../specs/tasks/requirements/question-image-previews.md)
- [Task artifacts paths](../../specs/tasks/system-design/question-image-previews.md#task-artifacts-paths)
- `question_images.go`: `ReadQuestionImage`, `openQuestionImageRoot`,
  `openQuestionImageBase`.
- `question_images_repo_scope_test.go`: the valid PNG fixture helper.
- `workspace_files.go`: `taskArtifactRelativePath`.
- `workspace_task_artifacts_test.go`: how to build a marked task root.
- `internal/system/storage/workspaces/marker.go`: `TaskArtifactsDir`.
- `question-image-helpers.ts`: `openImageQuestions`.
- `choice-image-helpers.ts`: custom question script call to `openImageQuestions`.
- `rich-output-image.png`: the E2E image fixture.

## Results

```json
[{"id":"artifact-read","attempt":1,"revision":"b53bc74cc34d427ab1fb089389fbf21a5cb8be50 (dirty implementation candidate)","digest":"f627e0883fc9f3976c74d21c3abfbbb4542ac1159a105eb026b340f079539164","observed":"The focused agentctl and MCP tests passed. Task-root reads work for repository and task-root workspaces; workspace files take precedence; explicit repo, missing marker, traversal, and escaping symlinks do not return artifact bytes. The tool description names the prefix. The pre-fix not_found and missing-description failures are recorded in baseline-red.md.","evidence":["~/.cache/kdev-control/runs/question-image-task-artifacts-implement-20270102/go-process.txt","~/.cache/kdev-control/runs/question-image-task-artifacts-implement-20270102/go-mcp.txt","~/.cache/kdev-control/runs/question-image-task-artifacts-implement-20270102/baseline-red.md","~/.cache/kdev-control/runs/question-image-task-artifacts-implement-20270102/docs-validation.md"],"sha256":{"~/.cache/kdev-control/runs/question-image-task-artifacts-implement-20270102/go-process.txt":"83c2dc39ef75ed836449e77393ea3dd07f3b3ac665634b20bff563115e8e91de","~/.cache/kdev-control/runs/question-image-task-artifacts-implement-20270102/go-mcp.txt":"428805a36733543831159db4d3923ff04374837b12f3542bc6f46061fc1eb9d4","~/.cache/kdev-control/runs/question-image-task-artifacts-implement-20270102/baseline-red.md":"b0874031ffb6dd818579aa8b18dd0ddbb541b5a99fadc719e09e63da2514cec5","~/.cache/kdev-control/runs/question-image-task-artifacts-implement-20270102/docs-validation.md":"6865c60900c95d8035499d09859ac4ff87adf20d9dfad2cd611af843dcad8ee0"},"verdict":"pass"},{"id":"artifact-question","attempt":1,"revision":"b53bc74cc34d427ab1fb089389fbf21a5cb8be50 (dirty implementation candidate)","digest":"f627e0883fc9f3976c74d21c3abfbbb4542ac1159a105eb026b340f079539164","observed":"The managed runner built the host backend and Vite assets. The Chromium test wrote the image beside the repository checkout after the question became pending, then verified the rendered image had nonzero natural width. One test passed. The pre-fix task-root fixture produced an invisible image; the baseline failure is recorded in baseline-red.md.","evidence":["~/.cache/kdev-control/runs/question-image-task-artifacts-implement-20270102/e2e-summary.txt","~/.cache/kdev-control/runs/question-image-task-artifacts-implement-20270102/e2e-run.log","~/.cache/kdev-control/runs/question-image-task-artifacts-implement-20270102/baseline-red.md"],"sha256":{"~/.cache/kdev-control/runs/question-image-task-artifacts-implement-20270102/e2e-summary.txt":"b80d264bee7d2fdc226d7ae657e079e233c87a32232e77674c031197f24d5328","~/.cache/kdev-control/runs/question-image-task-artifacts-implement-20270102/e2e-run.log":"556457ba97028ee80374e1e8251466a5b552cc097aafd38ee74021bd03fa9653","~/.cache/kdev-control/runs/question-image-task-artifacts-implement-20270102/baseline-red.md":"b0874031ffb6dd818579aa8b18dd0ddbb541b5a99fadc719e09e63da2514cec5"},"verdict":"pass"},{"id":"artifact-read","attempt":2,"revision":"b53bc74cc34d427ab1fb089389fbf21a5cb8be50 (dirty implementation candidate)","digest":"7d7f76b9c0efbdca245b8d7698e57a63038a122c7464741c1411e5b8ac6b203a","observed":"Refreshed focused process and MCP tests passed. The allowed task-artifact reads, workspace precedence, explicit-repo exclusion and confinement cases remain green. Documentation and changed-file checks also passed.","evidence":["~/.cache/kdev-control/runs/question-image-task-artifacts-implement-refresh-20270102/go-process.txt","~/.cache/kdev-control/runs/question-image-task-artifacts-implement-refresh-20270102/go-mcp.txt","~/.cache/kdev-control/runs/question-image-task-artifacts-implement-refresh-20270102/docs-validation.md"],"sha256":{"~/.cache/kdev-control/runs/question-image-task-artifacts-implement-refresh-20270102/go-process.txt":"7e550634c4cba316057cdc21e808d4a00b99bea225334c8c391f391fcf37b799","~/.cache/kdev-control/runs/question-image-task-artifacts-implement-refresh-20270102/go-mcp.txt":"a62be1c1d50f28867a0d7ac408e500e8b1ddbf59c3da87d529dbb27dae9fd972","~/.cache/kdev-control/runs/question-image-task-artifacts-implement-refresh-20270102/docs-validation.md":"45bcb92f61885481a01e53bb8cb634b83096e7a07ed7e4fe1db6123200dc0674"},"verdict":"pass","resolution":"Normalized trailing whitespace in the work-order scenario record, changing the receipt digest; reran the declared checks against the unchanged behavior."},{"id":"artifact-question","attempt":2,"revision":"b53bc74cc34d427ab1fb089389fbf21a5cb8be50 (dirty implementation candidate)","digest":"7d7f76b9c0efbdca245b8d7698e57a63038a122c7464741c1411e5b8ac6b203a","observed":"The managed runner built the host backend and Vite assets. Chromium wrote the image beside the checkout after the question became pending; the rendered thumbnail had nonzero natural width. One test passed in 6.7 seconds.","evidence":["~/.cache/kdev-control/runs/question-image-task-artifacts-implement-refresh-20270102/e2e-summary.txt","~/.cache/kdev-control/runs/question-image-task-artifacts-implement-refresh-20270102/e2e-run.log"],"sha256":{"~/.cache/kdev-control/runs/question-image-task-artifacts-implement-refresh-20270102/e2e-summary.txt":"1722af65d5d54bbed627112df6f33068b9949afc86ae8025cc12f6f23ef3d7c4","~/.cache/kdev-control/runs/question-image-task-artifacts-implement-refresh-20270102/e2e-run.log":"7bf7bd67706bf7d84de5115d60d25b69b6b62dbaa277e7f9483340d92819d149"},"verdict":"pass","resolution":"Normalized trailing whitespace in the work-order scenario record, changing the receipt digest; reran the declared checks against the unchanged behavior."},{"id":"artifact-read","attempt":3,"revision":"97f6cb28cc1217aff7915f1b79cccfac805c2723 (dirty review candidate)","digest":"61eea48b6b6be082cc3111e48a3308d2233ac12fd46fed188840ed1ced6109c6","observed":"Focused and full agentctl process and MCP server packages passed, including new symlinked-workspace and workspace-folder-alias cases. Changed-file Go lint and documentation validation passed.","evidence":["~/.cache/kdev-control/runs/question-image-task-artifacts-review-20270102/go-process.txt","~/.cache/kdev-control/runs/question-image-task-artifacts-review-20270102/go-mcp.txt","~/.cache/kdev-control/runs/question-image-task-artifacts-review-20270102/go-packages.txt","~/.cache/kdev-control/runs/question-image-task-artifacts-review-20270102/lint-go.txt","~/.cache/kdev-control/runs/question-image-task-artifacts-review-20270102/docs-validation.md"],"sha256":{"~/.cache/kdev-control/runs/question-image-task-artifacts-review-20270102/go-process.txt":"93d01e1a246bb8b2da3042fa7b6a008f2bdb6d5cd13dcaf686163c1a2d363bbf","~/.cache/kdev-control/runs/question-image-task-artifacts-review-20270102/go-mcp.txt":"e4ae90676d1f2bdaa79472480a07798f026708d98fda4d86768af18ad2e85f23","~/.cache/kdev-control/runs/question-image-task-artifacts-review-20270102/go-packages.txt":"eaca67295490277b3a543233894a8fa1bb46cbc7e021b5f26b90c63cf0f40c32","~/.cache/kdev-control/runs/question-image-task-artifacts-review-20270102/lint-go.txt":"e92606b0bf483111dff0a120c315ea165821348f31365020e2468a0059095c47","~/.cache/kdev-control/runs/question-image-task-artifacts-review-20270102/docs-validation.md":"508296f9bae7ef5186b99b9c56808cb6808229ff8e62761d62710de96780d7b1"},"verdict":"pass","resolution":"Review changed the inputs (copy, tests, an e2e caller and the declared changelog input); reran the affected checks."},{"id":"artifact-question","attempt":3,"revision":"97f6cb28cc1217aff7915f1b79cccfac805c2723 (dirty review candidate)","digest":"61eea48b6b6be082cc3111e48a3308d2233ac12fd46fed188840ed1ced6109c6","observed":"The first run of the existing image specs failed the choice-image flow on desktop and phone: one openImageQuestions caller still passed a script string. After the fix, 20 Chromium and 3 phone tests passed, including the artifact question.","evidence":["~/.cache/kdev-control/runs/question-image-task-artifacts-review-20270102/e2e-summary.txt","~/.cache/kdev-control/runs/question-image-task-artifacts-review-20270102/e2e-run.log","~/.cache/kdev-control/runs/question-image-task-artifacts-review-20270102/e2e-phone.log","~/.cache/kdev-control/runs/question-image-task-artifacts-review-20270102/e2e-first-failure-desktop.log","~/.cache/kdev-control/runs/question-image-task-artifacts-review-20270102/e2e-first-failure-phone.log"],"sha256":{"~/.cache/kdev-control/runs/question-image-task-artifacts-review-20270102/e2e-summary.txt":"20c0dca1fd5c96ff99bb39507ceabb1ce6468a9434a75bf0227d0e1b0ccedfd8","~/.cache/kdev-control/runs/question-image-task-artifacts-review-20270102/e2e-run.log":"50f6dfa82361cdaa135ba067430df6f38017e4f54252fb3f3739b7f7be03cb91","~/.cache/kdev-control/runs/question-image-task-artifacts-review-20270102/e2e-phone.log":"9f15a2fca096555d1115bfa335ec978e0e0bcb78d641cdc5c6ae12d0a6d261df","~/.cache/kdev-control/runs/question-image-task-artifacts-review-20270102/e2e-first-failure-desktop.log":"679887e3e871c667f2b3a8bf903fed2c609211779132c9ff8380bf2e62113cb0","~/.cache/kdev-control/runs/question-image-task-artifacts-review-20270102/e2e-first-failure-phone.log":"816ab622e7e10a0798f03ee912dbd57e4632d1e75016e4e30a5b7f3d5518d65d"},"verdict":"pass","resolution":"Review changed the inputs (copy, tests, an e2e caller and the declared changelog input); reran the affected checks."}]
```

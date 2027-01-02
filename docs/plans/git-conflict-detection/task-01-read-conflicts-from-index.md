---
id: "01-read-conflicts-from-index"
title: "Read conflicts from the index"
status: done
wave: 1
depends_on: []
plan: "plan.md"
requirements:
  - REQ-WORKSPACES-GIT-CONFLICT-DETECTION-001
acceptance_criteria:
  - AC-WORKSPACES-GIT-CONFLICT-DETECTION-001.1
  - AC-WORKSPACES-GIT-CONFLICT-DETECTION-001.2
  - AC-WORKSPACES-GIT-CONFLICT-DETECTION-001.3
  - AC-WORKSPACES-GIT-CONFLICT-DETECTION-001.4
system_design:
  - ../../specs/workspaces/system-design/git-conflict-detection.md
---

# Task 01: Read conflicts from the index

## Summary

List the unmerged files of the index after a failed Pull, Rebase or Merge, and
use that list for `conflict_files` and the automatic rebase abort.

## In scope

- `GitOperator` Pull, Rebase and Merge, and the two exact Git flags they need in
  the flag allowlist.
- Tests through the HTTP endpoints, and the public Git operations page.

## Out of scope

- UI changes and conflict resolution.

## Acceptance

- A modify/delete conflict aborts a rebase, for Rebase and Pull in rebase mode,
  and returns the unquoted path.
- The same conflict in a merge is reported and stays in place.
- A rebase that was stopped before the request is left alone.

## Verification

Run from `apps/backend`:

```bash
go test ./internal/agentctl/server/api -run 'TestHandleGit' -count=1
go test ./internal/agentctl/server/process ./internal/common/securityutil -count=1
```

## Files Likely Touched

- `apps/backend/internal/agentctl/server/process/git.go`
- `apps/backend/internal/agentctl/server/api/git_pull_rebase_test.go`
- `apps/backend/internal/common/securityutil/git.go`
- `docs/public/git-operations.md`
- `docs/specs/workspaces/requirements/git-conflict-detection.md`
- `docs/specs/workspaces/system-design/git-conflict-detection.md`

## Dependencies

None.

## Results

Implemented as described.

- The new modify/delete tests for Rebase, Pull in rebase mode and Merge fail on
  the previous code: no files are returned, `.git/rebase-merge` still exists and
  HEAD is detached.
- All commands above pass.
- Git with translated messages was not run.

---
status: current
system: workspaces
requirements:
  - REQ-WORKSPACES-GIT-CONFLICT-DETECTION-001
created: 2027-01-02
owners:
  - kandev
---

# Git Conflict Detection Design

## Purpose and boundaries

`GitOperator` in `agentctl/server/process/git.go` runs Pull, Rebase and Merge.
This design covers how it finds the files such a command left in conflict. The
result fields, the abort command and the operation lock do not change.

## Requirement mapping

| Criteria | Design section |
| --- | --- |
| 001.1, 001.2, 001.3 | Unmerged index entries |
| 001.4 | Earlier conflicts |

## Unmerged index entries

Git's `CONFLICT` lines are written for people. Some types, such as modify/delete
and rename/delete, do not contain "Merge conflict in", and the text is
translated. After a failed command the operator instead lists the unmerged
entries of the index with `git diff --cached --name-only --diff-filter=U -z`,
which also leaves paths with special characters unquoted. Only stdout is parsed,
because Git can write warnings and traces to stderr. A nonempty list fills `conflict_files` and, for
a rebase, starts `git rebase --abort`.

## Earlier conflicts

The same list is read before the command. If it is not empty, the command cannot
start and the entries belong to an operation that Kandev did not start here, for
example a rebase from the terminal. The failure is then returned without
conflict files, so nothing is aborted.

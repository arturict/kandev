---
status: active
system: workspaces
created: 2027-01-02
owners:
  - kandev
---

# Git Conflict Detection Requirements

## Overview

Pull, Rebase and Merge report the files they left in conflict. A conflicted
rebase is also aborted, so the checkout does not stay detached in the middle of
it. Both must hold for every kind of conflict, not only for two edits of the
same lines.

## Requirements

### REQ-WORKSPACES-GIT-CONFLICT-DETECTION-001: Conflicts of every type

**Intent:** A conflicting Git operation reports its files and recovers the same
way for each conflict type, file name and Git message language.

#### Acceptance criteria

- **AC-WORKSPACES-GIT-CONFLICT-DETECTION-001.1:** When Rebase, or Pull in rebase
  mode, stops on a conflict, including one where one side deleted or renamed the
  file, it shall return the conflicted paths and abort the rebase, which leaves
  the previous branch checked out at its previous commit.
- **AC-WORKSPACES-GIT-CONFLICT-DETECTION-001.2:** When Merge, or Pull in merge
  mode, stops on such a conflict, it shall return the conflicted paths and leave
  the merge in progress.
- **AC-WORKSPACES-GIT-CONFLICT-DETECTION-001.3:** Returned paths shall be the
  repository paths without Git's display quoting.
- **AC-WORKSPACES-GIT-CONFLICT-DETECTION-001.4:** When the checkout already has
  unmerged files before the operation, a failure shall neither report these
  files nor abort the operation they belong to.

## Out of scope

- Conflict resolution and the presentation of conflicts in the UI.

## System design

See the [Git conflict detection design](../system-design/git-conflict-detection.md).

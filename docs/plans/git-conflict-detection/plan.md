---
status: done
created: 2027-01-02
requirements:
  - REQ-WORKSPACES-GIT-CONFLICT-DETECTION-001
system_design:
  - ../../specs/workspaces/system-design/git-conflict-detection.md
---

# Git conflict detection

## Overview

A rebase that stops because one side deleted or renamed a file is not recognized
as a conflict. It is not aborted, no file is reported, and the checkout stays
detached in the middle of the rebase.

## Technical approach

Read the unmerged files from the index instead of parsing Git's messages, for
Pull, Rebase and Merge. Skip this when files were unmerged before the command.

## Delivery order

1. [Task 01: Read conflicts from the index](task-01-read-conflicts-from-index.md)

## Verification strategy

- Drive the HTTP endpoints against real repositories with a modify/delete
  conflict, and with a rebase that was already stopped.
- Run the existing Git endpoint tests.

## Verification results

See the results in Task 01.

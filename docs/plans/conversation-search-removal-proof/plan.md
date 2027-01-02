---
created: 2026-12-31
status: done
requirements:
  - REQ-TASKS-CONVERSATION-SEARCH-002
system_design:
  - ../../specs/tasks/system-design/conversation-search.md
legacy_specs: []
---

# Implementation plan: Verify edited conversation text removal

## Overview

Strengthen the edited-message removal E2E proof for conversation search. [PR #6567](https://github.com/kdlbs/kandev/pull/6567) landed the initial CI
repair. The merged test still checked only the HTTP status before looking for
an absent row. This follow-up verifies the result body and the settled palette.

## Scope

### In scope

- Assert the edited-away query has no task in a successful conversation-search
  API response.
- Wait for the palette's conversation request to leave its searching state
  before asserting that the matching task option is absent.

### Out of scope

- Changes to the conversation-search API, indexer, or UI behavior.
- Other main CI failures, flaky cases, or PR checks.

## Technical approach

Update `apps/web/e2e/tests/task/conversation-search.spec.ts`. Keep its causal
wait for the browser request, wait until the palette no longer displays
“Searching conversations…”, and use `ApiClient.rawRequest` for a reliable
Node-side response body. Require a `ready` or `indexing` response with no task
matching the edited-away query, then assert the completed UI search has no task
option. This preserves the existing browser flow while avoiding the Playwright
response-body failure that motivated the current weaker HTTP-only check.

## Tests

| Acceptance criteria | Evidence |
| --- | --- |
| AC-TASKS-CONVERSATION-SEARCH-002.1, 002.4 | `apps/web/e2e/tests/task/conversation-search.spec.ts`: edited-away text is absent from the API result and from the settled palette. |

## E2E tests

- `tests/task/conversation-search.spec.ts`, project `chromium`: edit a seeded
  conversation message, search its previous text, wait for the UI search state
  to settle, and verify neither the API nor the palette returns the task.

## Work orders

- [x] [Task 01: Strengthen edited-text removal proof](task-01-edited-text-removal.md)

## Verification results

The managed Chromium run passed all six search tests on the first attempt.


## Risks

- The search state may remain `indexing` while the worker catches up. The test
  must accept that state only when the old query has no task result, and must
  still verify the palette request has finished.

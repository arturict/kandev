---
id: "01-edited-text-removal"
specification_version: 1
title: "Strengthen edited-text removal proof"
status: done
wave: 1
depends_on: []
finishes_after: []
plan: "plan.md"
requirements:
  - REQ-TASKS-CONVERSATION-SEARCH-002
acceptance_criteria:
  - AC-TASKS-CONVERSATION-SEARCH-002.1
  - AC-TASKS-CONVERSATION-SEARCH-002.4
system_design:
  - ../../specs/tasks/system-design/conversation-search.md
---

# Task 01: Strengthen edited-text removal proof

## Summary

Make the conversation-search E2E test prove that changed-away message text is
absent from both the search API result and the completed palette search. Use
the existing test API client for response-body readback and keep production
behavior unchanged.

## In scope

- Strengthen `apps/web/e2e/tests/task/conversation-search.spec.ts` after the
  message edit.
- Wait for the palette's search status to leave `searching` before checking
  its result list.
- Assert a successful `ready` or `indexing` API response contains no result
  for the edited task.

## Out of scope

- Production search implementation or result-state changes.
- Other E2E or CI failures.

## Acceptance

- The API readback rejects `limited` and `unavailable` states and proves the
  edited-away query returns no task.
- The browser test waits for the conversation search to settle before
  asserting that the task option is absent.
- The focused Chromium E2E test passes with retries disabled.

## Scenarios

```json
{"version":1,"inputs":["apps/web/e2e/tests/task/conversation-search.spec.ts","apps/web/e2e/helpers/api-client.ts","apps/web/hooks/use-command-panel-task-results.ts","apps/web/components/command-panel-conversation.tsx","apps/backend/internal/task/repository/sqlite/conversation_search_query.go"],"scenarios":[{"id":"edited-away-text-is-absent","ac":["AC-TASKS-CONVERSATION-SEARCH-002.1","AC-TASKS-CONVERSATION-SEARCH-002.4"],"owner":"01-edited-text-removal","setup":"Seed and index a completed session message containing quartzneedle, then replace it with text that does not contain the query.","action":"Search the old phrase in the desktop command palette after the edit.","expected":"A ready or indexing API response contains no match for the task; after the UI search settles, the palette also contains no matching task option.","check":"Managed Chromium E2E test with Node-side API readback through ApiClient.rawRequest.","surfaces":[]}]}
```

## Verification

```bash
pnpm --dir apps/web e2e:run --host --shards 1 --project chromium tests/task/conversation-search.spec.ts
git diff --check
```

## Files likely touched

- `apps/web/e2e/tests/task/conversation-search.spec.ts`

## Dependencies

None.

## Risks

- A second API read must not be used as a substitute for waiting for the
  browser request; both the API body and the settled palette are required.

## Parallelism

`sequential`

## Inputs

- [AC-TASKS-CONVERSATION-SEARCH-002.1 and .4](../../specs/tasks/requirements/conversation-search.md): changed-away text must not reappear, and index lag cannot expose stale content.
- [Search state contract](../../specs/tasks/system-design/conversation-search.md): the endpoint's `ready`, `indexing`, `limited`, and `unavailable` states and dirty-row exclusion.
- `apps/web/e2e/tests/task/conversation-search.spec.ts`: test to extend; the current post-edit HTTP check only proves a 2xx response.
- `apps/web/e2e/helpers/api-client.ts`: `ApiClient.rawRequest` returns a Node-side `Response` whose JSON body can be read independently of Playwright.
- `apps/web/hooks/use-command-panel-task-results.ts`: `searchTaskSources` sets `searching` before the conversation request and settles the visible state from its response.
- `apps/web/components/command-panel-conversation.tsx`: `ConversationSearchStatus` exposes the visible state with role `status`.
- `apps/backend/internal/task/repository/sqlite/conversation_search_query.go`: `SearchTaskConversations` excludes pending dirty content and reports state.

## Results

```json
[
  {
    "id": "edited-away-text-is-absent",
    "attempt": 1,
    "revision": "461f211a822ed45fa7236202aaa457ccfe096505",
    "digest": "2d1dc4837db2a5169c54dfa0e13e0a99666da635bf34c97b6bb17734d6c8d5a7",
    "observed": "The successful readback excluded the edited task, and the settled palette showed no matching task option.",
    "evidence": [
      "/home/worker/.kandev/tasks/check-main-ci-look-f_arjzv1xm/.kandev-artifacts/runs/search-fixes/e2e.log"
    ],
    "verdict": "pass",
    "sha256": {
      "/home/worker/.kandev/tasks/check-main-ci-look-f_arjzv1xm/.kandev-artifacts/runs/search-fixes/e2e.log": "7f7fbf5fffc2221b5fecfa845df8642e7af097fbd0f6f1eaae7fb2b58d444fdc"
    }
  }
]
```

---
created: 2027-01-02
status: done
requirements:
  - REQ-WORKSPACES-REMOTE-REPOSITORY-REGISTRATION-001
  - REQ-UI-SETTINGS-FORMS-002
system_design:
  - ../../specs/workspaces/system-design/remote-repository-registration.md
  - ../../specs/ui/system-design/settings-forms.md
legacy_specs: []
---

# Restore settings picker reachability and restart verification

## Scope

Restore viewport and input coverage for the Settings remote repository and
branch popovers. Verify the phone restart dialog geometry after the drawer
opens.

## Technical approach

Mount the desktop repository and branch popovers inside the modal focus
scope and outside the scrolling body. The results list keeps its independent
scroll area. The long-timings phone restart test measures the settled drawer
and still verifies its internal scrolling and reload action.

## Verification

Run the existing remote registration and phone startup Playwright specs.
Capture the final repository option and completed phone restart dialog.

## Work orders

- [x] [Task 01 — Restore picker reachability](task-01-restore-picker-reachability.md)

## Verification results

The four desktop remote registration, three phone remote registration, and four phone startup tests passed with retries disabled. The production build, typecheck and all 34 focused unit tests passed.

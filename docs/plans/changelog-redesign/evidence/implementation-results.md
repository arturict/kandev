# Compact release rows implementation evidence

## Focused tests

- `(cd apps/web && pnpm exec vitest run lib/changelog-entries.test.ts components/release-notes hooks/use-release-notes.test.tsx)` — 3 files and 7 tests passed. The parser suite checks all 135 generated release notes and commit lists through 0.113.0.
- `(cd apps/web && pnpm e2e:run --host --reuse-build --shards 1 --project chromium tests/system/changelog-redirect.spec.ts tests/layout/navigation-hierarchy.spec.ts)` — 9 tests passed; the run built the web assets from the 0.113.0 history.
- `(cd apps/web && pnpm e2e:run --host --reuse-build --shards 1 --project mobile-chrome tests/system/mobile-plugin-changelog.spec.ts)` — 1 test passed.

## Web and spec checks

- `(cd apps/web && pnpm run typecheck)` — passed.
- `(cd apps/web && pnpm run lint)` — passed.
- `(cd apps/web && pnpm run i18n:check)` — passed; all supported locales are complete.
- `python3 scripts/verification_format.py <changed web files>` — 19 hook-selected files passed.
- `git diff --check` — passed.
- `python3 scripts/list-docs.py validate && python3 scripts/lint-spec-files.py --all` — 556 decisions and 2,654 specifications validated; all spec files passed.
- `node scripts/release/pr-changelog.mjs validate 6624 461f211a822ed45fa7236202aaa457ccfe096505 HEAD` — the PR-specific release highlight passed validation.

## UI review

Managed Playwright captures show the What's New dialog on desktop and phone in Highlights mode, with the 0.113.0 release. Desktop rows keep headlines and PR/author links on one line within the 768 px dialog. On phone, long headlines wrap and metadata moves below each headline. The phone journey verified 44 px touch targets and no horizontal document overflow. Both captures are in `apps/web/.pr-assets` and were compressed for PR upload.

## QA pass on 2027-01-02

An isolated instance was compared with UI-01 and UI-02 at 1280 px (dark and
light), 820 px with touch, and 390 px with touch. Found and fixed:

- Headlines were truncated at desktop and tablet widths, with no way to read
  the rest.
- Commit-only releases kept lowercase titles, and capitalization would have
  recased names such as `iOS`.
- The view toggle, group headings, author initials, row alignment, phone row
  spacing, heading link placement, focus ring and wrapped-row chevron differed
  from the mocks or looked broken.

After the fixes the focused Vitest files (8 tests), typecheck, lint, translation
checks, specification validation, the chromium specs (9 tests) and the phone
spec (1 test) passed.

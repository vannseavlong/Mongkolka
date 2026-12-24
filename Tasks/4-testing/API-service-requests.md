# API-service-requests

- **ID:** T-0085
- **Repo:** apps/api
- **Owner:** SNLRLONG
- **Tier:** T3 · new admin-sheet table, permissions, price offers (auto picker, see `PIPELINE.md`)
- **Claimed by:** API agent, 2026-12-24
- **Worktree:** `mongkolka-api-service-requests/` · **Branch:** `feat/api-service-requests`, merges into the 2027 Q1 integration branch
- **Started / updated:** 2026-12-24 / 2026-12-24
- **Docs:** Tasks/_plans/Web-free-platform-2027.md
- **Depends on:** none
- **Touches:** apps/api/schemas/admin/service_requests.ts, src/modules/service-requests/*, config/database.ts, routes/admin-api.routes.ts, routes/couple-api.routes.ts, modules/assist/assist.session.core.ts (policy line), docs/backend-schema.md

## Goal
Intake, quote and delivery tracking for custom design and custom domain work.

## Gates
- [x] G1 scope  - [x] G2 static  - [x] G3 tests (new + edge cases)  - [x] G4 run it
- [x] G5 code review (strict)  - [x] G6 security  - [x] G7 docs sync
- [x] G8 PR message  - [ ] G9 human review  - [ ] G10 release plan  - [x] G11 changelog

## Done when
- [x] Contract in the plan implemented: routes, statuses, rules, error codes
- [x] State machine is pure and every allowed and refused transition is tested
- [x] Couples see only their own requests and never the internal fields (tested)
- [x] Accepting a changed or expired quote is refused
- [x] The API still starts and serves every other route when the table has not been synced yet; these routes then answer 503 `code: "not_ready"`
- [x] Assisted-editing tokens and collaborators can only read
- [x] Root `CHANGELOG.md` entry added
- [ ] Worktree and branch removed after merge

## Progress
2026-12-24, built and tested on a fake Google Sheets API (real routes, guards and lsdb); nothing ran against a live sheet.
- Missing table: these routes answer 503 `not_ready`, the other admin-sheet routes tried still answer 200, and the routes work once the tab exists, without a restart. Box left open: the full server was not booted.
- Read from the contract: a quote is good to the end of its last day in Cambodia; a quote already past is refused; "a day" is the last 24 hours; delivered work does not count as open; the open limit answers 409, the daily one 429.
- Not stored by the contract's table: who accepted or quoted, and earlier quotes.
- G2: typecheck passes; lint fails only on `scripts/seed-mock-couple.ts`, which is broken on `main` (API-public-safety). Same for the 3 failing tests.
- Extra file touched: `modules/assist/assist.wiring.test.ts` (route inventory list).
- After review: Google's own 403 and 429 no longer reach the couple as if they were ours; links with a hidden host (`https://name@other-site`) are refused.
- The whole flow was run in browsers on a fake Google Sheets, before and after the table exists. Not tested on the real sheet.
- Skipped G9: the owner asked to merge without a separate review. G10: release order is in the plan.

# API-service-requests

- **ID:** T-0085
- **Repo:** apps/api
- **Owner:** SNLRLONG
- **Tier:** T3 · new admin-sheet table, permissions, price offers (auto picker, see `PIPELINE.md`)
- **Claimed by:** none
- **Worktree:** `mongkolka-service-requests/` · **Branch:** `feat/service-requests`, merges into the 2027 Q1 integration branch
- **Started / updated:** not started / 2026-12-24
- **Docs:** Tasks/_plans/Web-free-platform-2027.md
- **Depends on:** none
- **Touches:** apps/api/schemas/admin/service_requests.ts, src/modules/service-requests/*, config/database.ts, routes/admin-api.routes.ts, routes/couple-api.routes.ts, modules/assist/assist.session.core.ts (policy line), docs/backend-schema.md

## Goal
Intake, quote and delivery tracking for custom design and custom domain work.

## Gates
- [ ] G1 scope  - [ ] G2 static  - [ ] G3 tests (new + edge cases)  - [ ] G4 run it
- [ ] G5 code review (strict)  - [ ] G6 security  - [ ] G7 docs sync
- [ ] G8 PR message  - [ ] G9 human review  - [ ] G10 release plan  - [ ] G11 changelog

## Done when
- [ ] Contract in the plan implemented: routes, statuses, rules, error codes
- [ ] State machine is pure and every allowed and refused transition is tested
- [ ] Couples see only their own requests and never the internal fields (tested)
- [ ] Accepting a changed or expired quote is refused
- [ ] The API still starts and serves every other route when the table has not been synced yet; these routes then answer 503 `code: "not_ready"`
- [ ] Assisted-editing tokens and collaborators can only read
- [ ] Root `CHANGELOG.md` entry added
- [ ] Worktree and branch removed after merge

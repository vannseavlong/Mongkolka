# Admin-service-requests

- **ID:** T-0086
- **Repo:** apps/admin
- **Owner:** SNLRLONG
- **Tier:** T2 · new screen, new API calls (auto picker, see `PIPELINE.md`)
- **Claimed by:** none
- **Worktree:** `mongkolka-service-requests/` · **Branch:** `feat/service-requests`, merges into the 2027 Q1 integration branch
- **Started / updated:** not started / 2026-12-24
- **Docs:** Tasks/_plans/Web-free-platform-2027.md
- **Depends on:** contract in the plan (API-service-requests runs in parallel)
- **Touches:** apps/admin/src/features/service-requests/*, app/(dashboard)/service-requests/page.tsx, components/layout/data/sidebar-data.ts

## Goal
One screen where the admin reads custom requests, sends a quote, moves the work along and records hours, cost and money collected.

## Gates
- [ ] G1 scope  - [ ] G2 static  - [ ] G3 tests (new)  - [ ] G4 run it
- [ ] G5 code review  - [ ] G7 docs sync  - [ ] G8 PR message  - [ ] G11 changelog

## Done when
- [ ] List with status filter; detail view with everything the couple wrote; reference links open safely in a new tab
- [ ] Quote form with the plan's fields and rules; a domain quote asks for the yearly cost
- [ ] Only the actions allowed for the current status are shown; decline and early close ask for a reason
- [ ] Hours, direct cost and collected amount can be recorded, and the result (collected minus direct cost) is shown
- [ ] Loading, empty, error and not-ready states; usable at 360px
- [ ] Root `CHANGELOG.md` entry added
- [ ] Worktree and branch removed after merge

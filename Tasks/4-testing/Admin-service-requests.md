# Admin-service-requests

- **ID:** T-0086
- **Repo:** apps/admin
- **Owner:** SNLRLONG
- **Tier:** T2 · new screen, new API calls (auto picker, see `PIPELINE.md`)
- **Claimed by:** Claude (session), 2026-12-24
- **Worktree:** `mongkolka-admin-service-requests/` · **Branch:** `feat/admin-service-requests`, merges into the 2027 Q1 integration branch
- **Started / updated:** 2026-12-24 / 2026-12-24
- **Docs:** Tasks/_plans/Web-free-platform-2027.md
- **Depends on:** contract in the plan (API-service-requests runs in parallel)
- **Touches:** apps/admin/src/features/service-requests/*, app/(dashboard)/service-requests/page.tsx, components/layout/data/sidebar-data.ts

## Goal
One screen where the admin reads custom requests, sends a quote, moves the work along and records hours, cost and money collected.

## Gates
- [x] G1 scope  - [x] G2 static  - [x] G3 tests (new)  - [x] G4 run it
- [x] G5 code review  - [x] G7 docs sync  - [x] G8 PR message  - [x] G11 changelog

## Done when
- [x] List with status filter; detail view with everything the couple wrote; reference links open safely in a new tab
- [x] Quote form with the plan's fields and rules; a domain quote asks for the yearly cost
- [x] Only the actions allowed for the current status are shown; decline and early close ask for a reason
- [x] Hours, direct cost and collected amount can be recorded, and the result (collected minus direct cost) is shown
- [x] Loading, empty, error and not-ready states; usable at 360px
- [x] Root `CHANGELOG.md` entry added
- [ ] Worktree and branch removed after merge

## Progress
- 2026-12-24: built against the contract. G2: lint and production build pass. G3: admin tests 36/36. G4: driven in Chromium against a throwaway mock API (list, filter, quote, every status move, reasons, 409, tracking, empty, error, no permission, not ready, 360px, 800px and 1280px).
- Not tested: the real API and sheet. Clearing a record field sends `null` to `PATCH .../tracking`, and a blank optional quote field is left out of the `PUT`; the API has to accept both.
- The list has no sidebar count of new requests (not in scope).
- Reviewed and run together with the rest of the release; no change needed.
- Skipped G9: the owner asked to merge without a separate review. G10: release order is in the plan.

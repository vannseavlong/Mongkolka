# Web-couple-service-requests

- **ID:** T-0087
- **Repo:** apps/couple
- **Owner:** SNLRLONG
- **Tier:** T2 · new screen, new API calls (auto picker, see `PIPELINE.md`)
- **Claimed by:** none
- **Worktree:** `mongkolka-couple-service-requests/` · **Branch:** `feat/couple-service-requests`, merges into the 2027 Q1 integration branch
- **Started / updated:** not started / 2026-12-24
- **Docs:** Tasks/_plans/Web-free-platform-2027.md
- **Depends on:** contract in the plan (API-service-requests runs in parallel)
- **Touches:** apps/couple/src/features/service-requests/*, app/(dashboard)/services/page.tsx, components/layout/data/sidebar-data.ts

## Goal
A couple can ask for a custom design or their own domain, read the quote, and accept or decline it.

## Gates
- [ ] G1 scope  - [ ] G2 static  - [ ] G3 tests (new)  - [ ] G4 run it
- [ ] G5 code review  - [ ] G7 docs sync  - [ ] G8 PR message  - [ ] G11 changelog

## Done when
- [ ] Page says first that the standard website is free and that a request costs nothing
- [ ] Request form for both kinds with the plan's rules; the domain form explains that the name must be bought and renewed every year
- [ ] Quote shows price, yearly cost, scope, timeline, revisions, exclusions and valid-until date; accepting asks for confirmation
- [ ] A changed or expired quote is explained in plain words and the list reloads
- [ ] Collaborators and assisted editing can read but not act
- [ ] Loading, empty, error and not-ready states; usable at 360px
- [ ] Root `CHANGELOG.md` entry added
- [ ] Worktree and branch removed after merge

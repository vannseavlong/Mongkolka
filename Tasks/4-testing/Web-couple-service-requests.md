# Web-couple-service-requests

- **ID:** T-0087
- **Repo:** apps/couple
- **Owner:** SNLRLONG
- **Tier:** T2 · new screen, new API calls (auto picker, see `PIPELINE.md`)
- **Claimed by:** none
- **Worktree:** `mongkolka-couple-service-requests/` · **Branch:** `feat/couple-service-requests`, merges into the 2027 Q1 integration branch
- **Started / updated:** 2026-12-24 / 2026-12-24
- **Docs:** Tasks/_plans/Web-free-platform-2027.md
- **Depends on:** contract in the plan (API-service-requests runs in parallel)
- **Touches:** apps/couple/src/features/service-requests/*, app/(dashboard)/services/page.tsx, components/layout/data/sidebar-data.ts

## Goal
A couple can ask for a custom design or their own domain, read the quote, and accept or decline it.

## Gates
- [x] G1 scope  - [x] G2 static  - [x] G3 tests (new)  - [x] G4 run it
- [x] G5 code review  - [x] G7 docs sync  - [x] G8 PR message  - [x] G11 changelog

## Done when
- [x] Page says first that the standard website is free and that a request costs nothing
- [x] Request form for both kinds with the plan's rules; the domain form explains that the name must be bought and renewed every year
- [x] Quote shows price, yearly cost, scope, timeline, revisions, exclusions and valid-until date; accepting asks for confirmation
- [x] A changed or expired quote is explained in plain words and the list reloads
- [x] Collaborators and assisted editing can read but not act
- [x] Loading, empty, error and not-ready states; usable at 360px
- [x] Root `CHANGELOG.md` entry added
- [ ] Worktree and branch removed after merge

## Progress
- 2026-12-24: built against the contract. Tests, lint and build pass.
- Checked in Chromium at 1280 and 360px against a mock API: both forms, quote, accept, changed, expired, decline, withdraw, 403, 429, empty, error, not ready, collaborator and help session. No sideways scroll.
- The role comes from `GET /couple/api/members`. If that fails the buttons show and the API's 403 is explained.
- Not checked: the real API. It must let a help session read `service-requests`, or that session sees "no access".
- To decide: someone added with "Invite partner" is saved as a collaborator, so the second partner can read but not accept a quote.
- Also fixed on the couple app: the builder header and the pending wishes no longer overlap or overflow at 360px.
- Skipped G9: the owner asked to merge without a separate review. G10: release order is in the plan.

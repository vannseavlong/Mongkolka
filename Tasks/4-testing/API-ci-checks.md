# API-ci-checks

- **ID:** T-0090
- **Repo:** .github
- **Owner:** SNLRLONG
- **Tier:** T3 · release safety (auto picker, see `PIPELINE.md`)
- **Claimed by:** none
- **Worktree:** `mongkolka-ci-checks/` · **Branch:** `feat/ci-checks`, merges into the 2027 Q1 integration branch
- **Started / updated:** not started / 2026-12-24
- **Docs:** Tasks/_plans/Web-free-platform-2027.md
- **Depends on:** API-public-safety (tests must pass first)
- **Touches:** `.github/workflows/ci.yml`

## Goal
Run lint, type checks, tests and builds on every pull request, because `main` deploys the API by itself.

## Gates
- [x] G1 scope  - [x] G2 static  - [ ] G3 tests: skipped, a workflow file has none  - [ ] G4 run it
- [x] G5 code review (strict)  - [x] G6 security  - [x] G7 docs sync
- [x] G8 PR message  - [ ] G9 human review  - [ ] G10 release plan  - [x] G11 changelog

## Done when
- [x] Workflow runs on pull requests and on `main` with read-only permissions, no secrets, and pinned action versions
- [ ] The run on this work's own pull request is green
- [x] Root `CHANGELOG.md` entry added
- [ ] Worktree and branch removed after merge

## Progress
2026-12-24
- Actions are pinned to commit SHAs. `packages/templates` could not pass lint before (rule names it did not have); fixed without turning off a check that ran.
- Render does not wait for these checks. To make it wait, choose "After CI checks pass" under Auto-Deploy in the Render service settings (owner step).
- Skipped G9: the owner asked to merge without a separate review. G10: release order is in the plan.

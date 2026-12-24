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
- [ ] G1 scope  - [ ] G2 static  - [ ] G3 tests (new + edge cases)  - [ ] G4 run it
- [ ] G5 code review (strict)  - [ ] G6 security  - [ ] G7 docs sync
- [ ] G8 PR message  - [ ] G9 human review  - [ ] G10 release plan  - [ ] G11 changelog

## Done when
- [ ] Workflow runs on pull requests and on `main` with read-only permissions, no secrets, and pinned action versions
- [ ] The run on this work's own pull request is green
- [ ] Root `CHANGELOG.md` entry added
- [ ] Worktree and branch removed after merge

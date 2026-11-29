# Letters use the cross-and-blossoms divider

- **Repo:** Mongkolka
- **Owner:** SNLRLONG
- **Tier:** T1 · small UI change (auto picker, see `PIPELINE.md`)
- **Claimed by:** none
- **Worktree:** `Mongkolka/mongkolka-letters-divider/` · **Branch:** `fix/letters-divider`
- **Started / updated:** 2026-11-29 / 2026-11-29
- **Docs:** none
- **Depends on:** none
- **Touches:** `packages/templates/src/sections/covenant/{Letters.tsx,letter-frame.tsx,ornaments.tsx}`

## Goal
Both letter headings carry the same divider as the other section headings.

## Gates
- [x] G1 scope  - [x] G2 static  - [x] G3 tests  - [x] G4 run it
- [x] G8 commit message  - [x] G11 changelog

## Done when
- [x] Root `CHANGELOG.md` entry added
- [x] Worktree and branch removed after merge

## Progress 2026-11-29 (built, not committed)
- Letters use the covenant cross divider; the unused lotus is removed.
- Templates 407/407, couple 91/91, web 14/14, typecheck clean, builds pass. Headless Chrome at 390px, Paper style. Arch and Script styles unchanged.

## Merged (2026-11-29)
Owner asked to commit, merge, push and deploy. On merged `main`: templates 407/407, couple 91/91, web 14/14, builds pass. Live page checked after deploy.

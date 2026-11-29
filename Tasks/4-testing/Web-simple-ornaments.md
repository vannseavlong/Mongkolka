# Back to the simple Covenant ornaments

- **Repo:** Mongkolka
- **Owner:** SNLRLONG
- **Tier:** T2 · shared package artwork (auto picker, see `PIPELINE.md`)
- **Claimed by:** none
- **Worktree:** `Mongkolka/mongkolka-simple-ornaments/` · **Branch:** `fix/simple-ornaments`
- **Started / updated:** 2026-11-28 / 2026-11-28
- **Docs:** none
- **Depends on:** none (undoes the artwork of Web-kbach-crest, Web-kbach-kit and the ornament part of Web-letters-note)
- **Touches:** `packages/templates/src/{ornament/kbach/**,sections/covenant/**,site-decor.test.ts}`, `apps/couple/src/features/website/components/theme-editor.tsx`

## Goal
Owner asked to return to the old simple style. Keep the footer's matching monogram and the letters' closing note. Then: old monogram badge, new kbach corner at the screen edges.

## Done when
- [x] Owner approves the captures
- [x] Root `CHANGELOG.md` entry added
- [x] Worktree and branch removed after merge

## Progress 2026-11-29 (built, not committed)
- Badge, card corners, heading divider and letter ornament are the old simple ones again.
- The new rosette corner, in the theme accent, replaces the fixed gold screen-edge corners; switch renamed "Corner ornaments".
- Templates 407/407, couple 91/91, web 14/14, typecheck clean, web and couple builds pass.
- Owner saw page captures before approving.
- `main` already holds the pushed but undeployed kit (`da2ce5e`); the live site is the release before it. Not checked: real phone.

## Merged (2026-11-29)
Owner asked to commit, merge, push and deploy. On merged `main`: templates 407/407, couple 91/91, web 14/14, builds pass. In `4-testing`: real phone not checked, code review not run.

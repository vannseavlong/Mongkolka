# Web + couple: apply the admin's active theme at runtime

- **Repo:** apps/web, apps/couple, packages/ui
- **Owner:** SNLRLONG
- **Tier:** T2 · spans 2 apps, shared package, new browser API call (auto picker, see `PIPELINE.md`)
- **Claimed by:** none
- **Worktree:** `Mongkolka/mongkolka-live-theme/` · **Branch:** `feat/live-theme`
- **Started / updated:** 2026-11-29 / 2026-11-29
- **Docs:** none
- **Depends on:** none (uses the existing `GET /public/api/active-theme?app=web|couple`)
- **Touches:** `apps/web/src/app/layout.tsx`, `apps/couple/src/app/layout.tsx`, `apps/couple/tsconfig.json`, `packages/ui` (`src/theme/*`, `package.json` exports and test script, `tsconfig.json`)

## Goal
Both apps are static exports, so the admin theme is baked in at build time. Fetch it in the browser so activating a theme shows on the next page load, without a redeploy.

## Gates
- [x] G1 scope  - [x] G2 static  - [x] G3 tests (new, 13 pass)  - [x] G4 run it (local static builds against the live API, stale theme imitated)
- [x] G5 code review  - [x] G7 docs sync (nothing documents this behaviour; no contract change)
- [x] G8 commit message  - [x] G11 changelog
- Skipped G6: no auth, personal data or end-user input; admin-authored colour values are set with `style.setProperty`, not as HTML.

## Done when
- [x] Web and couple show the active theme even when the build baked a different one
- [x] Build-time theme stays as first paint; API error or cold start keeps the last known colours
- [x] Last theme is cached per app in the browser
- [x] Root `CHANGELOG.md` entry added
- [x] Worktree and branch removed after merge

## Review notes
- Fixed: flash for returning visitors (pre-paint script), old and new colours mixing, cache kept or wiped wrongly, unfinished colour values.
- Open nit: `packages/ui` tests need Node 22.18+ (repo allows >=20); same approach as `apps/web` tests.
- Not checked: signed-in couple pages, 360px (no layout change), pre-paint script seen only through unit test and end state, deployed sites.

## Found, not in scope
- `ThemesService.activate` writes themes one by one, so for a moment two themes or none can be active.

# Web-fonts-in-repo

- **ID:** T-0100
- **Repo:** packages/templates, apps/web, apps/couple
- **Owner:** SNLRLONG
- **Tier:** T1 · build setup, no visible change (auto picker, see `PIPELINE.md`)
- **Claimed by:** Claude (session), 2026-12-25
- **Worktree:** main checkout · **Branch:** `claude/project-thread-m80nau`
- **Started / updated:** 2026-12-25 / 2026-12-25
- **Docs:** packages/templates/fonts/update.mjs (how to add or refresh a font)
- **Depends on:** none
- **Touches:** packages/templates/fonts, `next.config.ts` of web and couple

## Goal
Builds and deploys must not stop when Google Fonts answers with files Next cannot read (it failed CI on 2026-12-25).

## Gates
- [x] G1 scope  - [x] G2 static  - [x] G3 tests (existing)  - [x] G4 run it (builds compared)

## Done when
- [x] Web and couple build without reaching Google; the CSS and font files are byte for byte the same as before
- [x] `pnpm dev` still starts
- [x] Font licences are stored with the files
- [x] Root `CHANGELOG.md` entry added
- [ ] One real deploy of web and couple done by the owner

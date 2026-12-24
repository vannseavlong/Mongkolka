# API-platform-drive-storage

- **ID:** T-0084
- **Repo:** apps/api
- **Owner:** SNLRLONG
- **Tier:** T3 · storage driver, uploads, env (auto picker, see `PIPELINE.md`)
- **Claimed by:** none
- **Worktree:** `mongkolka-platform-drive-storage/` · **Branch:** `feat/platform-drive-storage`, merges into the 2027 Q1 integration branch
- **Started / updated:** not started / 2026-12-24
- **Docs:** Tasks/_plans/Web-free-platform-2027.md
- **Depends on:** none
- **Touches:** apps/api/src/services/storage/*, services/drive/*, modules/media/*, utils/media-url*, config/env.ts, .env.example, index.ts (only the /uploads block)

## Goal
Give uploads a permanent, free home: a `PHOTO_STORAGE=drive` driver that writes to the platform's own Google Drive with the grant the API already has. Off by default.

## Gates
- [ ] G1 scope  - [ ] G2 static  - [ ] G3 tests (new + edge cases)  - [ ] G4 run it
- [ ] G5 code review (strict)  - [ ] G6 security  - [ ] G7 docs sync
- [ ] G8 PR message  - [ ] G9 human review  - [ ] G10 release plan  - [ ] G11 changelog

## Done when
- [ ] `PHOTO_STORAGE=drive` stores under `Mongkolka uploads/<couple id>/<area>` in the platform Drive, private, and serves through `/media/platform/<file id>`
- [ ] The media route serves only allowed image types, so the platform's spreadsheets can never be read through it; a couple id can never collide with `platform`
- [ ] If Drive refuses an upload, the file goes to local disk with a clear error log, so a guest's upload is not refused
- [ ] Delete works for Drive files and for older local files; `/uploads` keeps serving older files with this driver
- [ ] A couple's own connected Drive still comes first and never falls into the platform Drive because of a token problem unless the default driver is `drive`
- [ ] `local` and `s3` behave exactly as before; an unknown value stops startup with a clear message
- [ ] No new Google permission is asked for (existing `drive.file`)
- [ ] Root `CHANGELOG.md` entry added
- [ ] Worktree and branch removed after merge

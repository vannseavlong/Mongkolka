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
- [x] G1 scope  - [x] G2 static  - [x] G3 tests (new + edge cases)  - [ ] G4 run it
- [x] G5 code review (strict)  - [x] G6 security  - [x] G7 docs sync
- [x] G8 PR message  - [ ] G9 human review  - [ ] G10 release plan  - [x] G11 changelog

## Done when
- [ ] `PHOTO_STORAGE=drive` stores under `Mongkolka uploads/<couple id>/<area>` in the platform Drive, private, and serves through `/media/platform/<file id>`
- [x] The media route serves only allowed image types, so the platform's spreadsheets can never be read through it; a couple id can never collide with `platform`
- [x] If Drive refuses an upload, the file goes to local disk with a clear error log, so a guest's upload is not refused
- [x] Delete works for Drive files and for older local files; `/uploads` keeps serving older files with this driver
- [x] A couple's own connected Drive still comes first and never falls into the platform Drive because of a token problem unless the default driver is `drive`
- [x] `local` and `s3` behave exactly as before; an unknown value stops startup with a clear message
- [x] No new Google permission is asked for (existing `drive.file`)
- [x] Root `CHANGELOG.md` entry added
- [ ] Worktree and branch removed after merge

## Progress
- 2026-12-24: built and tested with fakes. **Never run against real Google Drive**: no credentials were available. The first check stays open until an upload, a view and a delete work live (steps in `docs/operations/photo-storage.md`).
- Started locally with each setting: `/uploads` serves with `local` and `drive`, not with `s3`; an unknown value stops startup; `/media/platform/<id>` is reachable without `DRIVE_TOKEN_KEY`.
- G2: typecheck passes; lint only reports the known error in `scripts/seed-mock-couple.ts`. G3: the only 3 failures are the known ones on `main` (`API-public-safety`).
- `/media/platform` works with every setting, so photos still open after switching back. Before a delete, the API checks that the file is an image stored for that couple, because the same grant can also delete spreadsheets.
- Release: `render.yaml` still says `local`; a Blueprint sync would undo a change made only in the dashboard.
- After review: `/media/platform` also requires an upload name (`<couple id>.<file>`), and a visitor who leaves early closes the download from Google.
- Not tested against the real Google Drive. Off until the owner turns it on.
- Skipped G9: the owner asked to merge without a separate review. G10: release order is in the plan.

## Closed (2026-12-24)
Removed before it was ever switched on: the owner wants uploads only in each couple's own Drive. Replaced by `API-uploads-couple-drive-only`.

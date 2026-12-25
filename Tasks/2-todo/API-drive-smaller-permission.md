# API-drive-smaller-permission

- **ID:** T-0099
- **Repo:** apps/api, apps/couple (wording only)
- **Owner:** SNLRLONG
- **Tier:** T3 · OAuth scope, personal data, changes real couples' rows (auto picker, see `PIPELINE.md`)
- **Claimed by:** none
- **Worktree:** `Mongkolka/api-drive-smaller-permission/` · **Branch:** `feat/api-drive-smaller-permission`
- **Due:** 2027-01-15 (Fri). Do not start earlier: owner decision, 2026-12-25
- **Started / updated:** not started / 2026-12-25
- **Docs:** docs/operations/photo-storage.md, [Google Drive scopes](https://developers.google.com/workspace/drive/api/guides/api-specific-auth)
- **Depends on:** API-uploads-couple-drive-only (merged)
- **Touches:** modules/couple-drive (`DRIVE_SCOPES`), services/drive, a one-off copy script, couple `drive-connect-card.tsx`

## Goal
Ask couples only for `drive.file` (the photos Mongkolka saves) and stop asking for `drive.readonly`, without any existing photo going missing.

## Steps, in this order
1. **List (read only).** For each connected couple, count the photos in their Drive that the current Google app did not create. Report counts only.
2. **Back up** the affected rows (see `docs/operations/backup-and-restore.md`).
3. **Preview, then owner's go-ahead.** The copy changes real couples' rows, so nothing is written before a yes to the preview.
4. **Copy** each older photo into the same couple's Drive as a file the app creates. Keep the originals. Safe to run again: a photo already copied is skipped.
5. **Check** that every copy opens through `/media` and matches the original's size and checksum, then replace the old address everywhere it is used (image library, website sections, guest photos, profile).
6. **Only then remove** `drive.readonly` from `DRIVE_SCOPES`, and correct the sentences about it on the Storage page and in the Privacy Policy (`apps/web/src/app/privacy/page.tsx`).

## Gates
- [ ] G1 scope  - [ ] G2 static  - [ ] G3 tests  - [ ] G4 run it
- [ ] G5 code review  - [ ] G6 security  - [ ] G7 docs sync
- [ ] G8 PR message  - [ ] G9 human review  - [ ] G10 release plan  - [ ] G11 changelog

## Done when
- [ ] Every photo on every published site opens, counted before and after
- [ ] A test couple connected with only `drive.file` can upload, view and delete, and still sees its photos after reconnecting
- [ ] Couples who already connected keep working; whether they must reconnect is written here
- [ ] Google's consent screen no longer lists the view-all permission (owner removes it in Google Cloud)
- [ ] Root `CHANGELOG.md` entry added
- [ ] Worktree and branch removed after merge

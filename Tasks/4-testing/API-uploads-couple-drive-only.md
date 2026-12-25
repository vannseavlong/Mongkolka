# API-uploads-couple-drive-only

- **ID:** T-0098
- **Repo:** apps/api, apps/couple
- **Owner:** SNLRLONG
- **Tier:** T3 · uploads, storage, personal data (auto picker, see `PIPELINE.md`)
- **Claimed by:** Claude (session), 2026-12-24
- **Worktree:** main checkout · **Branch:** `claude/project-thread-m80nau`
- **Started / updated:** 2026-12-24 / 2026-12-24
- **Docs:** docs/operations/photo-storage.md
- **Depends on:** none
- **Touches:** services/storage, services/drive, modules/media, website-assets, guest-photos; couple features storage, website asset library, photos

## Goal
Save every uploaded photo in the couple's own Google Drive (owner, 2026-12-24). Never in the platform's Drive, and never on the server's disk.

## Gates
- [x] G1 scope  - [x] G2 static  - [x] G3 tests (new + edge cases)  - [x] G4 run it (couple screens, mock API)
- [ ] G5 code review: author's own review only  - [x] G6 security (basics: own-folder check on deletes kept, no Google request data in logs)  - [x] G7 docs sync
- [x] G8 PR message  - [ ] G9 skipped: owner asked to merge  - [x] G10 release: API first, then couple  - [x] G11 changelog

## Done when
- [x] No connection or a revoked one: a couple's upload answers 424 with a plain message, a guest's answers "uploads off"; nothing is written anywhere
- [x] Any other Drive error is reported, not hidden by a copy on the server
- [x] The platform Drive driver and its public route are gone
- [x] The portal asks to connect Drive before uploading, on Storage, the image library and the Guestbook page
- [x] When Google refuses the existing `Mongkolka` folder, the photo is saved in a `Mongkolka photos` folder in the same Drive
- [ ] Upload, view, restart and delete checked with a real couple Drive on the live server
- [x] Root `CHANGELOG.md` entry added

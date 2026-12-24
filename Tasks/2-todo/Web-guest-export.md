# Web-guest-export

- **ID:** T-0089
- **Repo:** apps/couple
- **Owner:** SNLRLONG
- **Tier:** T3 · export of personal data (auto picker, see `PIPELINE.md`)
- **Claimed by:** none
- **Worktree:** `mongkolka-guest-export/` · **Branch:** `feat/guest-export`, merges into the 2027 Q1 integration branch
- **Started / updated:** 2026-12-24 / 2026-12-24
- **Docs:** Tasks/_plans/Web-free-platform-2027.md
- **Depends on:** none
- **Touches:** apps/couple/src/features/guests/lib/guests-csv*, features/guests/components/guests-primary-buttons.tsx, features/guests/index.tsx

## Goal
Let a couple download their own guest list, with RSVPs, as a spreadsheet file.

## Gates
- [x] G1 scope  - [x] G2 static  - [x] G3 tests (new + edge cases)  - [x] G4 run it
- [ ] G5 code review (strict)  - [ ] G6 security  - [ ] G7 docs sync
- [ ] G8 PR message  - [ ] G9 human review  - [ ] G10 release plan  - [ ] G11 changelog

## Done when
- [x] Download button on Guests makes a CSV in the browser from data already loaded; nothing is sent anywhere
- [ ] Khmer names open correctly in Excel (UTF-8 with BOM); quotes, commas and line breaks are escaped
- [x] Cells that start with `=`, `+`, `-`, `@` cannot run as formulas
- [x] Internal ids and invite codes are left out; disabled when there are no guests
- [ ] Root `CHANGELOG.md` entry added
- [ ] Worktree and branch removed after merge

## Progress
- 2026-12-24: built on `feat/couple-service-requests`, in its own commit. Pure CSV function with tests; the button only calls it.
- Checked in Chromium at 1280 and 360px against a mock API: the file has the BOM and a Khmer name, special characters are escaped, no ids or invite codes, no request sent, button disabled with no guests.
- Risky cells get a leading apostrophe. Phone numbers starting with `+` or `0` get it too, so they stay readable and keep their first 0. The apostrophe is visible in the cell.
- The file includes what the Guests page and its edit form hold: RSVP, contact, invitation, gift and notes. The button is hidden in a help session.
- Not checked: opening the file in Excel itself.

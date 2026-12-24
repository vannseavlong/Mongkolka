# Web-guest-export

- **ID:** T-0089
- **Repo:** apps/couple
- **Owner:** SNLRLONG
- **Tier:** T3 · export of personal data (auto picker, see `PIPELINE.md`)
- **Claimed by:** none
- **Worktree:** `mongkolka-guest-export/` · **Branch:** `feat/guest-export`, merges into the 2027 Q1 integration branch
- **Started / updated:** not started / 2026-12-24
- **Docs:** Tasks/_plans/Web-free-platform-2027.md
- **Depends on:** none
- **Touches:** apps/couple/src/features/guests/lib/guests-csv*, features/guests/components/guests-primary-buttons.tsx, features/guests/index.tsx

## Goal
Let a couple download their own guest list, with RSVPs, as a spreadsheet file.

## Gates
- [ ] G1 scope  - [ ] G2 static  - [ ] G3 tests (new + edge cases)  - [ ] G4 run it
- [ ] G5 code review (strict)  - [ ] G6 security  - [ ] G7 docs sync
- [ ] G8 PR message  - [ ] G9 human review  - [ ] G10 release plan  - [ ] G11 changelog

## Done when
- [ ] Download button on Guests makes a CSV in the browser from data already loaded; nothing is sent anywhere
- [ ] Khmer names open correctly in Excel (UTF-8 with BOM); quotes, commas and line breaks are escaped
- [ ] Cells that start with `=`, `+`, `-`, `@` cannot run as formulas
- [ ] Internal ids and invite codes are left out; disabled when there are no guests
- [ ] Root `CHANGELOG.md` entry added
- [ ] Worktree and branch removed after merge

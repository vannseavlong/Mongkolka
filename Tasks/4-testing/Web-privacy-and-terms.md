# Web-privacy-and-terms

- **ID:** T-0101
- **Repo:** apps/web, apps/couple, apps/vendor, apps/api (reserved words only)
- **Owner:** SNLRLONG
- **Tier:** T2 · public legal pages about personal data (auto picker, see `PIPELINE.md`)
- **Claimed by:** Claude (session), 2026-12-26
- **Worktree:** main checkout · **Branch:** `claude/project-thread-m80nau`
- **Started / updated:** 2026-12-26 / 2026-12-26
- **Docs:** [Google home page rules](https://support.google.com/cloud/answer/13807376), [privacy policy rules](https://support.google.com/cloud/answer/13806988)
- **Depends on:** none
- **Touches:** apps/web `privacy`, `terms`, footer, FAQ; sign-in pages; Storage card; `utils/slug.ts`

## Goal
Give Google's Branding page real home, privacy and terms addresses, and tell users truthfully how their Google data is used.

## Gates
- [x] G1 scope  - [x] G2 static  - [x] G3 tests  - [x] G4 run it (built site, 360px)
- [x] G7 docs sync  - [x] G8 PR message  - [x] G11 changelog
- [ ] G9 human review: the owner reads both pages before deploying; no lawyer has checked them

## Done when
- [x] `/privacy` and `/terms` exist, are linked from every public page, sign-in and the Storage page, and need no login
- [x] No couple can take `privacy` or `terms` as a website address
- [ ] Live on mongkolka.web.app and entered on Google's Branding page
- [ ] When `API-drive-smaller-permission` ships, the "View the files in your Drive" part is removed from the policy
- [x] Root `CHANGELOG.md` entry added

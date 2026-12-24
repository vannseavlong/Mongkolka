# Web-honest-landing

- **ID:** T-0088
- **Repo:** apps/web
- **Owner:** SNLRLONG
- **Tier:** T2 · new page, public copy (auto picker, see `PIPELINE.md`)
- **Claimed by:** none
- **Worktree:** `mongkolka-honest-landing/` · **Branch:** `feat/honest-landing`, merges into the 2027 Q1 integration branch
- **Started / updated:** not started / 2026-12-24
- **Docs:** Tasks/_plans/Web-free-platform-2027.md
- **Depends on:** none
- **Touches:** apps/web/src/components/landing/*, app/pricing/page.tsx, app/contact/page.tsx, app/about/page.tsx, components/nav-links.ts, components/site-footer.tsx, app/page.tsx, scripts/dev-rewrite*

## Goal
Remove claims we cannot back up and explain what is free and what is quoted.

## Gates
- [ ] G1 scope  - [ ] G2 static  - [ ] G3 tests (new)  - [ ] G4 run it
- [ ] G5 code review  - [ ] G7 docs sync  - [ ] G8 PR message  - [ ] G11 changelog

## Done when
- [ ] No invented reviews, star ratings, popularity claims, placeholder phone number, unconfirmed email, or live chat
- [ ] No promise of features that do not exist (booking through the marketplace, instant account creation without approval)
- [ ] New `/pricing` page: free features, custom design, custom domain (yearly cost, who owns it), how a quote works; linked from the menu, footer and FAQ
- [ ] Page works on phones at 360px and in the static export
- [ ] Root `CHANGELOG.md` entry added
- [ ] Worktree and branch removed after merge

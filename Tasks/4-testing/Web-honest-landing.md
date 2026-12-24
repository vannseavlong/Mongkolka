# Web-honest-landing

- **ID:** T-0088
- **Repo:** apps/web
- **Owner:** SNLRLONG
- **Tier:** T2 · new page, public copy (auto picker, see `PIPELINE.md`)
- **Claimed by:** none
- **Worktree:** `mongkolka-honest-landing/` · **Branch:** `feat/honest-landing`, merges into the 2027 Q1 integration branch
- **Started / updated:** 2026-12-24 / 2026-12-24
- **Docs:** Tasks/_plans/Web-free-platform-2027.md
- **Depends on:** none
- **Touches:** apps/web/src/components/landing/*, app/pricing/page.tsx, app/contact/page.tsx, app/about/page.tsx, components/nav-links.ts, components/site-footer.tsx, app/page.tsx, scripts/dev-rewrite*

## Goal
Remove claims we cannot back up and explain what is free and what is quoted.

## Gates
- [x] G1 scope (extra files listed under Progress)  - [x] G2 static  - [x] G3 tests (new)  - [x] G4 run it
- [x] G5 code review  - [x] G7 docs sync  - [x] G8 PR message  - [x] G11 changelog

## Done when
- [x] No invented reviews, star ratings, popularity claims, placeholder phone number, unconfirmed email, or live chat
- [x] No promise of features that do not exist (booking through the marketplace, instant account creation without approval)
- [x] New `/pricing` page: free features, custom design, custom domain (yearly cost, who owns it), how a quote works; linked from the menu, footer and FAQ
- [x] Page works on phones at 360px and in the static export
- [x] Root `CHANGELOG.md` entry added
- [ ] Worktree and branch removed after merge

## Progress
Claims removed or corrected:
- Landing: three invented couple reviews (section, content and avatar photos deleted); 5 stars with "Loved by couples across Cambodia"; "Join couples across Cambodia"; "100%", "12+ templates" and "6 tools"; "trusted" vendors; "fully customisable" and "looks exactly the way you imagine"; "venues" and "florals", which are not marketplace categories; a made-up "Sokha + 2 guests" reply; "Everything is shared from day one" (accounts need approval first); "coming soon" shown when data did not load; a tagline in quotation marks that read like a review.
- Contact: placeholder phone number; unconfirmed email, address and business hours; live chat; accounts "created automatically"; Khmer support for the whole platform (the portal is English).
- About: "book with confidence" and vendors that "meet our standards"; "across Cambodia"; the number cards. Their seed (`apps/api/seeds/stats.ts`) says 10,000+ couples, 5,000+ vendors, 50+ countries and 98% satisfaction. The admin Stats page now changes nothing public.

Also changed outside `Touches`: `pricing` and `services` are reserved links (`apps/api/src/utils/slug.ts`), marketplace intro text, contact form success text, unused `fetchJson`, `overview.md`. The full menu now starts at 1024px, because five links did not fit at 768px.

Verified: web tests 19/19, lint, static build with `out/pricing.html`; `/`, `/pricing`, `/contact`, `/about` in Chromium at 360, 768, 1024 and 1280px without sideways scroll; phone menu, both FAQs, contact form error message.
Not verified: with a live API; the couple portal `/services` page (built in `Web-couple-service-requests`); Firebase Hosting; whether a couple already uses the link `pricing`.
- Also fixed on public sites: the "Christian faith, no alcohol" note and the closing cross appear only on the Covenant template, and a new site starts with only the sections its template has a design for.
- Skipped G9: the owner asked to merge without a separate review. G10: release order is in the plan.

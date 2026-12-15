# Wedding site: guest wishes cut off on phones, mobile text sweep

- **Repo:** Mongkolka
- **Owner:** SNLRLONG
- **Tier:** T2 · edits shared template components (`SiteFonts`, `LanguageToggle`, `invitation_khmer`, `agenda_khmer`, `registry_khqr`) used by every wedding site (auto picker, see `PIPELINE.md`)
- **Claimed by:** Claude (project thread "Fix guest book cards on mobile")
- **Worktree:** none (sandbox) · **Branch:** `fix/wedding-site-mobile-text`
- **Started / updated:** 2026-12-15 / 2026-12-15
- **Docs:** none
- **Depends on:** none
- **Touches:** `packages/templates/src/sections/covenant/{pages.tsx,wish-card.tsx,covenant-styles.ts}`, `packages/templates/src/sections/khmer/{Invitation.tsx,Agenda.tsx,sections.render.test.ts}`, `packages/templates/src/sections/registry/KhqrGift.tsx`, `packages/templates/src/site-fonts.tsx`, `packages/templates/src/i18n.tsx`

## Goal
The `/<slug>/wishes` page of Covenant sites showed two 17rem columns on a phone, so the second column ran off screen. Fix it, then check the whole site from 320px to 768px for text that breaks out, gets cut, or splits oddly.

## Cause
The wish `<ul>` is a flex item in a `flex-col` parent with `mx-auto`, so it shrank to its content instead of the screen width, and `auto-fill` laid out two fixed columns (614px wide on a 390px screen).

## Gates
- [x] G1 scope: diff only touches the files above
- [x] G2 static: `tsc --noEmit` (templates) clean; eslint on changed files: only the existing `@next/next/no-img-element` rule-not-found error in KhqrGift.tsx (present on main). Prettier: changed files were not Prettier-clean on main either, so they were not reformatted to keep the diff small
- [x] G3 tests: templates `pnpm test` 410/410 pass; updated invitation test for the split parent lines, new agenda test for Khmer letter-spacing
- [x] G4 run it: web dev server with a mocked public API (made-up couple and wishes), Playwright at 320, 360, 375, 390, 414, 480, 600, 640, 768px, Khmer and English, long names; no horizontal overflow and no clipped text found
- [x] G5 code review: separate review agent; fixed its findings (use `text-wrap-style` so `whitespace-nowrap` still holds, no regex lookbehind, index keys)
- Skipped G6: no auth, data, input or endpoint change
- Skipped G7: no contract or docs change
- [x] G8 PR message
- [ ] G9 human review
- [x] G11 changelog entry

## Not checked
- Real devices and Safari; only Chromium in the sandbox
- `apps/web` production build: `next build` fails in the sandbox because `next/font` cannot download Google Fonts (network); not related to this change
- Real guest photos (image hosts are blocked in the sandbox; layout used empty photo boxes)

## Follow-up: wish card name font (branch `fix/wish-card-name-font`, T1)
The script font (English) and Moul (Khmer) were hard to read at card size. Names now use the site's reading font, semibold. The couple portal's "English script" font choice is site-wide (hero names too), so it was not the right control for this. Templates tests 410/410, tsc and eslint clean, checked at 360px with Khmer and long English names.

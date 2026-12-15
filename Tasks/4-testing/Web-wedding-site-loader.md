# Web-wedding-site-loader

- **Repo:** apps/web
- **Owner:** SNLRLONG
- **Tier:** T2 · edits the shared API client hook (`use-api.ts`, also used by marketplace and template pages) (auto picker, see `PIPELINE.md`)
- **Claimed by:** Claude (project thread "Add loading state while server wakes")
- **Worktree:** none (sandbox) · **Branch:** `feat/wedding-site-loader`
- **Started / updated:** 2026-12-15 / 2026-12-15
- **Docs:** design sample approved in the project thread (logo, one word, timed bar, Try again)
- **Depends on:** none. The lasting fix for the wait is the uptime pinger in `Tasks/2-todo/API-render-hardening.md`
- **Touches:** apps/web/src/lib/wake-wait.ts (+ test), apps/web/src/lib/use-elapsed.ts, apps/web/src/lib/use-api.ts, apps/web/src/components/wedding-loading.tsx, apps/web/src/components/wedding-rings.tsx, apps/web/src/app/[slug]/{slug-client,wall-client}.tsx (incl. custom-domain lookup), apps/web/src/app/[slug]/gallery/gallery-client.tsx

## Goal
Guests opening a wedding site while the Render API wakes (30 to 60 s) see a branded loader instead of a bare "Loading…", and a cold start no longer ends in "Couldn't load this site".

## Gates
- [x] G1 scope: only the files above
- [x] G2 static: `eslint` and `tsc --noEmit` on apps/web pass. Prettier not run: the repo has no Prettier config and the edited files were not Prettier-formatted on `main`, so running it would reformat whole files
- [x] G3 tests: `pnpm --filter web test` 19/19 pass, 5 new in `wake-wait.test.ts`
- [x] G4 run it: static build served locally against a mock API that answers 503; checked at 360 px and 1280 px, `?lang=kh`, `?lang=en`, no lang, give-up after 90 s, and 503s then 404 (stops retrying, shows "Page not found")
- [x] G5 code review (fresh agent). Fixed: custom-domain lookup now goes through `useApi` (a cold start showed "Page not found" on custom domains); always-mounted `role="status"` and `aria-valuetext`; a 200 with a broken body is not retried. Accepted: other `useApi` callers (marketplace, templates, vendor pages) now keep showing their plain "Loading…" for up to 90 s on a cold start instead of failing fast; the loader's 90 s clock and the fetch's clock start a moment apart (a later success still shows the site)
- Skipped G6: no auth, personal data, upload or new endpoint; no user text rendered
- Skipped G7: no API contract or architecture change
- [x] G8 PR message
- [ ] G9 human review
- Skipped G10: T2
- [x] G11 changelog

## Done when
- [x] Public site, gallery and wishes/photos pages use the new loader
- [x] Retries 502/503/504 and network errors with backoff for up to 90 s, then Try again
- [x] Language follows `?lang=`, otherwise Khmer and English together
- [ ] Khmer wording ("កំពុងបើក…", "សាកម្តងទៀត") checked by a Khmer speaker
- [x] Root `CHANGELOG.md` entry added

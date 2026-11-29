# Admin: set a couple's custom domain

- **Repo:** apps/api, apps/admin
- **Owner:** SNLRLONG
- **Tier:** T3 · edits a sheet-db model, decides which couple a public hostname serves, new endpoint (auto picker, see `PIPELINE.md`)
- **Claimed by:** none (merged 2026-11-29)
- **Worktree:** `Mongkolka/mongkolka-custom-domain/` · **Branch:** `feat/custom-domain-admin`
- **Started / updated:** 2026-11-28 / 2026-11-28
- **Docs:** `Tasks/_plans/Admin-custom-domain.md` (contract, states, decisions)
- **Depends on:** none
- **Touches:** `apps/api/src/modules/couples/**`, `apps/api/src/utils/domain.ts` + test (new), `apps/admin/src/features/couples/**`, `apps/admin/src/lib/api.ts`, `apps/api/src/config/env.ts`, `apps/api/.env.example`, `docs/backend-schema.md`, `overview.md`, `TODO.md`

## Goal
An admin sets, changes or removes `couples.custom_domain` from the Couples page, following the plan's contract.

## Gates
- [x] G1 scope  - [x] G2 static  - [x] G3 tests (new + edge cases)  - [x] G4 run it (in-memory store, not real sheets)
- [x] G5 code review (strict)  - [x] G6 security (OWASP pass + security-review: no high or medium findings)  - [x] G7 docs sync
- [x] G8 PR message (skipped: local merge, no PR)  - [x] G9 human review (user approved 2026-11-29)  - [x] G10 release plan  - [x] G11 changelog

## Done when
- [ ] `PUT /admin/api/couples/:coupleId/domain` matches the plan: normalization, 400/404/409, admin only, change logged
- [ ] Tests cover normalization, reserved hosts, taken domain, removing, and two couples with no domain
- [ ] Domain column and dialog with checklist, not-published warning and server errors; checked at 360px
- [ ] Rules and API calls are kept out of the dialog component
- [ ] Release plan: deploy API before admin; rollback is a redeploy, no data migration
- [ ] No writes to the production sheet while testing without the user's approval
- [ ] Root `CHANGELOG.md` entry added
- [ ] Worktree and branch removed after merge

## Release plan (G10 draft, needs approval)
1. Check the `custom_domain` column for hand-typed values (capitals, `www.`, `https://`): lookup and "taken" check are exact matches.
2. Set `ROOT_DOMAIN` on the API host to match the web app's `NEXT_PUBLIC_ROOT_DOMAIN`. Unset, only `*.web.app` and similar are reserved, so it matters once the platform has its own domain.
3. Deploy the API, then the admin app. No schema change or migration.
4. Rollback: redeploy the previous build. Stored domains stay and keep resolving.
5. After release: set one domain end to end (Firebase, DNS, certificate, open it).

## Found, not in scope
- API sets no `trust proxy`: behind a proxy, the public domain-lookup rate limit may be shared by all visitors, and a 429 shows "Page not found".
- Couple suspend/reactivate routes do not use `requireActiveAdmin`.
- `apps/api` lint already fails in `scripts/seed-mock-couple.ts` (unused import).

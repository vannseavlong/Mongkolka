From: Admin-custom-domain (previous session)   To: Admin-custom-domain (next session)   Date: 2026-11-29
Type: heads-up
Needs reply: no

# Handoff: admin sets a couple's custom domain

## Where things stand
Built, checked and reviewed. **Not committed, not pushed, not deployed.** Waiting for the user to look over it and say "commit".

- Goal behind it: serve `mongkolka.web.app/vutha-sonita` at a bare domain such as `vutha-sonita.com`.
- Code: worktree `mongkolka-custom-domain/`, branch `feat/custom-domain-admin` (base b375d5d). On 2026-11-29 `main` (e15056f) was 12 commits ahead, with no changes to the same files.
- Task: `Tasks/3-in-progress/Admin-custom-domain.md` (gates, release plan, existing issues found)
- Plan and API contract: `Tasks/_plans/Admin-custom-domain.md`
- Backup of the uncommitted code: `custom-domain-uncommitted.patch` next to this file. Only needed if the worktree is lost: `git apply` it on b375d5d. Do not commit it.

## Also uncommitted in the main checkout (belongs to this work)
`Tasks/_plans/Admin-custom-domain.md`, `Tasks/3-in-progress/Admin-custom-domain.md`, a note in `Tasks/1-backlog/Web-custom-domain-routing.md`, one `.gitignore` line (`mongkolka-custom-domain/`, already covered by `/mongkolka-*/`), and this inbox folder.

## What was built
- `PUT /admin/api/couples/:coupleId/domain` with `{ "domain": "name.com" | null }`, active admin only. Core: `apps/api/src/modules/couples/couple-domain.core.ts`; rules: `apps/api/src/utils/domain.ts`; new optional env `ROOT_DOMAIN`.
- Admin Couples page: Domain column, "Custom domain" row action and dialog (Firebase/DNS checklist, not-published warning, two-step Remove).

## Checks (last session, 2026-11-28)
- 314 API tests and 17 admin tests pass; typecheck and admin build pass; admin lint passes.
- API lint: one error in `apps/api/scripts/seed-mock-couple.ts`, not touched by this work.
- UI and endpoint run against an in-memory/mock store only.
- Code review findings fixed. The last small fixes were checked by tests, not re-reviewed. `/security-review`: no high or medium findings.
- Not tested: real sheets, a real domain through Firebase, 403 for a suspended admin on the new endpoint.

## Next steps (each needs the user's go-ahead)
1. User reviews, then commit: `feat(admin): set a couple's custom domain`. No Co-Authored-By or "Generated with" lines (AGENTS.md).
2. Bring the branch up to date with `main`, rerun checks, push/PR/merge.
3. Root `CHANGELOG.md` entry at merge; remove worktree and branch; move task to `5-done/`.
4. Release (plan in task file): check hand-typed `custom_domain` values, set `ROOT_DOMAIN`, deploy API then admin.
5. Real domain: add it to the `web` Hosting site in Firebase, add DNS records, save it in admin, test.

## Limits the user has been told about
- Link previews on a custom domain show the generic Mongkolka image; the landing page may flash first.
- Sub-pages keep the slug (`name.com/<slug>/gallery`); the couple portal still shows the `mongkolka.web.app` link.

## Open questions (recommendation)
1. Couple's own link preview on their domain? Yes, as the next task.
2. Couples set their own domain? Not yet (needs ownership check).
3. Paid add-on? Bill outside the app for now.

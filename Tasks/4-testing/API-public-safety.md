# API-public-safety

- **ID:** T-0083
- **Repo:** apps/api
- **Owner:** SNLRLONG
- **Tier:** T3 · permissions, personal data, upload handling (auto picker, see `PIPELINE.md`)
- **Claimed by:** none
- **Worktree:** `mongkolka-public-safety/` · **Branch:** `feat/public-safety`, merges into the 2027 Q1 integration branch
- **Started / updated:** 2026-12-24 / 2026-12-24
- **Docs:** Tasks/_plans/Web-free-platform-2027.md
- **Depends on:** none
- **Touches:** apps/api/src/index.ts, middlewares/multipart-upload*, middlewares/admin-context*, routes/admin-api.routes.ts, utils/client-ip*, modules/public-site, modules/public-contact, guest-photos/guest-wishes controllers (address only), modules/media/media.routes.ts, assist.session.test.ts, scripts/seed-mock-couple.ts

## Goal
Stop the API crashing on oversized uploads, count limits per real visitor, keep the couple's private notes, and make the test suite honest.

## Gates
- [x] G1 scope  - [x] G2 static  - [x] G3 tests (new + edge cases)  - [x] G4 run it
- [x] G5 code review (strict)  - [x] G6 security  - [x] G7 docs sync
- [x] G8 PR message  - [ ] G9 human review  - [ ] G10 release plan  - [x] G11 changelog

## Done when
- [x] An upload over the limit returns 413 and the API keeps serving (regression test without the old crash)
- [x] One `clientIp(req)` helper: on Render (`RENDER` env set) a valid `CF-Connecting-IP`, otherwise `req.ip`; used by every limiter; an invalid or client-forged `X-Forwarded-For` never becomes the key
- [x] RSVP: name trimmed; very long text is cut, not refused; a returning guest matches ignoring case and extra spaces; two submissions at once make one guest
- [x] RSVP message is kept as its own `RSVP: ` line in `notes`; the couple's own text stays; a new message replaces only the old `RSVP: ` line
- [x] Contact form: length limits, and 5 messages an hour per visitor (429 after that)
- [x] Every `/admin/api` route needs an admin who is still active, checked against fresh data; signing in already demands the same
- [x] All API tests and lint pass; the fixed-date tests no longer depend on today's date
- [x] Root `CHANGELOG.md` entry added
- [ ] Worktree and branch removed after merge

## Progress
2026-12-24
- Built and tested without Google Sheets access: 340 API tests, typecheck and lint pass; the suite also passes with the clock moved to 2030. The upload test fails on the old middleware with the original error.
- A repeat RSVP with no message leaves the earlier `RSVP: ` line in place. Line breaks in a message become spaces, so the next message can replace all of it.
- Contact limits: name 100, email 254, subject 200, message 5000 characters. Only valid messages count towards the 5 an hour.
- Not checked: the real `CF-Connecting-IP` header on Render, and a real RSVP or contact message written to Sheets.
- The admin check is applied: a removed, demoted or `inactive` admin is refused on every `/admin/api` route. A `pending` or blank status still passes, because such admins can sign in today.
- After review: an RSVP is cut (name 200, message 2000) and never refused for length, because the live forms add a "Guests: N" line to a 500-character message. An out-of-date party size is dropped when a guest answers again. A row with a blank `guest_id` is never updated.
- After review: a suspended couple is refused by the portal; a collaborator cannot remove a partner; file deletes stay inside the couple's own folder; guest photos are limited to 1 GB per couple.
- Still open: which access couples need to their own Google Sheet (`Tasks/1-backlog/API-couple-sheet-permission.md`).
- Skipped G9: the owner asked to merge without a separate review. G10: release order is in the plan.

# API-public-safety

- **ID:** T-0083
- **Repo:** apps/api
- **Owner:** SNLRLONG
- **Tier:** T3 · permissions, personal data, upload handling (auto picker, see `PIPELINE.md`)
- **Claimed by:** none
- **Worktree:** `mongkolka-public-safety/` · **Branch:** `feat/public-safety`, merges into the 2027 Q1 integration branch
- **Started / updated:** not started / 2026-12-24
- **Docs:** Tasks/_plans/Web-free-platform-2027.md
- **Depends on:** none
- **Touches:** apps/api/src/index.ts, middlewares/multipart-upload*, middlewares/admin-context*, routes/admin-api.routes.ts, utils/client-ip*, modules/public-site, modules/public-contact, guest-photos/guest-wishes controllers (address only), modules/media/media.routes.ts, assist.session.test.ts, scripts/seed-mock-couple.ts

## Goal
Stop the API crashing on oversized uploads, count limits per real visitor, keep the couple's private notes, and make the test suite honest.

## Gates
- [ ] G1 scope  - [ ] G2 static  - [ ] G3 tests (new + edge cases)  - [ ] G4 run it
- [ ] G5 code review (strict)  - [ ] G6 security  - [ ] G7 docs sync
- [ ] G8 PR message  - [ ] G9 human review  - [ ] G10 release plan  - [ ] G11 changelog

## Done when
- [ ] An upload over the limit returns 413 and the API keeps serving (regression test without the old crash)
- [ ] One `clientIp(req)` helper: on Render (`RENDER` env set) a valid `CF-Connecting-IP`, otherwise `req.ip`; used by every limiter; an invalid or client-forged `X-Forwarded-For` never becomes the key
- [ ] RSVP: name trimmed, 1 to 80 characters, message at most 500; a returning guest matches ignoring case and extra spaces; two submissions at once make one guest
- [ ] RSVP message is kept as its own `RSVP: ` line in `notes`; the couple's own text stays; a new message replaces only the old `RSVP: ` line
- [ ] Contact form: length limits, and 5 messages an hour per visitor (429 after that)
- [ ] Every `/admin/api` route needs an admin who is still active, checked against fresh data; signing in already demands the same
- [ ] All API tests and lint pass; the fixed-date tests no longer depend on today's date
- [ ] Root `CHANGELOG.md` entry added
- [ ] Worktree and branch removed after merge

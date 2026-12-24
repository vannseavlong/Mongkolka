# API-uptime-and-errors

- **ID:** T-0092
- **Repo:** apps/api
- **Owner:** SNLRLONG
- **Tier:** T2 · monitoring (auto picker, see `PIPELINE.md`)
- **Claimed by:** none
- **Worktree:** none yet
- **Started / updated:** not started / 2026-12-24
- **Docs:** Tasks/_plans/Web-free-platform-2027.md, docs/operations/feature-matrix.md
- **Depends on:** none
- **Touches:** decided when planned

## Goal
Know within minutes when the API is down, and keep it awake during the day. Use a free check on `/health`.

## Done when
- [ ] A free monitor calls `/health` and emails the owner
- [ ] Server errors are visible in one place without personal data
- [ ] Root `CHANGELOG.md` entry added

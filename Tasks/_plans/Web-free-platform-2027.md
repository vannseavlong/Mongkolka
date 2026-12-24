# Plan: a reliable free platform with clear custom services (2027 Q1)

Date: 2026-12-24 · Owner: SNLRLONG · Priority: P3 (after YouTube and Growth Ops)
Source: 2027 handover pack, Mongkolka spec sections 3 to 10. Audit: `docs/operations/feature-matrix.md`.

## Goal
A couple can use the standard experience free without losing anything, understands what is free and what is quoted, and can ask for a custom design or domain. An admin can take that request from intake to delivery and see what it cost.

## What the audit found (evidence)
| # | Finding | Evidence | Effect |
|---|---|---|---|
| 1 | Uploads go to the API's local disk, and Render's free plan deletes that disk on every spin-down (15 min idle), restart and deploy | `render.yaml` `PHOTO_STORAGE: local`; render.com/docs/free | Photos of couples without a connected Drive do not survive |
| 2 | An image a little over the size limit crashes the whole API | `multipart-upload.middleware.ts`: destroying busboy inside its `limit` event; reproduced on Node 22 | Every site is down until restart, and unsaved uploads are lost |
| 3 | Per-visitor limits see the proxy's address, not the guest's | no `trust proxy`; all limiters use `req.ip` | Guests can share one allowance, e.g. 20 RSVPs an hour for a whole wedding |
| 4 | An RSVP message overwrites the couple's private notes about that guest | `public-site.service.ts` `submitRsvp` writes `notes` | Silent data loss |
| 5 | The public contact form has no rate limit or length limit | `public-contact.controller.ts` | Spam can use up the Sheets quota shared by all couples |
| 6 | Landing page shows invented reviews, star ratings, a placeholder phone number and a live chat that does not exist | `landing/content.ts`, `contact/page.tsx` | Misleading; breaks the "never invent" rule |
| 7 | No way to request, quote or track custom design or domain work | no module | The only paid offer cannot be sold or measured |
| 8 | No checks run on pull requests, and `main` deploys the API by itself | no `.github/workflows`; Render deployments follow `main` | A broken merge reaches production |
| 9 | 3 API tests and API lint fail on `main` | two fixed-date tests, finding 2, one unused import | Real failures are hidden |

## Task breakdown
| Task | Repo area | Depends on | Tier | Size |
|---|---|---|---|---|
| `API-public-safety` (2, 3, 4, 5, 9) | apps/api | none | T3 | M |
| `API-platform-drive-storage` (1) | apps/api | none | T3 | M |
| `API-service-requests` (7) | apps/api | none | T3 | M |
| `Admin-service-requests` (7) | apps/admin | contract below | T2 | M |
| `Web-couple-service-requests` (7) | apps/couple | contract below | T2 | M |
| `Web-honest-landing` (6) | apps/web | none | T2 | S |
| `Web-guest-export` | apps/couple | none | T3 (personal data export) | S |
| `API-ci-checks` (8) | .github | API-public-safety | T3 (release files) | S |

All run in parallel in their own worktrees and merge into the integration branch, then one PR to `main`.

## Contract: service requests
Business need: the only paid work is a custom design or a custom domain, quoted one by one. Low volume (a few a month). No payment is taken in the app; collected money is only recorded.

Table `service_requests` (admin sheet). The server is the source of truth for status and permissions.

`request_id` (unique), `couple_id`, `requested_by`, `kind` (`design|domain`), `summary`, `reference_links` (json array), `desired_domain`, `needed_by` (date), `status`, `requested_at`, `quote_amount`, `quote_annual_cost`, `quote_scope`, `quote_timeline`, `quote_revisions`, `quote_exclusions`, `quote_valid_until` (date), `quoted_at`, `decided_at`, `closed_reason`, `closed_by` (`couple|admin`), `admin_note`, `hours_spent`, `direct_cost`, `amount_collected`. Money is USD, two decimals.

Status: `received`, `reviewing`, `quoted`, `accepted`, `in_progress`, `delivered`, `closed`, `declined`.

| Action | Who | From | To |
|---|---|---|---|
| start review | admin | received | reviewing |
| save quote | admin | received, reviewing, quoted | quoted (new `quoted_at`) |
| accept | couple partner | quoted and not past `quote_valid_until` | accepted |
| decline | couple partner | received, reviewing, quoted | declined (`closed_by=couple`) |
| decline with reason | admin | received, reviewing, quoted | declined (`closed_by=admin`) |
| start work | admin | accepted, delivered (more changes) | in_progress |
| deliver | admin | in_progress | delivered |
| close | admin | accepted, in_progress, delivered | closed (reason needed unless delivered) |

Anything else is 409. Repeating a finished action returns 200 with the current row.

| Route | Body | Result |
|---|---|---|
| `GET /couple/api/service-requests` | | `{ requests: CoupleServiceRequest[] }`, newest first |
| `POST /couple/api/service-requests` | `{ kind, summary, reference_links?, desired_domain?, needed_by? }` | 201 `{ request }` |
| `POST /couple/api/service-requests/:id/accept` | `{ quoted_at }` (the quote the couple saw) | `{ request }`; 409 `code: "quote_changed"` or `"quote_expired"` |
| `POST /couple/api/service-requests/:id/decline` | `{ reason? }` | `{ request }` |
| `GET /admin/api/service-requests?status=` | | `{ requests: AdminServiceRequest[] }`, newest first |
| `PUT /admin/api/service-requests/:id/quote` | `{ quote_amount, quote_annual_cost?, quote_scope, quote_timeline, quote_revisions, quote_exclusions?, quote_valid_until }` | `{ request }` |
| `POST /admin/api/service-requests/:id/status` | `{ status: reviewing\|in_progress\|delivered\|closed\|declined, reason? }` | `{ request }` |
| `PATCH /admin/api/service-requests/:id/tracking` | any of `{ admin_note, hours_spent, direct_cost, amount_collected }` | `{ request }` |

- `CoupleServiceRequest` has every column except `couple_id`, `requested_by`, `admin_note`, `hours_spent`, `direct_cost`, `amount_collected`. `AdminServiceRequest` has every column plus `couple_name`, `couple_slug`. Empty values are `null`; `reference_links` is always an array.
- Rules: summary 10 to 2000 characters; up to 5 `https://` links of 500 characters; `desired_domain` required for `domain`, normalised with the existing domain helper; `needed_by` and `quote_valid_until` are `YYYY-MM-DD`; amounts 0 to 100000; hours 0 to 10000; revisions 0 to 20; text fields up to 2000. At most 3 open requests per couple and 5 new ones a day.
- Errors: `{ error, code? }` with 400, 403 (not a partner), 404 (also another couple's id), 409, 429.
- Admin routes need an active admin. An assisted-editing token may only read. Collaborators may only read.
- A quote is a price offer, never a charge: no payment wording in the UI beyond "we agree on payment with you directly".

Alternative considered: reuse `contact_messages`. Rejected: no couple link, no status, no cost record.

## Release order
1. Owner: `npx lsdb sync --table service_requests` from `apps/api` (dry run first).
2. Merge to `main` deploys the API. All API changes work with today's live frontends.
3. Owner: `pnpm deploy:web`, `pnpm deploy:couple`, `pnpm deploy:admin`.
Rollback: revert the merge commit; Firebase console, Hosting, previous release. The new table can stay.

## Decisions
- No new paid service, no payment system, no vendor booking, no redesign (spec section 10).
- Owner decision 2026-12-24: all uploads go to the couple's own Google Drive, never the platform's. The platform Drive driver was removed (`API-uploads-couple-drive-only`).
- Limits on client addresses use Cloudflare's `CF-Connecting-IP` on Render, because callers can add their own `X-Forwarded-For`.

## Later (backlog)
First-run guide in the couple portal, uptime and error alerts, account export and deletion, activation numbers in the admin overview, automated backup of the sheets.

# Admin: set a couple's custom domain

## Goal
An admin connects, changes or removes a couple's own domain from the Couples page, with the manual steps shown in place, instead of editing the sheet.

## Flow
| # | Step | State |
|---|---|---|
| 1 | Couple buys a domain | manual, outside the app |
| 2 | Admin adds it to the `web` Hosting site in Firebase console, then adds the DNS records | manual (exists) |
| 3 | Admin opens Couples > row menu > Custom domain, enters it, saves | **new** |
| 4 | API validates and stores `couples.custom_domain` | **new** `PUT` |
| 5 | Visitor opens the domain; `/public/api/site-by-domain/:host` resolves the couple | exists |

## Screens and states
- Couples table: **new** Domain column (`—` when empty).
- Row menu: **new** "Custom domain". Also fix: "Reactivate" currently shows for every non-active status; leave as is (out of scope), only add the item.
- Dialog: input, Save, Remove (only when set), saving state, inline server error. After saving: the domain as a link ("Open to test") and the checklist (Firebase add, DNS, www redirect). Warn when the couple is not `active` + `published`, because the domain will show "Page not found". Usable at 360px.
- Loading, empty and error of the list already exist. No-permission: the admin app is admin-only and the API enforces the role.

## Data and API
`PUT /admin/api/couples/:coupleId/domain` (admin only; called rarely, by an admin)
- Body: `{ "domain": "vutha-sonita.com" }`, or `{ "domain": null }` to remove.
- 200: `{ "couple": {...} }`. Idempotent.
- 400 `invalid_domain` (bad shape) / `reserved_domain` (`*.web.app`, `*.firebaseapp.com`, `localhost`, the platform root domain from env `ROOT_DOMAIN` and its subdomains)
- 404 `Couple not found`
- 409 `domain_taken` (another couple has it)
- Server normalizes: trim, lowercase, strip `http(s)://`, path, trailing dot and a leading `www.`.
- Also requires an active admin account (`requireActiveAdmin`). Non-Latin names are stored as `xn--`.
- Remove asks for confirmation in the dialog.
- Log one line per change: admin id, couple id, old and new domain.
- No schema change (`custom_domain` exists, unique). The list endpoint already returns it.

## Gaps and decisions
- **Uniqueness is checked in the service**, not left to the schema. Two admins saving at once could still collide; accepted at this volume.
- **Clearing the value:** confirm how longcelot-sheet-db stores an empty unique column (null vs `""`). Two cleared rows must not conflict, and lookup must never match an empty value.
- **No cache work:** the domain lookup cache expires in 60s (hit) and 20s (miss). The dialog says "may take a minute".
- **`www.`** is stripped because only one hostname is stored; Firebase redirects www to the bare domain.
- **Firebase and DNS stay manual.** Automating needs a Hosting API service account: more secrets and failure modes than the volume justifies.
- **No ownership check:** only admins write, and the domain serves nothing unless its DNS points at our Hosting.

## Open questions (do not block)
1. Should link previews (Telegram, Facebook) show the couple on their domain? Recommend yes, as the next task: it is what couples will notice first.
2. Should couples set their own domain? Recommend no until there is demand; it needs ownership verification.
3. Is this a paid add-on? Recommend handling billing outside the app for now.

## Task breakdown
| Task | Repo | Depends on | Tier | Size |
|---|---|---|---|---|
| `Admin-custom-domain` | apps/api + apps/admin | none | T3 | about 1 day |

## Out of scope
Link previews on custom domains, landing-page flash, couple portal showing the custom domain, couple self-service, Firebase/DNS automation (all stay in `Web-custom-domain-routing`).

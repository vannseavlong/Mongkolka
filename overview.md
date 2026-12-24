# Mongkolka — Project Overview

The map of the project: what it is, how it is built, what works, what does not.
Last checked against the code: 2026-12-15 (commit 5311b6a).

**If this file disagrees with another doc, check the code.** Older design docs explain
why things were built, and parts of them are out of date (see §9).

---

## 1. Product

A wedding platform, first aimed at Cambodian couples (Khmer and English invitations,
USD and KHR gifts). Couples plan the wedding, manage guests and publish a wedding
website or e-invitation. Vendors (photographers, salons, food, hotels, honeymoon,
decoration) list their services. Admins run the marketplace and the template catalog.

| Role | App | Dev URL | Live host (Firebase Hosting) | Sign-in |
|---|---|---|---|---|
| Admin | `apps/admin` | `localhost:3001` | `admin-mongkolka.web.app` | Invited or seeded only |
| Couple | `apps/couple` | `localhost:3002` | `couple-mongkolka.web.app` | Self-register, then admin approval |
| Vendor | `apps/vendor` | `localhost:3003` | `vendor-mongkolka.web.app` | Self-register, then admin approval |
| Public | `apps/web` | `localhost:3000` | `mongkolka.web.app` | None |

Sign-in is Google OAuth or email and password, both ending in a JWT (7 days by
default) kept in localStorage. Each portal has its own session.

**A couple is one tenant with several logins.** Both partners (and invited
collaborators) use their own account and reach the same Google Sheet. The first
partner registers and is approved; `POST /couple/api/members/invite` creates further
members directly as active, with no second sheet or approval.

---

## 2. Stack and layout

Turborepo + pnpm 11.8.0 workspaces, Node >= 20, TypeScript.

```
apps/
  web/      Next.js 16: landing, marketplace, templates, public couple sites
  admin/    Next.js 16: admin portal
  couple/   Next.js 16: couple portal and website builder
  vendor/   Next.js 16: vendor portal
  api/      Express 4 + longcelot-sheet-db (Google Sheets as the database)
packages/
  ui/                 shared shadcn/ui components, data table, theme tokens
  templates/          template registry, sections, i18n, SiteRenderer
  eslint-config/      shared lint config
  typescript-config/  shared tsconfig
```

Frontends use React 19, Tailwind v4, shadcn/ui, lucide-react, SWR, react-hook-form +
zod, and Motion for animation.

Commands: `pnpm dev`, `pnpm build`, `pnpm lint`, `pnpm format`. Tests run per package
(`pnpm --filter api test`; also `web`, `couple`, `admin`, `ui`, `templates`). API
typecheck: `pnpm --filter api typecheck`.

---

## 3. Architecture decisions

**Sheets as the database.** `longcelot-sheet-db` gives the admin one shared Google
Sheet and each couple and vendor their own. The sheet is the tenant boundary, so
tenant tables have no tenant id. Anything spanning two tenants (for example a
booking) lives in the admin sheet, and the API scopes it to the caller's own id.
`ref()` checks only work inside one spreadsheet.

**Quota is the main constraint.** Reads and writes share one admin Google grant
(about 60 requests per minute). The public path must not read Sheets per visitor:
public sites are cached in memory, guest photos and wishes are written in batches.
Caches, queues and rate limits are in memory, so the API assumes a single instance.

**Schema changes have a release order.** sheet-db silently drops columns that are not
in the sheet. Always: `lsdb sync` (dry run first), sync existing couple sheets, then
deploy the API, then seed, then read one row back.

**API layering.** `config/`, `middlewares/`, `services/`, `utils/`,
`modules/<feature>/{model,service,controller,routes}.ts`, and `routes/*-api.routes.ts`
composing each actor: `/admin/api`, `/couple/api`, `/vendor/api`, `/public/api`.

**Frontends are static exports.** All four apps build to static files and call the
API from the browser. There is no Next.js server, middleware or route handler. In
`apps/web`, dynamic routes are built once as `_` and `firebase.json` rewrites real
URLs to them.

**Portal structure.** `features/<name>/{data/schema.ts, components/, index.tsx}`;
files under `app/` are thin. Lists use the shared `DataTable`. Each app keeps its own
zod schemas; there is no shared types package.

**Templates: code owns rendering, sheets own selection and content.** Two independent
choices per section: which component renders it (`component_id`, falling back to the
template default) and which theme colours it (section override, then whole-site
override, then template default). `packages/templates` renders both the builder
preview and the live site, so they cannot drift.

**i18n.** One URL, a client-side Khmer/English toggle and `?lang=`. The dictionary
covers interface text; couples' own text is shown as written. Portals are English.

---

## 4. What works

**Admin:** overview, users, approvals, couples (suspend, custom domain), vendors,
vendor categories, site templates, section components, themes (separate active theme
for the landing site and couple portal), stats (no longer shown on the About page), contact messages, assist
requests, platform settings.

**Couple:** dashboard (countdown, headcount, gifts per currency, budget, checklist),
guests (RSVP status, invitation and relationship fields, gift tracking, short invite
links), budget, checklist, milestones, profile and members, website builder with live
preview, image library, optional storage in the couple's own Google Drive, guestbook
moderation (photos and wishes), request for admin help.

**Vendor:** overview, profile, portfolio, services, bookings (read-only).

**Public (`apps/web`):** landing, marketplace and vendor detail, template gallery with
preview, Pricing (what is free, what is quoted), About, Contact (with form), and the couple site at `/{slug}` with sub-pages
`/gallery`, `/photos`, `/wishes`. It supports RSVP, guest wishes and photos,
self-reported gifts, `?lang=`, and guest names through `?g=<code>` (older `?to=` and
`?name=` links still work).

**Templates:** Ink & Gold, Khmer Kbach, Botanical Romance, Modern Minimal, Grace
Blush, Emerald Kbach, Royal Garden, Royal Cream, Sakura Romance, Fairytale Storybook,
Kids Fantasy Birthday, Covenant Gold & Blush. Which are active is set in the sheet;
seed files are in `apps/api/seeds/`.

**Assisted editing:** a couple asks for help, an admin accepts (7 days), and opens a
short-lived token for that couple's portal. The token is rejected unless a route
allows it, and actions are written to `assist_log`.

**Custom domains:** an admin saves `couples.custom_domain`; the public site looks up
the couple by hostname. Firebase and DNS setup are manual
(`docs/custom-domain-guide.md`).

**Guest gifts** are recorded, not processed: a guest reports a gift and the couple
confirms it. There is no payment integration.

---

## 5. Data (tables by sheet)

Column definitions are in `apps/api/schemas/`, which is the source of truth.

- **Admin sheet:** `users`, `credentials`, `schema_versions`, `couples`,
  `couple_members`, `vendors`, `vendor_categories`, `bookings`, `site_templates`,
  `section_components`, `themes`, `stats`, `contact_messages`, `platform_settings`,
  `couple_drive_connections`, `assist_requests`, `assist_log`
- **Couple sheet:** `couple_profile`, `website_sections`, `website_assets`, `guests`,
  `guest_photos`, `guest_wishes`, `budget_categories`, `checklist_items`, `milestones`
- **Vendor sheet:** `vendor_profile`, `portfolio_items`, `services`

---

## 6. Deployment

- **API:** Render free plan, Singapore, from `main` (`render.yaml`).
- **Frontends:** Firebase Hosting, deployed by hand: `pnpm deploy:web`,
  `deploy:admin`, `deploy:couple`, `deploy:vendor`, `deploy:all`.
- Release the API before the frontends that need new endpoints.
- Social link previews are generated at web build time for listed slugs only, so a new
  photo shows after the next build and deploy.

---

## 7. Not built

Couple self-service custom domains (and link previews on them), a registration
chooser page, creating bookings from the couple side, couple and vendor messaging,
reviews, payments and automatic gift tracking (KHQR/ABA), digital invitation-card
customizer.

---

## 8. Known risks and unverified work

- **Uploads on Render use local disk** (`PHOTO_STORAGE=local`), so they are likely
  lost on restart or redeploy. The S3/R2 driver is untested. Task:
  `Tasks/2-todo/API-render-hardening.md`.
- CORS is open to all origins (same task).
- The free API sleeps when idle; the first request after that is slow.
- A help-session editor link opened in a new tab may pick up another couple login
  saved in that browser. Not verified.
- Many tasks sit in `Tasks/4-testing/`: built, but not fully verified live or at
  360px. `CHANGELOG.md` states per entry what was not checked.

---

## 9. Document map

| File | Use it for | Freshness |
|---|---|---|
| `AGENTS.md`, `CLAUDE.md` | Working rules | Current |
| `CHANGELOG.md` | What changed recently, what is deployed | Current to 2026-12-06 |
| `Tasks/PIPELINE.md`, `Tasks/README.md` | Tiers, gates, task stages | Current |
| `TODO.md` | Phased history and open items | Partly stale |
| `docs/backend-schema.md` | Why tables are shaped as they are | Missing newer tables and columns |
| `docs/tasks/*.md` | Original design per area | Older design notes |
| `docs/custom-domain-guide.md` | Mapping a couple's domain | Current |
| `docs/grace-template-howto.md` | Using the Grace template | Specific to one template |
| `apps/api/ER-DIAGRAM.md` | Table diagram | Generated 2026-11-06, stale |

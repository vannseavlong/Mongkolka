# Mongkolka

Wedding planning platform monorepo, managed with [Turborepo](https://turbo.build/) + pnpm workspaces.

## Structure

```
apps/
  web/      Next.js — mongkolka.com landing/marketing + public couple wedding sites
            (static export on Firebase Hosting; couple sites at `mongkolka.web.app/<slug>`, custom domains resolved by host)
  admin/    Next.js — admin.mongkolka.com (login required)
  couple/   Next.js — couple.mongkolka.com (login required)
  vendor/   Next.js — vendor.mongkolka.com (login required)
  api/      Express + longcelot-sheet-db backend

packages/
  typescript-config/  Shared tsconfig base(s)
  eslint-config/       Shared ESLint flat config base
```

## Requirements

- Node >= 20
- pnpm 11.8.0 (see `packageManager` in package.json)

## Getting started

```bash
pnpm install
pnpm dev     # runs `dev` in every app via turbo
pnpm build   # builds every app via turbo
pnpm lint    # lints every app via turbo
```

Each app under `apps/` runs independently (`pnpm --filter web dev`, etc.) when you only need one.

## Status

The free wedding website platform is built: couples, guests, admin and vendor apps work on one API. What works, what is missing and the known risks: [docs/operations/feature-matrix.md](docs/operations/feature-matrix.md). Plan: [Tasks/_plans/Web-free-platform-2027.md](Tasks/_plans/Web-free-platform-2027.md).

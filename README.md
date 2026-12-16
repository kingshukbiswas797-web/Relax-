# Relax — Tehatta Hospitality Platform

Full-stack hospitality platform for **Relax** (Tehatta, Nadia, West Bengal, India), encompassing multi-cuisine restaurant & signature biryani showcase, five dining spaces (AC Dining 1 & 2, Indoor Dining 3, Cottage Dining, Garden & Lawn), Bar & Social Space, Family AC Accommodation, Guest Gallery, Moderated Reviews, and a role-based Admin/Staff CMS.

## Architecture & Key Capabilities

- **Framework:** Next.js App Router (TypeScript) + Tailwind CSS v4
- **Database & ORM:** PostgreSQL + Prisma 7 (`@prisma/adapter-pg` + `pg`) across 16 normalized entities
- **Zero-Install Local PostgreSQL:** Powered by `@electric-sql/pglite` + `@electric-sql/pglite-socket` (`scripts/local-pg.mjs` & `scripts/with-local-db.mjs`) for Windows ARM64/x64, macOS, and Linux out of the box—or override via `DATABASE_URL` for any external PostgreSQL instance
- **Media Storage:** Local filesystem uploads (`./storage/uploads` served safely via `/api/uploads/[key]`) by default, with optional Cloudinary signed uploads when configured
- **Security:** `httpOnly` signed JWT sessions (`relax_session`), `ADMIN` / `STAFF` RBAC, Zod validation + sanitization, sliding-window rate limiting, and zero secret/unpublished data leakage into client bundles
- **Content Authenticity:** Zero fabricated room counts, tariffs, menu prices, opening hours, phone numbers, reviews, or alcohol/beverage claims; all public content is CMS-driven with honest empty states

## Quick Start (Works Out of the Box)

> **Windows PowerShell Note:** If your PowerShell execution policy is `Restricted`, always invoke `npm.cmd` and `npx.cmd` instead of `npm` / `npx`.

1. **Install dependencies:**
   ```powershell
   npm.cmd install
   ```

2. **Optional — create `.env`:**
   ```powershell
   Copy-Item .env.example .env
   ```
   *(Local scripts work without `.env` using local PGlite defaults.)*

3. **Generate Prisma client, run migrations, and seed starter data:**
   ```powershell
   npm.cmd run db:generate
   npm.cmd run db:migrate:local
   npm.cmd run db:seed:local
   ```

4. **Start the local development server:**
   ```powershell
   npm.cmd run dev:local
   ```
   Open [http://localhost:3000](http://localhost:3000) for the public site and [http://localhost:3000/admin/login](http://localhost:3000/admin/login) for the Staff/Admin portal.

## Default Seed Accounts (Development)

- **Admin:** `admin@relaxtehatta.local` / `RelaxAdmin!2026`
- **Staff:** `staff@relaxtehatta.local` / `RelaxStaff!2026`

*(Change `SEED_ADMIN_PASSWORD` / `SEED_STAFF_PASSWORD` and set a >= 32-char `AUTH_SECRET` before any production deployment.)*

## Local vs. External Configuration

### Works Locally Out of the Box
- **PostgreSQL Database:** `scripts/with-local-db.mjs` starts PGlite on `127.0.0.1:55432` (persisted in `.pglite-data/`), or on an ephemeral port (`--ephemeral`) for tests.
- **Image Uploads:** Saved locally under `UPLOAD_STORAGE_DIR` (`./storage/uploads`) with magic-byte verification and served via `/api/uploads/[key]`.
- **Warm SVG Placeholders:** Served from `public/placeholders/*.svg` via centralized slot configuration until Relax photography is uploaded in the CMS.

### Optional External Services (Environment Variables)
- **External PostgreSQL (Docker, local Postgres, Neon, RDS, Supabase):** Set `DATABASE_URL` in `.env` or your environment. When `DATABASE_URL` is already set (and `--ephemeral` is not passed), `scripts/with-local-db.mjs` preserves your external database and skips starting PGlite.
- **Cloudinary Media Storage:** Set `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET`.
- **Production Auth Secret:** Set `AUTH_SECRET` (>= 32 characters) in production; the app refuses to start in production without it.

See `.env.example` for the full reference of all environment variables.

## Available Scripts

- `npm.cmd run dev:local` — Start local PGlite + Next.js dev server
- `npm.cmd run dev` — Start Next.js dev server against configured `DATABASE_URL`
- `npm.cmd run build` — Generate Prisma client and build production bundle
- `npm.cmd run start` — Start production Next.js server
- `npm.cmd run typecheck` — Run TypeScript type checking (`tsc --noEmit`)
- `npm.cmd run lint` — Run ESLint
- `npm.cmd run db:generate` — Generate Prisma Client
- `npm.cmd run db:migrate:local` — Apply SQL migrations against local/external DB
- `npm.cmd run db:seed:local` — Seed idempotent starter data
- `npm.cmd run test` — Run Vitest unit & integration tests against an ephemeral PGlite instance
- `npm.cmd run test:e2e` — Run Playwright headless browser E2E suite against an ephemeral PGlite instance

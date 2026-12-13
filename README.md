# Relax, Tehatta — Hospitality Website & CMS

Full-stack web application, REST API backend, PostgreSQL/Prisma data layer, role-based Admin/Staff CMS, and responsive 9-page frontend for **Relax** (Restaurant, Bar & Social Space, Indoor/Cottage/Garden Dining, and Family AC Accommodation) in **Tehatta, Nadia, West Bengal, India**.

---

## 1. Technology Stack

- **Framework**: Next.js `16.5.1` (App Router, `src/proxy.ts` request guard, TypeScript)
- **Database & ORM**: PostgreSQL + Prisma `7.10.1` (`@prisma/adapter-pg`, `pg`), with `@electric-sql/pglite` + `@electric-sql/pglite-socket` bundled for zero-dependency local PostgreSQL execution
- **Validation & Security**: Zod (`src/lib/validators/*`), custom `scryptSync` password hashing + HMAC-SHA256 `HttpOnly` session cookies (`src/lib/auth.ts`), custom sliding-window rate limiter (`src/lib/rate-limit.ts`), input/URL sanitization (`src/lib/sanitize.ts`), and magic-byte image validation (`src/lib/storage.ts`)
- **Image Storage**: Cloudinary (`cloudinary`) when configured, with automatic fallback to local disk storage (`./storage/uploads` served via `GET /api/uploads/[key]`)
- **Styling & Typography**: Tailwind CSS v4 (`@theme` tokens in `src/app/globals.css`), local `Cormorant Garamond` and `DM Sans` fonts (`@fontsource/*`), and `lucide-react` icons
- **Testing**: Vitest (`vitest`) for unit & PostgreSQL integration tests; Playwright (`@playwright/test`) for cross-viewport E2E verification

---

## 2. Website & Admin Architecture

### Public Pages (9 Core Pages)
1. `/` — Home (hero, signature biryani showcase, dining spaces overview, AC rooms preview, bar & social teaser, gallery preview, approved reviews/promotions, Tehatta location details)
2. `/about` — About Relax (story, hospitality ethos, property exterior & interior visuals)
3. `/menu` — Restaurant & Menu (7 categories: Biryani, Indian, Tandoor, Chinese, Pizza, Burgers, Special Recommendations; dietary filters, search, pagination, honest pricing display)
4. `/dining` — Dining Experiences (`AC Dining 1`, `AC Dining 2`, `Indoor Dining 3`, `Cottage Dining`, `Garden and Lawn`) + Table Reservation Enquiry form
5. `/rooms` — Rooms & Family AC Accommodation (room specs, facilities, live date-range availability checker, Room Booking Enquiry form)
6. `/bar-social` — Bar & Social Space (CMS-managed atmosphere & lounge details)
7. `/gallery` — Gallery (all 9 categories, masonry-style responsive grid, pagination, keyboard-accessible Lightbox)
8. `/reviews` — Reviews & Testimonials (displays `APPROVED` reviews only; honest empty invitation when none exist; moderated submission form)
9. `/contact` — Contact & Location (address, Google Maps link/embed, WhatsApp CTA when configured, opening hours, Contact Enquiry form)

### Admin & Staff CMS
- `/admin/login` — Staff & Administrator sign-in
- `/admin` — Role-based CMS dashboard (`ADMIN` vs `STAFF`):
  - Overview & storage mode indicator
  - Enquiries & Messages management (`PENDING`, `CONTACTED`, `CONFIRMED`, `CANCELLED`, `RESOLVED` + internal notes)
  - Menu & Categories CRUD (availability, featured, special recommendations, dietary types, tags, prices)
  - Rooms & Availability Calendar CRUD (facilities, bed config, tariffs, date-range availability blocks)
  - Dining Areas CRUD
  - Gallery & Centralized 11-Slot Image Manager
  - Guest Review Moderation (`PENDING` / `APPROVED` / `REJECTED` / featured / internal notes; delete restricted to `ADMIN`)
  - Promotions CRUD
  - Content & Business Settings (`STAFF` limited to `homepage.sections`, `bar_social.content`, and `images.slots`; `ADMIN` required for `BusinessInformation`, `SocialLinks`, and global `WebsiteSettings`)
  - Admin Users & Roles management (`ADMIN` only)

---

## 3. Database Schema (16 Entities)

Defined in `prisma/schema.prisma` with primary/foreign keys, timestamps, unique constraints, and indexes:

1. `User` (`users`)
2. `AdminUser` (`admin_users`)
3. `MenuCategory` (`menu_categories`)
4. `MenuItem` (`menu_items`)
5. `DiningArea` (`dining_areas`)
6. `Room` (`rooms`)
7. `RoomAvailability` (`room_availability`)
8. `BookingEnquiry` (`booking_enquiries`)
9. `TableReservationEnquiry` (`table_reservation_enquiries`)
10. `GalleryImage` (`gallery_images`)
11. `Testimonial` (`testimonials`)
12. `Promotion` (`promotions`)
13. `ContactMessage` (`contact_messages`)
14. `BusinessInformation` (`business_information`)
15. `SocialLink` (`social_links`)
16. `WebsiteSetting` (`website_settings`)

---

## 4. API Modules

- `/api/menu` & `/api/menu/[id]`
- `/api/categories` & `/api/categories/[id]`
- `/api/rooms`, `/api/rooms/[id]`, & `/api/rooms/[id]/availability`
- `/api/room-enquiries` & `/api/room-enquiries/[id]`
- `/api/reservations` & `/api/reservations/[id]`
- `/api/dining-areas` & `/api/dining-areas/[id]`
- `/api/gallery` & `/api/gallery/[id]`
- `/api/testimonials` & `/api/testimonials/[id]`
- `/api/promotions` & `/api/promotions/[id]`
- `/api/contact` & `/api/contact/[id]`
- `/api/settings`
- `/api/admin` (`/api/admin`, `/api/admin/auth/login`, `/api/admin/auth/logout`, `/api/admin/auth/me`, `/api/admin/upload`, `/api/admin/users`, `/api/admin/users/[id]`)
- Infrastructure: `/api/health` and `/api/uploads/[key]`

---

## 5. Environment Variables

Copy `.env.example` to `.env` and configure for your target environment:

| Variable | Required | Default / Example | Description |
|---|---|---|---|
| `DATABASE_URL` | Yes (prod) | `postgresql://postgres:postgres@127.0.0.1:55432/postgres?sslmode=disable` | PostgreSQL connection string (external Postgres in production, or local PGlite socket server) |
| `LOCAL_PG_PORT` | Optional | `55432` | Port for persistent local PGlite server (`scripts/local-pg.mjs` / `scripts/with-local-db.mjs`) |
| `LOCAL_PG_TEST_PORT` | Optional | `55433` | Port for ephemeral test PGlite server (`--ephemeral`) |
| `LOCAL_PG_DATA_DIR` | Optional | `.pglite-data` | Local PGlite data directory |
| `AUTH_SECRET` | **Yes (prod)** | Dev fallback in non-production only | Minimum 16-character secret (32+ recommended) for signing HMAC-SHA256 admin session cookies; production throws if missing |
| `SEED_ADMIN_EMAIL` | Optional | `admin@relaxtehatta.local` | Initial `ADMIN` account email created by `prisma/seed.ts` |
| `SEED_ADMIN_NAME` | Optional | `Relax Administrator` | Initial `ADMIN` display name |
| `SEED_ADMIN_PASSWORD` | Optional | `ChangeMeAdmin!2026` | Initial `ADMIN` password (change before production!) |
| `SEED_STAFF_EMAIL` | Optional | `staff@relaxtehatta.local` | Initial `STAFF` account email created by `prisma/seed.ts` |
| `SEED_STAFF_NAME` | Optional | `Relax Front Desk Staff` | Initial `STAFF` display name |
| `SEED_STAFF_PASSWORD` | Optional | `ChangeMeStaff!2026` | Initial `STAFF` password (change before production!) |
| `LOCAL_UPLOAD_DIR` | Optional | `./storage/uploads` | Local upload directory when Cloudinary is not configured |
| `CLOUDINARY_CLOUD_NAME` | Optional | `""` | Cloudinary cloud name (enables Cloudinary adapter when all 3 `CLOUDINARY_*` vars are set) |
| `CLOUDINARY_API_KEY` | Optional | `""` | Cloudinary API key |
| `CLOUDINARY_API_SECRET` | Optional | `""` | Cloudinary API secret |
| `CLOUDINARY_FOLDER` | Optional | `relax-hospitality` | Cloudinary target folder |
| `NEXT_PUBLIC_SITE_URL` | Optional | `http://localhost:3000` | Canonical site base URL used in `metadataBase`, `robots.txt`, `sitemap.xml`, and JSON-LD |
| `RATE_LIMIT_FORM_MAX` | Optional | `5` | Max public form submissions per window per IP |
| `RATE_LIMIT_FORM_WINDOW_MS` | Optional | `600000` | Public form rate-limit window in ms (10 minutes) |
| `RATE_LIMIT_LOGIN_MAX` | Optional | `10` | Max admin login attempts per window per IP |
| `RATE_LIMIT_LOGIN_WINDOW_MS` | Optional | `900000` | Admin login rate-limit window in ms (15 minutes) |
| `CHROME_EXECUTABLE_PATH` | Optional | `C:\Program Files\Google\Chrome\Application\chrome.exe` | Optional Chrome binary path for Playwright E2E tests |

---

## 6. Setup & Run Instructions

> **Windows PowerShell Note**: If PowerShell script execution policy blocks `npm.ps1`, use `npm.cmd` and `npx.cmd`.

### Option A: Local Development (Bundled PGlite PostgreSQL + Local Uploads)
No external PostgreSQL or Cloudinary account is required to run locally:

```powershell
# 1. Install dependencies
npm.cmd install

# 2. Create .env from .env.example (and set AUTH_SECRET for production)
Copy-Item .env.example .env

# 3. Generate Prisma Client
npx.cmd prisma generate

# 4. Run migrations & idempotent seed against local PGlite (.pglite-data/)
npm.cmd run db:migrate:local
npm.cmd run db:seed:local

# 5. Start Next.js dev server with local PGlite
npm.cmd run dev:local
```

### Option B: External Managed PostgreSQL + Cloudinary (Production)
1. Provision a PostgreSQL database and set `DATABASE_URL` in `.env` (or deployment environment).
2. Set a strong `AUTH_SECRET` (32+ characters) and production `NEXT_PUBLIC_SITE_URL`.
3. Optionally set `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` (if unset, uploads use `LOCAL_UPLOAD_DIR`, which requires persistent disk storage in production).
4. Set `SEED_ADMIN_PASSWORD` and `SEED_STAFF_PASSWORD` to strong credentials before seeding.
5. Run:
   ```powershell
   npx.cmd prisma generate
   npx.cmd prisma migrate deploy
   npx.cmd tsx prisma/seed.ts
   npm.cmd run build
   npm.cmd run start
   ```

---

## 7. Centralized Image Slots & Future Photography Workflow

All major photography slots are centralized in `src/lib/image-slots.ts` (`11` keys: `hero`, `exterior`, `interiors`, `ac_dining`, `cottage_dining`, `garden_lawn`, `signature_biryani`, `food_categories`, `rooms`, `gallery`, `bar_social`) and rendered via `src/components/ui/SlotImage.tsx`:

- **No Aggressive Global CSS Filters**: Images render with natural colour fidelity (`filter: none`) and locked aspect ratios (`16:9`, `4:3`, `16:10`) so ungraded photographs can be uploaded and colour-graded individually later without altering layout geometry.
- **Zero-Code Replacement**: Upload real photographs in `/admin` under **Gallery & 11 Slots** (or via `POST /api/admin/upload` + `PATCH /api/settings`) to replace `/placeholders/*.svg` without editing code.

---

## 8. Quality & Test Commands

```powershell
npm.cmd run typecheck   # TypeScript compiler check (tsc --noEmit)
npm.cmd run lint        # ESLint check across the repository
npm.cmd run build       # Production Next.js build
npm.cmd run test        # Vitest unit + ephemeral PGlite integration suite
npm.cmd run test:e2e    # Playwright E2E across desktop (1440px), tablet (768px), mobile (375px)
```

---

## 9. Completed Features vs. External Configuration

### Completed & Ready Out-of-the-Box
- Complete 16-model normalized PostgreSQL schema, initial SQL migration (`prisma/migrations/0001_init`), and idempotent R5-compliant seed (`prisma/seed.ts`).
- All 12 API modules + `/api/health` + `/api/uploads/[key]` with Zod validation, sanitization, sliding-window rate limiting, RBAC session auth, and non-auto-confirming enquiry workflows.
- All 9 public pages + `/admin/login` + `/admin` CMS dashboard connected directly to PostgreSQL.
- Local PGlite runner and local file-storage fallback (`./storage/uploads`) so full-stack dev and tests work without external cloud services.

### Requires External Configuration / Business Inputs
- **External PostgreSQL**: Set `DATABASE_URL` to a managed PostgreSQL instance for production hosting.
- **Cloudinary**: Set `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` for CDN image hosting.
- **Production Auth Secret & Credentials**: Set `AUTH_SECRET` and replace default seed admin/staff passwords.
- **Verified Business Data & Real Photographs**: Configure exact Tehatta landmark, phone/WhatsApp numbers, opening hours, Google Maps embed URL, real menu prices, room counts/tariffs, social handles, and upload real photographs via `/admin` (see `VERIFICATION_REPORT.md`).

# HomeServe Server

Backend API for the **HomeServe** home-services booking platform, built with Node.js, Express 5, TypeScript, PostgreSQL, and Prisma ORM.

## Architecture

Feature-oriented modular structure under `src/`:
- `src/config/` — Environment validation (`zod`) and Prisma client singleton.
- `src/middlewares/` — JWT cookie authentication, role authorization, `Origin` verification, 404, and centralized error handling.
- `src/modules/` — `auth`, `users`, `services`, `bookings`, `payments`, and `dashboard` (routes → controller → service → Prisma).
- `src/utils/` — `AppError`, `asyncHandler`, and JWT/cookie helpers.

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env` and fill in your credentials:
   ```bash
   cp .env.example .env
   ```
3. Generate Prisma Client and run migrations (see Migration Steps below):
   ```bash
   npx prisma generate
   npx prisma migrate dev --name init
   ```
4. Start development server:
   ```bash
   npm run dev
   ```

## Environment Variables

See `.env.example` for all required placeholders:
- `NODE_ENV`, `PORT`, `SERVER_URL`, `CLIENT_URL`
- `DATABASE_URL` (PostgreSQL / Neon)
- `JWT_SECRET` (32+ characters in production), `JWT_EXPIRES_IN`
- `GOOGLE_CLIENT_ID`
- `SSLC_STORE_ID`, `SSLC_STORE_PASS`, `SSLC_IS_LIVE`
- `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`

## Prisma Migration & PostgreSQL Constraints

After generating the initial migration (`npx prisma migrate dev --create-only --name init`), append these PostgreSQL constraints to the migration SQL before applying:

```sql
ALTER TABLE "Booking"
ADD CONSTRAINT "booking_end_after_start" CHECK ("endAt" > "startAt");

CREATE EXTENSION IF NOT EXISTS btree_gist;
ALTER TABLE "Booking"
ADD CONSTRAINT "no_overlapping_active_provider_bookings"
EXCLUDE USING gist (
  "providerId" WITH =,
  tstzrange("startAt", "endAt", '[)') WITH &&
)
WHERE ("status" != 'CANCELLED');

CREATE UNIQUE INDEX "one_paid_payment_per_booking"
ON "Payment" ("bookingId")
WHERE ("status" = 'PAID');
```

Then apply with `npx prisma migrate dev` (or `npx prisma migrate deploy` in production).

## API Overview

- `GET /health` — Health check
- `/api/v1/auth` — `POST /register`, `POST /login`, `POST /google`, `POST /logout`, `GET /me`
- `/api/v1/users` — Admin user listing, details, role update, block/unblock; `PATCH /me/avatar` and `DELETE /me/avatar` for customer/provider profile pictures
- `/api/v1/services` — Public discovery (`GET /`, `GET /:id`), provider CRUD (`GET /my`, `POST /`, `PATCH /:id`, `DELETE /:id`), and service image upload/removal (`POST /:id/image`, `DELETE /:id/image`)
- `/api/v1/bookings` — Customer/provider booking creation, listing, cancellation, and status transitions
- `/api/v1/payments` — SSLCommerz initiation, server-side verification callbacks (`success`, `fail`, `cancel`, `ipn`), customer & admin history
- `/api/v1/dashboard` — Role-specific statistics (`/customer`, `/provider`, `/admin`)

## Test Credentials (Placeholders)

Seed or register accounts locally with:
- Customer: `customer@example.com` / `Password123!`
- Provider: `provider@example.com` / `Password123!`
- Admin: `admin@example.com` / `Password123!` (promote role in DB)

## Scripts

- `npm run typecheck` — TypeScript check
- `npm test` — Run unit tests (`tsx --test`)
- `npm run build` — Compile to `dist/`
- `npm start` — Run compiled server

## Deployment (Render + Neon)

1. Provision PostgreSQL on **Neon** and set `DATABASE_URL`.
2. Deploy to **Render** with build command `npm install && npx prisma generate && npm run build` and start command `npm start`.
3. Set all production environment variables (`NODE_ENV=production`, `CLIENT_URL`, `SERVER_URL`, `JWT_SECRET`, `GOOGLE_CLIENT_ID`, `SSLC_*`).

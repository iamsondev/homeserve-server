# HomeServe Server

Backend API for the **HomeServe** home-services booking platform, built with Node.js, Express 5, TypeScript, PostgreSQL (Neon), and Prisma ORM.

## Technology Stack

- **Runtime & Framework**: Node.js, Express 5, TypeScript
- **Database & ORM**: PostgreSQL (Neon) with Prisma 6 (`6.19.3`)
- **Validation & Security**: Zod 4, Helmet, CORS, `bcryptjs`, `jsonwebtoken` (HttpOnly cookies), Origin verification
- **Integrations**: Google OAuth (`google-auth-library`), SSLCommerz Sandbox, Cloudinary (`multer` memory storage, max 4 MB)

## Features

- **Authentication**: Email/password registration and login, Google ID token verification, HttpOnly cookie JWT sessions, and logout.
- **Role-Based Access**:
  - `CUSTOMER`: Browse active services, create/cancel `PENDING` bookings, initiate SSLCommerz payments, view booking/payment history, manage profile avatar, view customer dashboard.
  - `SERVICE_PROVIDER`: Full service CRUD with ownership checks, upload/replace/remove service images (Cloudinary), manage own bookings (`PAID` → `APPROVED` → `COMPLETED` / `CANCELLED`), manage profile avatar, view provider dashboard.
  - `ADMIN`: List/view users, update roles, block/unblock accounts, view all payments, view platform-wide dashboard statistics.
- **Cloudinary Media Uploads**: Backend-mediated image uploads (JPEG, PNG, WebP; max **4 MB**) for service images and user avatars.

## API Overview

Base path: `/api/v1` (plus `GET /health` at root)

- `GET /health` — Health check
- `/api/v1/auth` — `POST /register`, `POST /login`, `POST /google`, `POST /logout`, `GET /me`
- `/api/v1/users` — `GET /`, `GET /:id`, `PATCH /:id/role`, `PATCH /:id/block` (`ADMIN`); `PATCH /me/avatar`, `DELETE /me/avatar` (`CUSTOMER`, `SERVICE_PROVIDER`)
- `/api/v1/services` — `GET /`, `GET /:id` (Public); `GET /my`, `POST /`, `PATCH /:id`, `DELETE /:id`, `POST /:id/image`, `DELETE /:id/image` (`SERVICE_PROVIDER`)
- `/api/v1/bookings` — `POST /`, `GET /my` (`CUSTOMER`); `GET /provider`, `PATCH /:id/status` (`SERVICE_PROVIDER`); `GET /:id`, `PATCH /:id/cancel` (Owner / `ADMIN`)
- `/api/v1/payments` — `POST /initiate`, `GET /my` (`CUSTOMER`); `GET /` (`ADMIN`); `POST /sslcommerz/{success,fail,cancel,ipn}` (Gateway callbacks)
- `/api/v1/dashboard` — `GET /customer`, `GET /provider`, `GET /admin`

## Environment Variables

Copy `.env.example` to `.env` and fill in your values (never commit `.env` or expose secrets):

```env
NODE_ENV=development
PORT=5000
SERVER_URL=http://localhost:5000
CLIENT_URL=http://localhost:3000
DATABASE_URL=postgresql://USER:PASSWORD@HOST:5432/homeserve?sslmode=require
JWT_SECRET=replace_with_a_long_random_secret
JWT_EXPIRES_IN=7d
GOOGLE_CLIENT_ID=your_google_client_id.apps.googleusercontent.com
SSLC_STORE_ID=your_sslcommerz_store_id
SSLC_STORE_PASS=your_sslcommerz_store_password
SSLC_IS_LIVE=false
CLOUDINARY_CLOUD_NAME=your_cloudinary_cloud_name
CLOUDINARY_API_KEY=your_cloudinary_api_key
CLOUDINARY_API_SECRET=your_cloudinary_api_secret
```

## Local Development

```bash
npm install
cp .env.example .env
npm run prisma:generate
npm run prisma:migrate
npm run dev
```

Available scripts in `package.json`:
- `npm run dev` — Start development server (`tsx watch src/server.ts`)
- `npm run typecheck` — Run TypeScript check (`tsc --noEmit`)
- `npm test` — Run unit tests (`tsx --test tests/**/*.test.ts`)
- `npm run build` — Compile TypeScript to `dist/` (`tsc`)
- `npm start` — Run compiled server (`node dist/server.js`)
- `npm run prisma:generate` — Generate Prisma Client
- `npm run prisma:migrate` — Run Prisma dev migrations

## Database Setup (Prisma 6 + Neon PostgreSQL)

1. Provision a PostgreSQL database on **Neon** and set `DATABASE_URL` in `.env`.
2. Migrations in `prisma/migrations/` include:
   - `20261223000001_init` — Core tables (`User`, `Service`, `Booking`, `Payment`) and enums.
   - `20261223000002_booking_payment_constraints` — `CHECK ("endAt" > "startAt")`, `btree_gist` exclusion constraint preventing overlapping active provider bookings, and partial unique index `one_paid_payment_per_booking`.
   - `20261224000001_add_cloudinary_images` — `avatarUrl`/`avatarPublicId` on `User` and `imageUrl`/`imagePublicId` on `Service`.
3. Apply migrations in production with `npx prisma migrate deploy`.
4. Seed demo accounts (after setting `DEMO_*` variables in `.env` pointing to your local or Neon database):
   ```bash
   npm run prisma:seed
   ```
   *(This upserts only the configured `DEMO_*` emails with their respective roles and `bcryptjs` password hashes; it is never run automatically during startup or deployment.)*

## Deployment

Set all environment variables from `.env.example` in your hosting provider (`NODE_ENV=production`, `JWT_SECRET` ≥ 32 chars). Keep `CLOUDINARY_*` and `SSLC_*` credentials exclusively on the backend, and set `CLIENT_URL` to your exact frontend origin (no trailing `/`) for CORS, HttpOnly cookies, and `Origin` validation.

### Option A: Vercel (Serverless)

Uses [api/index.ts](file:///e:/2026/Job_task/Ph/homeserve-server/api/index.ts) (exporting the Express app) and [vercel.json](file:///e:/2026/Job_task/Ph/homeserve-server/vercel.json) (rewriting `/(.*)` to `/api`). `postinstall` runs `prisma generate` automatically.

1. Import `homeserve-server` in **Vercel** with root directory `.`.
2. Configure all required backend environment variables (`SERVER_URL` set to your Vercel backend URL, `CLIENT_URL` set to your frontend URL).
3. Deploy.

### Option B: Render + Neon

1. Provision PostgreSQL on **Neon** and set `DATABASE_URL`.
2. Create a **Render** Web Service with build command `npm install && npm run build` (`postinstall` runs `prisma generate`) and start command `npm start`.
3. Configure all required backend environment variables (`SERVER_URL` set to your Render URL, `CLIENT_URL` set to your frontend URL).

## Project Structure

```text
homeserve-server/
├── api/
│   └── index.ts                 # Vercel serverless entry point
├── prisma/
│   ├── migrations/              # SQL migrations & PostgreSQL constraints
│   └── schema.prisma            # Prisma 6 data model
├── src/
│   ├── config/                  # Env validation (Zod) & Prisma singleton
│   ├── middlewares/             # Auth, upload (4 MB), verifyOrigin, 404, errorHandler
│   ├── modules/                 # auth, users, services, bookings, payments, dashboard
│   ├── types/                   # Express Request type augmentation
│   ├── utils/                   # AppError, asyncHandler, jwt, cloudinary
│   ├── app.ts                   # Express app & /api/v1 route mounting
│   └── server.ts                # Local HTTP server & graceful shutdown
├── tests/                       # Unit tests
├── .env.example
├── package.json
├── tsconfig.json
└── vercel.json
```

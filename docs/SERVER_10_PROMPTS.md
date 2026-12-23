# HomeServe Server --- 10-Prompt Development Plan

Use one prompt at a time. Before each prompt, Antigravity must read
`SHARED_CONTEXT.md` and `SERVER_CONTEXT.md`, inspect the relevant
existing files, and present a plan. It must wait for approval before
editing. It must not execute commands without approval.

## Prompt 01 --- Existing Codebase Audit and Architecture Plan

Audit the current server repository without executing commands or
changing files. Inspect the existing structure, package manifest,
TypeScript configuration, Prisma setup, routes, middleware, and current
implementation. Map the assessment requirements to existing code and
missing work. Propose a simple feature-based architecture, module
boundaries, API contract outline, and implementation sequence. Identify
unresolved decisions. Do not create files or run commands.

## Prompt 02 --- Backend Foundation

After approval, implement only the agreed backend foundation using the
existing repository conventions: Express app setup, TypeScript
configuration where missing, environment configuration/validation,
database client setup, centralized not-found and error handling, and
server entry point. Reuse installed dependencies. Do not install
packages or run commands. List exact files changed and commands the user
may run separately.

## Prompt 03 --- Prisma Data Model

Inspect existing schema and migrations. Propose the minimum relational
models and relationships required for users, services, bookings, and
payments. Consider reviews and provider availability only if required by
the agreed scope. Define role/status enums, ownership relations,
constraints, and useful indexes. Do not run migrations, reset the
database, or generate Prisma artifacts. Present schema changes for
approval before editing.

## Prompt 04 --- Authentication

Implement approved email/password registration and login, secure
password hashing, server-issued JWT, logout/session handling consistent
with the agreed cookie/storage design, and Google login integration.
Validate inputs and handle errors. Do not invent provider credentials or
environment values. Do not run commands. Explain the auth flow and
security decisions.

## Prompt 05 --- Authentication Middleware, Roles, and User Management

Implement JWT verification middleware, role-based authorization,
current-user/profile endpoints, and admin user management including
listing users, changing roles, and blocking/unblocking accounts. Enforce
authorization on the server. Do not rely on frontend-only checks.
Preserve existing auth behavior and do not run commands.

## Prompt 06 --- Service Module

Implement service CRUD and service discovery endpoints. Enforce provider
ownership for create/update/delete. Add server-side search, filters,
sorting, and pagination with validated query parameters. Keep
route/controller/service responsibilities clear. Avoid duplicate query
logic. Do not run commands.

## Prompt 07 --- Booking Module

Implement booking creation and management, provider booking actions,
ownership checks, and approved status transitions. Prevent conflicting
bookings for the same provider and time slot using appropriate
database-safe logic. Define and enforce business rules; do not assume
cancellation/refund policy where not confirmed. Do not run commands or
migrations.

## Prompt 08 --- Payment Module

Integrate the payment provider only after the user confirms the provider
and configuration. Implement payment initiation, server-side
verification, safe handling of success/failure/cancelled states, and
payment history. Never trust a frontend redirect or client-submitted
success flag as proof of payment. Do not fabricate credentials or
transactions. Do not run commands.

## Prompt 09 --- Dashboard and API Completion

Implement customer, service-provider, and admin dashboard endpoints
using real database queries. Add only the statistics and aggregation
required by the agreed UI. Review API consistency, validation,
pagination, authorization, and ownership across modules. Do not use mock
statistics. Do not run commands.

## Prompt 10 --- Review, Tests, Documentation, and Deployment Preparation

Review the server for security, consistency, error handling, missing
requirements, and unnecessary complexity. Add focused tests and API
documentation if approved. Update README and `.env.example` with
placeholders only. Prepare deployment instructions without deploying.
Propose exact Git Bash commands for type-check, lint, tests, Prisma
validation/migration, and build, but do not execute them. Clearly
distinguish implemented, tested, and unverified features.

# HomeServe --- Server Context

Read this file together with `SHARED_CONTEXT.md`.

## Server stack

-   Node.js
-   Express.js
-   TypeScript
-   PostgreSQL
-   Prisma ORM

Do not replace these choices without explicit user approval.

## Server architecture direction

Use a feature-oriented modular structure with clear, modest separation
of responsibilities. A proposed structure is:

``` text
homeserve-server/
├── prisma/
│   ├── schema.prisma
│   └── migrations/
├── src/
│   ├── config/
│   ├── middlewares/
│   ├── modules/
│   │   ├── auth/
│   │   ├── users/
│   │   ├── services/
│   │   ├── bookings/
│   │   ├── payments/
│   │   └── dashboard/
│   ├── utils/
│   ├── types/
│   ├── constants/
│   ├── app.ts
│   └── server.ts
├── tests/
├── .env.example
├── .gitignore
├── package.json
├── tsconfig.json
└── README.md
```

This is a proposed baseline, not permission to restructure an existing
repository blindly. Inspect the actual repository first and adapt only
when justified.

## Module responsibilities

A module may contain only the files it actually needs, commonly: -
`*.routes.ts`: endpoint definitions and middleware composition -
`*.controller.ts`: HTTP request/response handling - `*.service.ts`:
business logic and data operations - `*.validation.ts`: request input
schemas - `*.types.ts`: module-specific types, where useful

Do not create empty or ceremonial files. Do not add a repository layer
by default; use Prisma from services unless a concrete need justifies
another abstraction.

## Server responsibilities

-   Authentication: email/password and Google login, server-issued JWT
-   Authorization: role checks on private operations
-   User management: profile and admin user/role/block management
-   Services: CRUD, listing, search, filtering, sorting, pagination,
    ownership
-   Bookings: create/manage bookings, enforce provider/time conflict
    rules, maintain status transitions
-   Payments: initiate and verify payment server-side; never trust
    frontend-only success state
-   Dashboard: derive statistics from real database data
-   Validation: validate untrusted request data on the server
-   Error handling: consistent error response strategy
-   Security: protect secrets, private APIs, ownership, and payment
    state

## Layering rules

-   Routes should remain thin.
-   Controllers should translate HTTP input/output and call services.
-   Services own business rules and orchestration.
-   Middleware handles cross-cutting concerns such as authentication,
    authorization, validation, and error handling.
-   Prisma schema and migrations define persisted data structure.
-   Avoid putting business logic in routes or duplicating it between
    controllers.

## Database rules

-   Inspect `schema.prisma` and existing migrations before any schema
    change.
-   Preserve existing relations, constraints, and data.
-   Never reset, drop, or destructively migrate a database without
    explicit approval.
-   Do not invent model fields or relations without checking
    requirements and existing code.
-   Consider indexes and constraints for actual query patterns and
    booking conflict protection.
-   Keep migration changes explicit and explain their impact.

## Authentication and security rules

-   Passwords must be securely hashed; never store plaintext passwords.
-   Verify JWTs on the server for protected endpoints.
-   Enforce roles on the server, not only in the UI.
-   Enforce resource ownership on every relevant read/write operation.
-   Validate input on the server even when the client also validates.
-   Keep secrets in environment variables and document required names in
    `.env.example` without real values.
-   Do not weaken cookie, CORS, CSRF, or authentication controls to
    bypass errors.
-   Payment confirmation must rely on server-side verification with the
    selected provider.
-   Do not finalize the JWT cookie/storage or CSRF design until
    explicitly agreed.

## Bash and command policy

The user uses Git Bash. Do not execute terminal commands automatically.
Present commands for user approval/execution. This includes package
installation, Prisma generation, migrations, seeding, tests, lint,
build, server start, and deployment.

## Server completion expectations

A server milestone is not complete merely because files were generated.
State what is implemented and what remains unverified. Suggest focused
commands/checks, but wait for approval before execution.

## Interview explanation

Explain the request lifecycle simply: Client request → Express route →
middleware → controller → service → Prisma/database → response. Adapt
this explanation to the actual implemented code rather than claiming
layers that do not exist.

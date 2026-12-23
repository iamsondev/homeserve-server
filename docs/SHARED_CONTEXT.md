# HomeServe --- Shared Project Context

## Purpose

HomeServe is a home-services booking platform being developed for a Web
Instructor Trainee assessment. The project must be functional,
understandable, maintainable, and demonstrable in an interview and two
teaching videos.

## Agreed project direction

-   Project name: HomeServe
-   Product type: Home services booking platform
-   Development order: Backend first, frontend second
-   Roles: `CUSTOMER`, `SERVICE_PROVIDER`, `ADMIN`
-   Separate client and server repositories
-   Backend: Node.js, Express.js, TypeScript
-   Database: PostgreSQL with Prisma ORM
-   Frontend: Next.js (App Router) with TypeScript
-   Primary shell workflow: Git Bash
-   Backend implementation plan: 10 structured prompts/milestones

## Core assessment requirements

-   Email/password registration and login
-   Google login
-   Server-issued JWT authentication
-   Authentication middleware for private APIs
-   Role-based authorization
-   Separate dashboards and permissions for the three roles
-   Admin can view users, change roles, and block/unblock users
-   Full CRUD on at least two resources
-   Resource ownership checks
-   Server-side search, filtering, sorting, and pagination
-   Client-side and server-side validation
-   Complete browse → details → booking → online payment → database
    confirmation flow
-   Server-side payment verification before confirming payment
-   Booking/payment status lifecycle and protection against conflicting
    bookings
-   User booking/payment history and admin payment visibility
-   Responsive UI with loading, empty, success, and error states
-   Public client/server GitHub repositories, live deployments,
    meaningful commits, and useful READMEs
-   Two Bangla teaching videos (8--12 minutes each) based on a concept
    implemented in the project

## Agent operating policy

1.  Read the relevant project context and inspect relevant existing
    files before changing code.
2.  Treat the existing codebase as the source of truth. Do not assume
    the repository is empty.
3.  Do not rebuild working functionality for a small change.
4.  Reuse existing modules, components, utilities, dependencies, API
    contracts, and conventions where appropriate.
5.  Do not create duplicate implementations or introduce unnecessary
    architecture.
6.  Make the smallest complete change that satisfies the task.
7.  Do not modify unrelated files.
8.  Do not silently change API contracts, database models, environment
    variable names, or security behavior.
9.  Explain major or destructive changes and request approval first.
10. Never claim a feature or test is complete unless it was actually
    verified.

## Execution and token-use policy

The user primarily uses Git Bash and wants to control command execution
to reduce unnecessary agent activity and token consumption.

-   Do not start background tasks, watchers, servers, scheduled jobs,
    autonomous loops, or sub-agents.
-   Do not run terminal commands automatically.
-   Do not run install, migration, seed, build, lint, test, or
    deployment commands without explicit user approval.
-   Do not repeatedly scan the whole repository. Inspect only relevant
    files; perform a broader scan only when necessary and explain why.
-   Do not install or update packages without approval.
-   When a command is needed, show the exact Git Bash command, explain
    its purpose and expected result, and wait for the user to
    run/approve it.
-   File edits explicitly requested by the user are allowed, but do not
    follow them with unapproved commands.
-   Never claim a command was run when it was not run.
-   Keep explanations and reports concise.

Important: These are behavioral instructions, not a guarantee of how
every Antigravity setting works. The user should also configure
Antigravity's terminal/execution approval controls to require approval.

## Code quality principles

-   Prefer simple, readable, well-organized code over clever or overly
    abstract code.
-   Use consistent naming and predictable module boundaries.
-   Use TypeScript meaningfully; avoid unnecessary `any`.
-   Keep business logic out of route definitions and HTTP response
    handling.
-   Avoid duplicated business logic.
-   Create abstractions only when they solve a real repeated or
    complexity problem.
-   Optimize based on actual need; avoid premature optimization.
-   Handle errors consistently and validate untrusted input on the
    server.
-   Preserve security and data integrity.
-   Use comments to explain non-obvious reasoning, not to narrate
    obvious code.
-   Avoid unnecessary dependencies and overengineering.

## Architecture and cross-repository boundaries

-   Keep client and server in separate repositories.
-   Maintain a shared understanding of API contracts, roles, status
    values, and business rules.
-   Client-side work must not independently redefine server API
    contracts.
-   Server-side work must not assume or edit the client implementation.
-   If an API contract changes, explicitly identify the client impact
    and document the coordinated change.
-   Shared project rules belong here; client-only and server-only rules
    belong in their respective context files.

## Interview-readiness requirement

For each important module, provide a concise explanation in simple
Bangla covering: - What the module/file does - Why it exists - How a
request flows through it - Which layer owns the business logic - Which
security/validation rule applies - Why the chosen approach is reasonable

The candidate must be able to explain the code. Prefer straightforward
patterns that can be taught clearly.

## Decisions still requiring explicit confirmation

Do not silently treat these as final until the user confirms them: -
Exact frontend supporting libraries and UI system (e.g. Tailwind,
shadcn/ui, TanStack Query) - Payment provider selection (SSLCommerz
sandbox was proposed) - JWT transport/storage details and any required
CSRF strategy - Exact deployment providers - Final database
entities/fields and optional features such as reviews/availability -
Exact booking state transitions and cancellation/refund rules

## Task workflow

For each task: 1. Understand: inspect only relevant existing code and
context. 2. Plan: state the intended minimal changes and affected files.
3. Ask: request approval for major architecture changes, destructive
operations, or ambiguous business rules. 4. Implement: edit only what is
necessary. 5. Verify: propose checks/commands; execute only with
approval. 6. Report: summarize changed files, behavior, checks actually
performed, and known limitations.

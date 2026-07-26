# TeamFlow Billing System

A SaaS billing module built for the **Salexio Software Engineering Intern Assessment**. The system tracks organization plans, active members, credit usage, optional add-ons, upcoming charges, and finalized invoices.

The implementation prioritizes **correct billing logic, database integrity, clear API contracts, and a usable billing interface**.

## Table of Contents

- [Core Features](#core-features)
- [Screenshots](#screenshots)
- [Architecture](#architecture)
- [Technology Stack](#technology-stack)
- [Project Structure](#project-structure)
- [Prerequisites](#prerequisites)
- [Quick Start](#quick-start)
- [Environment Variables](#environment-variables)
- [Run the Application](#run-the-application)
- [Demo Data](#demo-data)
- [Billing Calculation](#billing-calculation)
- [API Endpoints](#api-endpoints)
- [API Client Generation](#api-client-generation)
- [Database Commands](#database-commands)
- [Quality Checks](#quality-checks)
- [Optional Stretch Goals](#optional-stretch-goals)
- [Documentation](#documentation)
- [Important Design Notes](#important-design-notes)
- [Security](#security)
- [Troubleshooting](#troubleshooting)

## Core Features

- Organization-specific plan and billing-period configuration
- Active and inactive member management
- Idempotent credit-usage recording through unique reference IDs
- Live upcoming-invoice preview
- Transactional invoice generation with normalized line items
- Database-level duplicate protection for usage events and invoices
- Paginated invoice history
- Visible loading, empty, and error states
- Swagger/OpenAPI documentation
- Orval-generated TanStack Query hooks for frontend API access
- Automated tests for the core billing rules

## Screenshots

### Billing overview

![TeamFlow billing overview](https://i.ibb.co.com/ccV70WmH/localhost-3000-settings-billing.png)

### Member management

![TeamFlow member management](https://i.ibb.co.com/nqdYwNyK/image.png)

### Add-ons

![TeamFlow Marketplace add-ons](https://i.ibb.co.com/cS57DDvQ/image.png)


## Architecture

```mermaid
flowchart LR
    USER[Organization Admin]
    WEB[Next.js Frontend]
    CLIENT[Orval API Client]
    API[NestJS REST API]
    SERVICE[Application Services]
    CALC[Billing Calculator]
    DB[(PostgreSQL)]
    JOB[Daily Billing Scheduler]
    MAIL[SMTP or Log Fallback]

    USER --> WEB
    WEB --> CLIENT
    CLIENT --> API
    API --> SERVICE
    SERVICE --> CALC
    SERVICE --> DB
    JOB --> SERVICE
    SERVICE --> MAIL
```

The API dependency direction is:

```text
apps/server
    ↓ Swagger/OpenAPI contract
packages/api-client
    ↓ Generated TanStack Query hooks
apps/web
```

The frontend does not duplicate billing formulas. The backend billing calculator is the source of truth.

## Technology Stack

### Backend

- Node.js 20+
- NestJS
- PostgreSQL
- Knex.js
- Swagger/OpenAPI
- Vitest
- NestJS Scheduler
- Nodemailer

### Frontend

- Next.js App Router
- React
- TypeScript
- TanStack Query
- Tailwind CSS
- Shared shadcn-style components from `packages/ui`

### Tooling

- pnpm workspaces
- Turborepo
- Orval
- ESLint
- Prettier

## Project Structure

```text
.
├── apps
│   ├── server                 # NestJS API, Knex, migrations, seeds, tests
│   └── web                    # Next.js billing interface
├── packages
│   ├── api-client             # Orval-generated fetchers and query hooks
│   ├── ui                     # Shared UI components, including box.tsx
│   ├── eslint-config
│   └── typescript-config
├── docs                       # Design, workflows, decisions, testing notes
├── package.json
├── pnpm-workspace.yaml
└── turbo.json
```

## Prerequisites

Install the following before starting:

- **Node.js 20 or newer**
- **pnpm 10**
- **PostgreSQL 14 or newer**

The project specifies pnpm version `10.33.4`.

```bash
corepack enable
corepack prepare pnpm@10.33.4 --activate
```

## Quick Start

From the repository root:

```bash
pnpm install

cp apps/server/.env.example apps/server/.env
cp apps/web/.env.example apps/web/.env.local

# Create a PostgreSQL database that matches apps/server/.env, or update DATABASE_URL.
pnpm db:migrate
pnpm db:seed

# Required once after a fresh clone because apps/web imports the built package.
pnpm --filter @workspace/api-client build
```

Then start the backend and frontend in separate terminals.

## Environment Variables

### Backend: `apps/server/.env`

```dotenv
DATABASE_URL=postgresql://teamflow:teamflow@localhost:5432/teamflow
PORT=5000
WEB_ORIGIN=http://localhost:3000
BILLING_CRON_ENABLED=true

# Optional SMTP configuration.
# If SMTP_HOST is empty, invoice delivery is logged instead of sent.
SMTP_HOST=
SMTP_PORT=587
SMTP_SECURE=false
SMTP_REQUIRE_TLS=false
SMTP_VERIFY_ON_START=false
SMTP_USER=
SMTP_PASSWORD=
SMTP_FROM=TeamFlow Billing <billing@teamflow.local>
```

### Frontend: `apps/web/.env.local`

```dotenv
NEXT_PUBLIC_API_URL=http://localhost:5000
# Optional. Defaults to config/demo-organization.json.
NEXT_PUBLIC_DEMO_ORGANIZATION_ID=
```

> [!IMPORTANT]
> Never commit real `.env` files, database credentials, or SMTP passwords. Only `.env.example` files should be included in the repository or submitted archive.

## Run the Application

### Terminal 1 — backend

```bash
pnpm --filter server dev
```

### Terminal 2 — frontend

```bash
pnpm --filter web dev
```

Open the following URLs:

| Service | URL |
|---|---|
| Billing page | `http://localhost:3000/settings/billing` |
| Member management | `http://localhost:3000/settings/billing/members` |
| Add-on marketplace | `http://localhost:3000/settings/billing/addons` |
| Swagger UI | `http://localhost:5000/api/docs` |
| OpenAPI JSON | `http://localhost:5000/api/docs-json` |

You may also run the monorepo development command after the API client has been built:

```bash
pnpm dev
```

## Demo Data

The seed creates an **Acme Inc.** organization with the fixed ID from `config/demo-organization.json`:

```text
11111111-1111-4111-8111-111111111111
```

The seeded current-period scenario contains:

- Base price: **$99**
- Included members: **5**
- Active members: **8**
- Extra-member price: **$10**
- Included credits: **10,000**
- Credits used: **14,500**
- Extra-credit price: **$2 per 1,000-credit unit**

The expected core upcoming-invoice result is **$139**, before any paid add-on is installed.

## Billing Calculation

The invoice total is calculated as:

```text
Total = Base price
      + Member overage
      + Credit overage
      + Installed paid add-ons
```

### Member overage

```text
Extra members = max(active members - included members, 0)
Member overage = extra members × price per extra member
```

### Credit overage

```text
Extra credits = max(credits used - included credits, 0)
Credit units = ceil(extra credits / 1,000)
Credit overage = credit units × price per credit unit
```

### Required Acme example

```text
Base price                                  $99
(8 - 5) extra members × $10                 $30
ceil((14,500 - 10,000) / 1,000) × $2        $10
------------------------------------------------
Total                                      $139
```

Monetary arithmetic is performed in cents to avoid floating-point errors.

## API Endpoints

### Members and subscription

```http
GET    /organizations/:organizationId/members
POST   /organizations/:organizationId/members
PATCH  /organizations/:organizationId/members/:memberId/status
POST   /organizations/:organizationId/subscription/cancel
```

### Credit usage and billing

```http
POST   /organizations/:organizationId/credit-usage
GET    /organizations/:organizationId/billing/upcoming-invoice
GET    /organizations/:organizationId/invoices?page=1&limit=10
POST   /organizations/:organizationId/invoices/generate?targetPeriod=2026-07
```

### Add-on marketplace

```http
GET    /addons
GET    /organizations/:organizationId/addons
POST   /organizations/:organizationId/addons
DELETE /organizations/:organizationId/addons/:addonId
```

Complete request and response schemas are available through Swagger UI.

## API Client Generation

`apps/web` consumes the generated client from `packages/api-client`; it does not maintain hand-written API request types.

To regenerate the client after changing a backend API contract:

1. Start the backend so OpenAPI JSON is available.
2. Run:

```bash
pnpm api:generate
pnpm --filter @workspace/api-client build
```

The generation pipeline:

1. Reads the NestJS OpenAPI document.
2. Applies the OpenAPI transformer.
3. Generates tag-split fetch functions and TanStack Query hooks.
4. Generates schema examples.
5. Runs the defensive envelope-type pass.
6. Creates the module barrel and formats the result.

## Database Commands

```bash
# Apply migrations
pnpm db:migrate

# Seed the Acme demonstration data
pnpm db:seed

# Roll back the latest migration batch
pnpm db:rollback
```

## Quality Checks

Run all checks from the repository root:

```bash
pnpm typecheck
pnpm lint
pnpm test
pnpm build
```

The required test coverage includes:

- Extra-member charge calculation
- Credit overage with upward rounding
- Complete Acme invoice total
- Duplicate credit-reference rejection
- Duplicate invoice-period rejection

Additional tests cover money precision, add-ons, invoice items, pagination, member status changes, subscription cancellation, validation, and scheduler behavior.


## Optional Stretch Goals

The repository also includes:

- Free and paid add-on marketplace
- Daily invoice scheduler with overlap protection
- Missed-period catch-up
- SMTP invoice delivery with log-only fallback
- Member status updates
- Subscription cancellation
- Normalized `invoice_items`
- Paginated invoice history

Core billing correctness should be verified before evaluating optional features.

## Documentation

Start with the documentation index:

- [Documentation Home](docs/README.md)
- [System Overview](docs/01-System-Overview.md)
- [Billing Rules](docs/02-Billing-Rules.md)
- [Architecture](docs/03-Architecture.md)
- [Database Design](docs/04-Database-Design.md)
- [API and Workflows](docs/05-API-and-Workflows.md)
- [Assumptions and Decisions](docs/06-Assumptions-and-Decisions.md)
- [Testing and Definition of Done](docs/07-Testing-and-Definition-of-Done.md)

## Important Design Notes

- Only members with current status `active` are counted for invoice calculation.
- Credit usage is selected by billing-period timestamps.
- Duplicate usage is prevented by `UNIQUE (organization_id, reference_id)`.
- Duplicate invoices are prevented by a unique organization-and-period constraint.
- Upcoming invoices are live previews and are not persisted.
- Generated invoices are stored as historical records with normalized line items.
- Invoice header and line-item writes occur in one database transaction.
- The manual generation endpoint finalizes the requested period but does not automatically advance the organization period.
- The daily scheduler advances through completed periods as part of its catch-up workflow.
- Member and add-on proration are outside the assessment scope.

See [Assumptions and Decisions](docs/06-Assumptions-and-Decisions.md) for the rationale and production limitations.

## Security

Before sharing or submitting the repository:

- Remove `apps/server/.env` and `apps/web/.env.local` from the archive.
- Rotate any credential that was previously committed or shared.
- Confirm `.gitignore` excludes environment files.
- Search the archive for database URLs, SMTP passwords, tokens, and private keys.
- Keep only sanitized `.env.example` files.

Example checks:

```bash
find . -name '.env' -o -name '.env.local'
grep -R "postgresql://" . --exclude='*.example' --exclude-dir=node_modules --exclude-dir=.git
```

## Troubleshooting

### The web app cannot resolve `@workspace/api-client`

Build the generated package once:

```bash
pnpm --filter @workspace/api-client build
```

Then restart the web development server.

### The API cannot connect to PostgreSQL

Check that PostgreSQL is running and that `DATABASE_URL` in `apps/server/.env` points to an existing database.

Expected local URL:

```text
postgresql://teamflow:teamflow@localhost:5432/teamflow
```

### The billing page shows an API error

Confirm that:

- The backend is running on port `5000`.
- `NEXT_PUBLIC_API_URL` is `http://localhost:5000`.
- `WEB_ORIGIN` is `http://localhost:3000`.
- Migrations and seed data have been applied.

### The Acme preview is not $139

Check whether a paid add-on is installed. The required `$139` acceptance value excludes paid add-ons.

---

Built as a correctness-first implementation of the Salexio Software Engineering Intern Assessment.

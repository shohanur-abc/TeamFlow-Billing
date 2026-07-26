[← Documentation Home](./README.md)

# Architecture

## 1. Architecture goals

The design prioritizes:

- one backend source of truth for billing calculations;
- database-enforced integrity;
- generated, type-safe frontend API integration;
- testable pure business logic;
- clear separation between HTTP, services, repositories, and calculation code.

## 2. High-level architecture

```mermaid
flowchart LR
    USER[Organization administrator]
    WEB[Next.js billing UI]
    CLIENT[Orval-generated API client]
    API[NestJS controllers]
    SERVICE[Application services]
    CALC[Pure billing calculator]
    REPO[Knex repositories]
    DB[(PostgreSQL)]
    CRON[Daily billing scheduler]
    MAIL[SMTP or log fallback]

    USER --> WEB
    WEB --> CLIENT
    CLIENT --> API
    API --> SERVICE
    SERVICE --> CALC
    SERVICE --> REPO
    REPO --> DB
    CRON --> SERVICE
    SERVICE --> MAIL
```

## 3. Monorepo dependency direction

```text
apps/server
    ↓ Swagger/OpenAPI contract
packages/api-client
    ↓ generated fetch functions and TanStack Query hooks
apps/web
```

> [!IMPORTANT]
> Frontend components must not duplicate the billing formula. The server remains the calculation source of truth.

## 4. Backend responsibilities

### Controllers

- Define routes.
- Validate UUID path parameters.
- Bind and validate request contracts.
- Expose Swagger metadata.
- Delegate to services.

### Services

- Coordinate business workflows.
- Load the organization and related data.
- Detect application-level conflicts.
- Call the billing calculator.
- Control invoice transactions.
- Map domain results to response contracts.

### Calculator

The calculator accepts plan, usage, and optional add-on inputs. It has no dependency on NestJS, HTTP, Knex, or PostgreSQL, making it suitable for focused unit tests.

### Repositories

Repositories contain Knex queries for organizations, members, credit usage, invoices, invoice items, add-ons, and organization add-ons.

### Exception filters

- `http-exception.filter.ts` standardizes known HTTP errors.
- `knex-exception.filter.ts` translates database constraint failures into meaningful API errors.

## 5. Frontend responsibilities

- Render billing overview, member management, and add-on pages.
- Use generated TanStack Query hooks.
- Provide placeholder, error, empty, and success states.
- Trigger mutations and invalidate relevant queries.
- Display backend-calculated values without recreating the formula.

## 6. API client generation

```mermaid
flowchart TD
    SWAGGER[NestJS OpenAPI JSON]
    TRANSFORM[OpenAPI transformer]
    ORVAL[Orval generation]
    EXAMPLES[Generated examples]
    MODULES[Generated API modules]
    WEB[Next.js application]

    SWAGGER --> TRANSFORM --> ORVAL --> MODULES --> WEB
    ORVAL --> EXAMPLES
```

The custom fetcher unwraps the API envelope and centralizes HTTP behavior.

## 7. Database responsibilities

PostgreSQL is the final integrity boundary for:

- foreign keys;
- valid status values;
- positive usage;
- non-negative prices;
- unique usage reference IDs per organization;
- unique invoices per organization and billing period.

## 8. Scheduler behavior

The daily scheduler runs at `00:05 UTC` when enabled. It:

1. finds active subscriptions whose billing period ended before today;
2. generates every missed invoice up to a safety limit;
3. advances the billing period after successful scheduled generation;
4. prevents overlapping scheduler executions.

## 9. Email behavior

Invoice email delivery runs after the database transaction commits. Email failure is logged and does not roll back a successfully saved invoice.

## 10. Manual versus scheduled generation

| Flow | Generates invoice | Advances current period |
|---|---:|---:|
| Manual endpoint | Yes | No |
| Daily scheduler | Yes | Yes |

This difference is intentional in the current code and is documented as a decision and limitation.

---

**Previous:** [Billing Rules](./02-Billing-Rules.md)  
**Next:** [Database Design](./04-Database-Design.md)  
**Home:** [Documentation Index](./README.md)

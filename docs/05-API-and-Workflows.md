[← Documentation Home](./README.md)

# API and Workflows

## 1. API principles

- REST routes are scoped by `organizationId`.
- Path UUIDs and request bodies are validated.
- Duplicate operations return conflicts instead of silent success.
- Controllers delegate business work to services.
- Responses use explicit Request/Response contract names.

## 2. Main endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/organizations/:organizationId/members` | List organization members |
| `POST` | `/organizations/:organizationId/members` | Create a member |
| `PATCH` | `/organizations/:organizationId/members/:memberId/status` | Update active/inactive status |
| `POST` | `/organizations/:organizationId/credit-usage` | Record one idempotent usage event |
| `GET` | `/organizations/:organizationId/billing/upcoming-invoice` | Calculate live preview |
| `GET` | `/organizations/:organizationId/invoices?page=1&limit=10` | List invoice history |
| `POST` | `/organizations/:organizationId/invoices/generate` | Manually generate an invoice |
| `POST` | `/organizations/:organizationId/subscription/cancel` | Cancel subscription |
| `GET` | `/addons` | List available add-ons |
| `GET` | `/organizations/:organizationId/addons` | List installed add-ons |
| `POST` | `/organizations/:organizationId/addons` | Install an add-on |
| `DELETE` | `/organizations/:organizationId/addons/:addonId` | Uninstall an add-on |

## 3. Member workflow

```mermaid
sequenceDiagram
    participant UI as Web UI
    participant API as Organizations API
    participant DB as PostgreSQL

    UI->>API: POST member
    API->>API: Validate UUID, email, status
    API->>DB: Verify organization
    API->>DB: Insert member

    alt Duplicate organization email
        DB-->>API: Unique violation
        API-->>UI: 409 Conflict
    else Created
        DB-->>API: Member row
        API-->>UI: 201 response
    end
```

Status updates change the current member snapshot. Billing counts only rows whose status is `active` at calculation time.

## 4. Credit usage workflow

Example request:

```json
{
  "amount": 500,
  "source": "ai-summary",
  "referenceId": "usage-123"
}
```

```mermaid
sequenceDiagram
    participant FEATURE as TeamFlow feature
    participant API as Credit Usage API
    participant DB as PostgreSQL

    FEATURE->>API: amount, source, referenceId
    API->>API: Validate positive integer amount
    API->>DB: Insert event

    alt Duplicate organization and referenceId
        DB-->>API: Unique violation
        API-->>FEATURE: 409 Conflict
    else New event
        DB-->>API: Saved row
        API-->>FEATURE: 201 Created
    end
```

## 5. Upcoming invoice workflow

The preview endpoint does not write an invoice.

```mermaid
flowchart TD
    A[Load organization]
    B[Read current billing dates]
    C[Count current active members]
    D[Sum period credit events]
    E[Load currently installed add-ons]
    F[Run pure calculator]
    G[Return plan, usage, breakdown, total]

    A --> B --> C --> D --> E --> F --> G
```

## 6. Manual invoice generation

The manual endpoint generates either the organization's configured period or an optional anchored `targetPeriod=YYYY-MM`.

```mermaid
sequenceDiagram
    participant CLIENT as Client
    participant SERVICE as Invoice Service
    participant DB as PostgreSQL
    participant CALC as Calculator
    participant MAIL as Mail Service

    CLIENT->>SERVICE: Generate invoice
    SERVICE->>DB: Begin transaction
    SERVICE->>DB: Load organization and period
    SERVICE->>DB: Check existing invoice

    alt Existing invoice
        SERVICE->>DB: Rollback
        SERVICE-->>CLIENT: 409 Conflict
    else New invoice
        SERVICE->>DB: Count active members and sum credits
        SERVICE->>DB: Load installed add-ons
        SERVICE->>CALC: Calculate charges
        CALC-->>SERVICE: Breakdown and total
        SERVICE->>DB: Insert invoice and items
        SERVICE->>DB: Commit
        SERVICE->>MAIL: Send or log invoice
        SERVICE-->>CLIENT: Created invoice
    end
```

> [!NOTE]
> Manual generation does not advance the organization's stored billing period in the current implementation.

## 7. Scheduled generation

The scheduler runs daily at `00:05 UTC` when enabled.

```mermaid
flowchart TD
    A[Scheduler starts]
    B{Another run active?}
    C[Skip overlapping run]
    D[Find active organizations with ended periods]
    E[Generate invoice with advance flag]
    F[Advance billing period]
    G{More missed periods?}
    H[Finish]

    A --> B
    B -->|Yes| C
    B -->|No| D --> E --> F --> G
    G -->|Yes| E
    G -->|No| H
```

If the invoice already exists for the due period, the scheduler advances that unchanged period and continues catch-up processing.

## 8. Invoice history

The history endpoint:

1. verifies the organization;
2. counts invoices;
3. loads one page ordered by period start descending;
4. loads matching line items;
5. returns pagination metadata.

## 9. Add-on workflow

Installing an add-on verifies the organization and active catalogue entry, then inserts a composite organization/add-on record. Duplicate installation returns `409 Conflict`. Uninstall removes the current installation.

The invoice calculator bills add-ons that are installed at calculation time.

## 10. Frontend query workflow

```mermaid
sequenceDiagram
    participant USER as User
    participant WEB as Next.js page
    participant QUERY as TanStack Query
    participant API as NestJS API

    USER->>WEB: Open billing page
    WEB->>QUERY: Request preview and history
    WEB-->>USER: Show placeholders
    QUERY->>API: HTTP requests

    alt Success
        API-->>QUERY: Billing data
        QUERY-->>WEB: Cache and render
        WEB-->>USER: Show billing dashboard
    else Failure
        API-->>QUERY: Error
        WEB-->>USER: Show retry state
    end
```

## 11. Error behavior

| Status | Example |
|---|---|
| `400` | Invalid UUID/body, invalid period, non-positive credit |
| `404` | Organization, member, add-on, or installation not found |
| `409` | Duplicate usage, member email, add-on install, invoice period, or repeated cancellation |
| `500` | Unexpected server or database error |

## 12. Loading-state note

The current reusable `Box` marks both placeholder loading and background `isFetching` as streaming. Therefore, returning to a stale cached page can show a full pulse state during background refetch. A production UX should reserve the full placeholder state for initial/placeholder loading and use a smaller indicator for background refresh.

---

**Previous:** [Database Design](./04-Database-Design.md)  
**Next:** [Assumptions and Decisions](./06-Assumptions-and-Decisions.md)  
**Home:** [Documentation Index](./README.md)

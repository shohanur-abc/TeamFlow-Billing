[← Documentation Home](./README.md)

# Database Design

## 1. Design goals

The schema must make invalid or duplicate billing data difficult to store, even if application code contains a bug or concurrent requests arrive at the same time.

## 2. Tables

### Required tables

| Table | Purpose |
|---|---|
| `organizations` | Customer identity, pricing configuration, billing dates, subscription state |
| `organization_members` | Team members and active/inactive status |
| `credit_usage` | Timestamped usage events with idempotency reference IDs |
| `invoices` | Finalized invoice header |

### Extended tables

| Table | Purpose |
|---|---|
| `invoice_items` | Normalized invoice charge breakdown |
| `addons` | Marketplace catalogue |
| `organization_addons` | Installed add-ons per organization |

## 3. Entity relationships

```mermaid
erDiagram
    ORGANIZATIONS ||--o{ ORGANIZATION_MEMBERS : has
    ORGANIZATIONS ||--o{ CREDIT_USAGE : records
    ORGANIZATIONS ||--o{ INVOICES : receives
    INVOICES ||--|{ INVOICE_ITEMS : contains
    ORGANIZATIONS ||--o{ ORGANIZATION_ADDONS : installs
    ADDONS ||--o{ ORGANIZATION_ADDONS : selected_by

    ORGANIZATIONS {
        uuid id PK
        string name
        string billing_email
        decimal base_price
        int included_members
        decimal price_per_extra_member
        int included_credits
        decimal price_per_extra_credit_unit
        date billing_period_start
        date billing_period_end
        string subscription_status
    }

    ORGANIZATION_MEMBERS {
        uuid id PK
        uuid organization_id FK
        string name
        string email
        string status
    }

    CREDIT_USAGE {
        uuid id PK
        uuid organization_id FK
        int amount
        string source
        string reference_id
        timestamp event_timestamp
    }

    INVOICES {
        uuid id PK
        uuid organization_id FK
        date billing_period_start
        date billing_period_end
        decimal subtotal
        decimal total
        string currency
        timestamp issued_at
        timestamp due_at
    }

    INVOICE_ITEMS {
        uuid id PK
        uuid invoice_id FK
        string type
        string description
        int quantity
        decimal unit_amount
        decimal amount
        json metadata
    }
```

## 4. Critical uniqueness rules

### Credit usage idempotency

```text
UNIQUE (organization_id, reference_id)
```

This allows two different organizations to use the same external reference, while preventing the same organization's event from being counted twice.

### Invoice idempotency

```text
UNIQUE (
    organization_id,
    billing_period_start,
    billing_period_end
)
```

This is the concurrency-safe protection against double invoicing.

> [!IMPORTANT]
> Application-level checks provide clearer error messages, but database constraints remain the final source of truth.

## 5. Other constraints

- Credit amount must be greater than zero.
- Pricing and included allowances cannot be negative.
- Billing-period end cannot precede billing-period start.
- Member status is limited to `active` or `inactive`.
- Subscription status is limited to supported states.
- Member email is unique within an organization.
- Organization add-on installation uses a composite primary key.
- Invoice item type is limited to supported charge categories.

## 6. Foreign-key behavior

Child records are organization-scoped. Deletion behavior is defined through foreign keys so that dependent records cannot silently point to missing parents.

## 7. Invoice transaction boundary

Invoice creation and item insertion occur inside one transaction:

```mermaid
flowchart TD
    START[Begin transaction]
    HEADER[Insert invoice]
    ITEMS[Insert invoice items]
    OK{All writes succeed?}
    COMMIT[Commit]
    ROLLBACK[Rollback]

    START --> HEADER --> ITEMS --> OK
    OK -->|Yes| COMMIT
    OK -->|No| ROLLBACK
```

Email delivery is outside the transaction.

## 8. Historical snapshot

The invoice header and normalized items preserve the charge result at generation time. Later member, usage, plan, or add-on changes do not recalculate an existing invoice automatically.

## 9. Current-state limitations

- Member status history is not stored.
- Add-on uninstall history is not retained after deletion from `organization_addons`.
- The schema therefore supports snapshot billing, not accurate time-based proration.

---

**Previous:** [Architecture](./03-Architecture.md)  
**Next:** [API and Workflows](./05-API-and-Workflows.md)  
**Home:** [Documentation Index](./README.md)

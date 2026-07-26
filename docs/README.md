# TeamFlow Billing — Design Documentation

This folder is the GitHub-first design package for the TeamFlow SaaS billing assessment. It explains the business rules, architecture, database model, API workflows, assumptions, and verification plan implemented in the project.

> [!TIP]
> Read the documents in numeric order. The same files also work in Obsidian because they use standard Markdown links and GitHub-compatible Mermaid diagrams.

## Reading order

1. [System Overview](./01-System-Overview.md)
2. [Billing Rules](./02-Billing-Rules.md)
3. [Architecture](./03-Architecture.md)
4. [Database Design](./04-Database-Design.md)
5. [API and Workflows](./05-API-and-Workflows.md)
6. [Assumptions and Decisions](./06-Assumptions-and-Decisions.md)
7. [Testing and Definition of Done](./07-Testing-and-Definition-of-Done.md)

## Core workflow

```mermaid
flowchart LR
    PLAN[Organization plan]
    MEMBERS[Active members]
    USAGE[Credit usage events]
    ADDONS[Installed add-ons]
    PREVIEW[Upcoming invoice preview]
    FINAL[Finalized invoice]
    HISTORY[Invoice history]

    PLAN --> PREVIEW
    MEMBERS --> PREVIEW
    USAGE --> PREVIEW
    ADDONS --> PREVIEW
    PREVIEW --> FINAL
    FINAL --> HISTORY
```

## Reference acceptance case

The assessment's Acme example must produce:

| Charge | Amount |
|---|---:|
| Base price | $99 |
| Member overage | $30 |
| Credit overage | $10 |
| **Total** | **$139** |

> [!IMPORTANT]
> The optional add-on feature can increase the total beyond $139. The $139 result is the mandatory core calculation without paid add-ons.

## Current implementation summary

- NestJS REST API with Swagger/OpenAPI.
- PostgreSQL accessed through Knex.js.
- Database-level duplicate protection for credit usage and invoices.
- Pure billing calculator using cent-based money arithmetic.
- Next.js billing UI using Orval-generated TanStack Query hooks.
- Manual invoice generation and daily scheduled generation.
- Optional add-on marketplace, invoice items, pagination, SMTP adapter, member status update, and subscription cancellation.

## Document status

These files describe the current submitted code. Runtime commands, migrations, tests, and screenshots must still be verified in the final submission environment; code presence alone is not proof that a command passes.

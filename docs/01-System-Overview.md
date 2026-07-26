[← Documentation Home](./README.md)

# System Overview

## 1. Purpose

TeamFlow is a Slack-like SaaS product used by organizations. The billing module tracks each organization's plan, members, credit usage, optional add-ons, and invoices.

The core objective is:

> Calculate a clear and repeatable bill for one organization and one billing period, then store the finalized result as an invoice.

## 2. Main actors

### Organization administrator

The organization administrator represents the customer. This user can view the current plan, manage members, inspect usage, view the upcoming invoice, manage optional add-ons, and read invoice history.

### TeamFlow billing system

The system records usage, calculates charges, prevents duplicates, finalizes invoices, stores historical line items, and can run scheduled invoice generation.

### System administrator

A system administrator may monitor failures or manually trigger an invoice. In a production workflow, invoice generation should normally be automated rather than controlled by the customer.

## 3. Core concepts

### Organization

A customer company. Every member, credit event, installed add-on, and invoice belongs to one organization.

### Plan

The organization's pricing configuration:

- base price;
- included members;
- price per extra member;
- included credits;
- price per extra 1,000-credit unit.

### Billing period

A date range for one billing cycle, for example 12 July through 11 August.

### Credit usage

A timestamped event representing consumed billable resources. Each event has a positive amount, source, and unique reference ID within an organization.

### Upcoming invoice

A live preview. It calculates what the current billing period would cost now, but it does not create a permanent invoice.

### Finalized invoice

A saved historical bill for one billing period. It contains the period, total, currency, due date, and normalized line items.

## 4. Core functionality

```mermaid
flowchart TD
    A[Organization and plan exist]
    B[Members are added or updated]
    C[Credit usage events are recorded]
    D[Upcoming invoice is calculated]
    E[Invoice is generated]
    F[Invoice and line items are stored]
    G[Invoice appears in history]

    A --> B --> C --> D --> E --> F --> G
```

The required system behavior is:

1. Track organization pricing.
2. Track active and inactive members.
3. Record positive credit usage events.
4. Reject duplicate reference IDs within the same organization.
5. Calculate the current upcoming invoice.
6. Generate one invoice per organization and billing period.
7. Store a readable charge breakdown.
8. Display billing information through the frontend.
9. Prove the calculation with automated tests.

## 5. Invoice versus payment

An invoice is not a payment.

```mermaid
flowchart LR
    USAGE[Usage occurs]
    INVOICE[Invoice states the amount owed]
    PAYMENT[Customer pays]
    RECEIPT[Receipt confirms payment]

    USAGE --> INVOICE --> PAYMENT --> RECEIPT
```

This assessment stops at invoice generation and display. Payment processing and receipts are outside the core scope.

## 6. Core scope

- Required database schema and migrations.
- Member list and creation.
- Positive, idempotent credit usage.
- Upcoming invoice preview.
- Invoice history.
- Manual or scheduled invoice generation.
- Loading and error states in the billing UI.
- Calculation and duplicate-protection tests.
- Setup documentation.

## 7. Optional implemented scope

- Member active/inactive update.
- Subscription cancellation.
- Add-on marketplace.
- Normalized `invoice_items`.
- Invoice pagination.
- Daily cron scheduler.
- SMTP delivery with log-only fallback.

## 8. Out of scope

- Real payment gateway.
- Tax calculation.
- Refunds and credit notes.
- Multi-currency conversion.
- PDF invoice generation.
- Seat-day or add-on proration.
- Full authentication and organization authorization.
- Editable finalized invoices.

> [!NOTE]
> Some out-of-scope items are listed as production improvements in [Assumptions and Decisions](./06-Assumptions-and-Decisions.md).

---

**Previous:** [Documentation Home](./README.md)  
**Next:** [Billing Rules](./02-Billing-Rules.md)  
**Home:** [Documentation Index](./README.md)

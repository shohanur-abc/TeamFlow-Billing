[← Documentation Home](./README.md)

# Assumptions and Decisions

This document records interpretations made where the assessment does not define a complete business policy. Each decision must remain consistent with code and tests.

## ADR-001: Active member calculation

### Context

The requirement says only active members are billable, but it does not define historical seat tracking or proration.

### Decision

Count members whose current database status is `active` when the preview or final invoice is calculated.

### Reason

The required schema stores current status and this interpretation is deterministic, simple, and testable.

### Limitation

A member active for part of the month is not prorated. Changing status before generation changes the billable snapshot.

### Production consideration

Store activation/deactivation history or billable seat-day events.

## ADR-002: Credit usage model

### Decision

Store immutable positive usage events and sum events whose timestamps fall inside the billing period.

### Reason

Event-based data supports idempotency, historical queries, and exact period filtering.

### Limitation

There is no public correction endpoint. Production corrections should use compensating events or an audited adjustment workflow.

## ADR-003: Billing-period boundaries

### Decision

Use UTC, inclusive period start, and exclusive next-day end.

```text
periodStart <= eventTimestamp < dayAfter(periodEnd)
```

### Reason

Adjacent periods cannot overlap or double-count one boundary event.

### Limitation

Organization-specific time zones are not supported.

## ADR-004: Upcoming invoice

### Decision

The upcoming endpoint is a live calculation only and does not save an invoice.

### Reason

It is a preview of current usage, not a financial record.

## ADR-005: Finalized invoice immutability

### Decision

A generated invoice is a historical snapshot. Later changes do not automatically recalculate it.

### Reason

A finalized bill must remain explainable and auditable.

### Limitation

Void, credit-note, refund, and amendment workflows are outside scope.

## ADR-006: Add-on billing

### Context

The stretch requirement does not define mid-period proration.

### Decision

Bill each add-on installed at calculation time at its full configured monthly price.

### Reason

It matches the current schema and is easy to explain and test.

### Limitation

An add-on used and uninstalled before invoice generation is not billed by the current snapshot model.

### Production consideration

Keep `effective_from` and `effective_until` history and define a proration policy.

## ADR-007: Manual period advancement

### Decision

Manual invoice generation does not advance the organization's current billing period.

### Reason

The current controller calls the service without the `advanceCurrentPeriod` flag. This preserves manual generation as an explicit period operation.

### Limitation

Repeated manual generation for the same period returns `409 Conflict`, and another process must move the billing dates forward.

## ADR-008: Scheduled period advancement

### Decision

Scheduled generation advances the current period after a successful invoice and catches up missed periods.

### Reason

The scheduler must continue billing without manual date maintenance.

### Limitation

Manual and scheduled behavior differ and must be explained to operators.

## ADR-009: Subscription cancellation

### Decision

Cancellation immediately changes `subscription_status` to `canceled` and records `canceled_at`. The scheduler only selects active subscriptions.

### Limitation

The code does not define refund, immediate access termination, or end-of-period entitlement rules.

## ADR-010: Email failure

### Decision

Commit the invoice first; attempt email afterward. Log delivery failure without rolling back the invoice.

### Reason

A communication failure must not destroy a valid financial record.

## ADR-011: Currency

### Decision

Use USD for generated invoices and keep all line items in one currency.

### Limitation

Currency configuration and conversion are outside scope.

## ADR-012: Authentication and authorization

### Decision

Core routes are organization-ID scoped, but complete identity and role enforcement are outside the assessment implementation.

### Production consideration

A production service must derive organization access from authenticated identity and prevent cross-organization data access.

## ADR-013: Background query refresh

### Decision

TanStack Query may refetch stale cached data when a page remounts. Cached data should remain visible during background refresh.

### Current limitation

The current `Box` component treats `isFetching` as a full streaming state, so a stale remount can display loading pulses. The recommended change is to use placeholder/initial loading for the full state and a small refresh indicator for background fetching.

## Decision standard

When a requirement is ambiguous, the chosen interpretation should be:

1. consistent with every explicit requirement;
2. supported by the worked example;
3. reasonable for the business domain;
4. as simple as the assessment permits;
5. documented with limitations;
6. implemented and tested consistently.

---

**Previous:** [API and Workflows](./05-API-and-Workflows.md)  
**Next:** [Testing and Definition of Done](./07-Testing-and-Definition-of-Done.md)  
**Home:** [Documentation Index](./README.md)

[← Documentation Home](./README.md)

# Testing and Definition of Done

## 1. Verification principle

> [!IMPORTANT]
> A file existing in the repository is not the same as a passing runtime verification. Final submission evidence should include successful migration, test, typecheck, lint, build, API, and browser checks.

## 2. Required billing tests

- Extra-member charge.
- No charge when active members are within the allowance.
- Credit overage with upward rounding.
- Exact 1,000-credit unit handling.
- Complete Acme `$139` result.
- Negative usage rejection.
- Duplicate credit reference rejection.
- Duplicate invoice-period rejection.

## 3. Extended tests present in the implementation

- Add-on amounts.
- Money precision.
- Normalized invoice items.
- Pagination.
- Member status update.
- Subscription cancellation.
- Duplicate add-on installation.
- Scheduler feature flag and overlap-related behavior.
- Email content and fallback behavior.

## 4. Acme acceptance case

```text
Plan:
  base price = $99
  included members = 5
  extra member price = $10
  included credits = 10,000
  credit unit price = $2

Usage:
  active members = 8
  credits used = 14,500

Expected:
  base = $99
  member overage = $30
  credit overage = $10
  total = $139
```

## 5. Phase-by-phase Definition of Done

### Phase 1 — Solution design

- Billing rule is explained.
- Components and connections are documented.
- Assumptions are listed with reasons and limitations.
- GitHub-compatible diagrams render.

### Phase 2 — Database design

- Migration creates all required tables.
- Unique usage and invoice rules are database-enforced.
- ER diagram and schema summary are present.
- Migration runs successfully on PostgreSQL.

### Phase 3 — API

- Required endpoints return meaningful JSON.
- Request validation is visible.
- Duplicate usage returns a clear conflict.
- Upcoming Acme preview matches the core calculation.

### Phase 4 — Invoice generation

- Invoice and items are saved transactionally.
- Duplicate period generation is rejected.
- Manual endpoint works.
- Scheduler behavior is documented and verified if enabled.

### Phase 5 — Frontend

- `/settings/billing` loads real API data.
- Plan, period, usage, preview, and history are visible.
- Initial loading and error states are visible.
- Background refresh does not unnecessarily replace cached content with a full loading state.

### Phase 6 — Tests

- Required tests pass.
- The Acme result is exactly `$139` before optional paid add-ons.
- Duplicate protection is verified against the database or realistic repository behavior.

### Phase 7 — README

- Setup and environment variables are complete.
- Migration and seed commands are documented.
- Billing rules are summarized.
- Real runtime screenshots are included.
- No live credential is present in the archive.

## 6. Recommended verification commands

```bash
pnpm install
pnpm --filter @workspace/api-client build

# Start PostgreSQL and confirm DATABASE_URL points to an existing database.
pnpm db:migrate
pnpm db:seed

pnpm test
pnpm typecheck
pnpm lint
pnpm build
```

Run the applications:

```bash
pnpm --filter server dev
pnpm --filter web dev
```

Verify:

- Billing UI: `http://localhost:3000/settings/billing`
- Swagger UI: `http://localhost:5000/api/docs`
- OpenAPI JSON: `http://localhost:5000/api/docs-json`

## 7. Manual acceptance checklist

- [ ] Acme preview shows the core `$139` result when paid add-ons are excluded.
- [ ] Duplicate credit reference returns `409`.
- [ ] Duplicate invoice period returns `409`.
- [ ] Active/inactive status changes update the next preview.
- [ ] Credit events outside the billing range are excluded.
- [ ] Invoice items equal the invoice total.
- [ ] Manual generation leaves the stored billing period unchanged.
- [ ] Scheduled generation advances an ended period.
- [ ] Invoice history pagination works.
- [ ] Loading, empty, error, and success states are visible.
- [ ] Real screenshots replace reference-only renders.
- [ ] `.env` and live credentials are excluded from the final ZIP.

## 8. Current progress classification

| Area | Code status | Required final evidence |
|---|---|---|
| Design | Documented | Reviewer check |
| Database | Migration present | Successful migration output |
| API | Controllers/services present | Live requests or integration tests |
| Invoice generation | Implemented | Transaction and duplicate verification |
| Frontend | Implemented | Browser walkthrough and screenshots |
| Tests | Test files present | Passing test command |
| Submission security | Requires cleanup | Secret scan and clean archive |

## 9. Submission gate

The project is submission-ready only when all of the following are true:

```text
requirements documented
+ migration succeeds
+ tests pass
+ typecheck passes
+ lint passes
+ build passes
+ frontend works
+ API works
+ real screenshots exist
+ no live secrets are included
```

---

**Previous:** [Assumptions and Decisions](./06-Assumptions-and-Decisions.md)  
**Home:** [Documentation Index](./README.md)

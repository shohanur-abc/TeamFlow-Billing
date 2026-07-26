[← Documentation Home](./README.md)

# Billing Rules

## 1. Pricing components

The core invoice has three required components:

```text
Total = Base price
      + Member overage charge
      + Credit overage charge
```

Optional paid add-ons are added by the stretch implementation:

```text
Extended total = Core total + Installed paid add-ons
```

## 2. Base price

The base price is charged in full whenever an invoice is generated for the configured billing period.

## 3. Member overage

Only members whose current status is `active` are counted.

```text
extraMembers = max(activeMembers - includedMembers, 0)

memberOverageAmount = extraMembers × pricePerExtraMember
```

Example:

```text
activeMembers = 8
includedMembers = 5
pricePerExtraMember = $10

extraMembers = 3
memberOverageAmount = $30
```

## 4. Credit overage

Credit usage is summed from timestamped events inside the billing period.

```text
extraCredits = max(totalCreditsUsed - includedCredits, 0)

creditOverageUnits = ceil(extraCredits / 1,000)

creditOverageAmount =
    creditOverageUnits × pricePerExtraCreditUnit
```

> [!IMPORTANT]
> Credit units are rounded upward. A partial extra 1,000-credit unit is charged as a complete unit.

Example:

```text
totalCreditsUsed = 14,500
includedCredits = 10,000
extraCredits = 4,500
creditOverageUnits = ceil(4.5) = 5
pricePerExtraCreditUnit = $2
creditOverageAmount = $10
```

## 5. Acme acceptance example

Plan:

| Setting | Value |
|---|---:|
| Base price | $99 |
| Included members | 5 |
| Extra member price | $10 |
| Included credits | 10,000 |
| Extra 1,000-credit price | $2 |

Usage:

| Usage | Value |
|---|---:|
| Active members | 8 |
| Credits used | 14,500 |

Calculation:

```text
Base price                      $99
3 extra members × $10          $30
5 extra credit units × $2      $10
----------------------------------
Total                          $139
```

This is the mandatory core acceptance result.

## 6. Money arithmetic

The current calculator converts monetary inputs to integer cents before addition and multiplication. This avoids common binary floating-point errors.

```text
$99.00 -> 9,900 cents
$10.00 -> 1,000 cents
```

The final cents value is converted back to a decimal amount for the API response.

## 7. Upcoming versus finalized invoice

| Upcoming invoice | Finalized invoice |
|---|---|
| Live estimate | Saved historical bill |
| Recalculates from current state | Stores a fixed line-item snapshot |
| Does not create a database invoice | Creates invoice and invoice items |
| May change during the period | Must not change automatically later |

## 8. Billing-period boundaries

The implementation treats the displayed start and end dates as inclusive calendar dates, while the database query uses an exclusive next-day boundary:

```text
periodStart <= eventTimestamp < dayAfter(periodEnd)
```

For 12 July through 11 August:

```text
2026-07-12T00:00:00Z <= eventTimestamp
< 2026-08-12T00:00:00Z
```

This prevents overlap between adjacent periods.

## 9. Add-on behavior

The current stretch implementation loads the add-ons installed at calculation time and adds each monthly price in full. It does not calculate partial-month proration.

## 10. Important edge cases

| Case | Result |
|---|---|
| Active members below included limit | Member overage is zero |
| Credits below included limit | Credit overage is zero |
| Exactly 1,000 extra credits | One credit unit |
| 1 extra credit | One credit unit |
| Negative usage | Rejected |
| Duplicate reference ID | Rejected |
| Duplicate invoice period | Rejected |

---

**Previous:** [System Overview](./01-System-Overview.md)  
**Next:** [Architecture](./03-Architecture.md)  
**Home:** [Documentation Index](./README.md)

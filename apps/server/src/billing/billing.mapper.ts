import { toDateOnly } from '../common/date-only';
import type {
    CreditUsageRow,
    InvoiceItemRow,
    InvoiceRow,
    OrganizationRow,
} from '../database/database.types';
import type {
    ChargeBreakdownResponse,
    CreditUsageResponse,
    InvoiceItemResponse,
    InvoiceResponse,
    PlanSummaryResponse,
} from './contracts/billing.response';
import type {
    BillingPlanInput,
    CalculatedInvoice,
} from './domain/billing-calculator';

export function toBillingPlanInput(organization: OrganizationRow): BillingPlanInput {
    return {
        basePrice: organization.base_price,
        includedMembers: organization.included_members,
        pricePerExtraMember: organization.price_per_extra_member,
        includedCredits: organization.included_credits,
        pricePerExtraCreditUnit: organization.price_per_extra_credit_unit,
    };
}

export function mapPlan(organization: OrganizationRow): PlanSummaryResponse {
    return {
        basePrice: Number(organization.base_price),
        includedMembers: organization.included_members,
        pricePerExtraMember: Number(organization.price_per_extra_member),
        includedCredits: organization.included_credits,
        pricePerExtraCreditUnit: Number(organization.price_per_extra_credit_unit),
    };
}

export function mapChargeBreakdown(
    calculation: CalculatedInvoice,
): ChargeBreakdownResponse {
    return {
        basePrice: calculation.basePrice,
        memberOverageCount: calculation.memberOverageCount,
        memberOverageAmount: calculation.memberOverageAmount,
        totalCreditsUsed: calculation.totalCreditsUsed,
        extraCredits: calculation.extraCredits,
        creditOverageUnits: calculation.creditOverageUnits,
        creditOverageAmount: calculation.creditOverageAmount,
        addonAmount: calculation.addonAmount,
    };
}

export function mapCreditUsage(row: CreditUsageRow): CreditUsageResponse {
    return {
        id: row.id,
        organizationId: row.organization_id,
        amount: row.amount,
        source: row.source,
        referenceId: row.reference_id,
        eventTimestamp:
            row.event_timestamp instanceof Date
                ? row.event_timestamp.toISOString()
                : row.event_timestamp,
    };
}

export function mapInvoiceItem(row: InvoiceItemRow): InvoiceItemResponse {
    return {
        id: row.id,
        type: row.type,
        description: row.description,
        quantity: row.quantity,
        unitAmount: Number(row.unit_amount),
        amount: Number(row.amount),
    };
}

export function mapInvoice(row: InvoiceRow, items: InvoiceItemRow[]): InvoiceResponse {
    return {
        id: row.id,
        organizationId: row.organization_id,
        billingPeriodStart: toDateOnly(row.billing_period_start),
        billingPeriodEnd: toDateOnly(row.billing_period_end),
        items: items.map(mapInvoiceItem),
        subtotal: Number(row.subtotal),
        total: Number(row.total),
        currency: row.currency,
        status: row.status,
        issuedAt: row.issued_at instanceof Date ? row.issued_at.toISOString() : row.issued_at,
        dueAt: row.due_at instanceof Date ? row.due_at.toISOString() : row.due_at,
    };
}

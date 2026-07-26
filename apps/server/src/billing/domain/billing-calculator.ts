export interface BillingPlanInput {
    basePrice: number | string;
    includedMembers: number;
    pricePerExtraMember: number | string;
    includedCredits: number;
    pricePerExtraCreditUnit: number | string;
}

export interface BillingUsageInput {
    activeMemberCount: number;
    totalCreditsUsed: number;
}

export interface BillingAddonInput {
    id: string;
    name: string;
    monthlyPrice: number | string;
}

export interface CalculatedInvoice {
    basePrice: number;
    memberOverageCount: number;
    memberOverageAmount: number;
    totalCreditsUsed: number;
    extraCredits: number;
    creditOverageUnits: number;
    creditOverageAmount: number;
    addonAmount: number;
    total: number;
}

export function moneyToCents(value: number | string): number {
    const numericValue = Number(value);
    if (!Number.isFinite(numericValue) || numericValue < 0) {
        throw new Error(`Invalid money value: ${String(value)}`);
    }
    return Math.round(numericValue * 100);
}

export function centsToMoney(cents: number): number {
    return cents / 100;
}

export function calculateInvoice(
    plan: BillingPlanInput,
    usage: BillingUsageInput,
    addons: BillingAddonInput[] = [],
): CalculatedInvoice {
    if (usage.activeMemberCount < 0 || usage.totalCreditsUsed < 0) {
        throw new Error('Usage values cannot be negative');
    }

    const memberOverageCount = Math.max(
        usage.activeMemberCount - plan.includedMembers,
        0,
    );
    const extraCredits = Math.max(
        usage.totalCreditsUsed - plan.includedCredits,
        0,
    );
    const creditOverageUnits = Math.ceil(extraCredits / 1000);

    const basePriceCents = moneyToCents(plan.basePrice);

    const memberOverageAmountCents =
        memberOverageCount * moneyToCents(plan.pricePerExtraMember);

    const creditOverageAmountCents =
        creditOverageUnits * moneyToCents(plan.pricePerExtraCreditUnit);

    const addonAmountCents = addons.reduce(
        (total, addon) => total + moneyToCents(addon.monthlyPrice),
        0,
    );
    const totalCents =
        basePriceCents +
        memberOverageAmountCents +
        creditOverageAmountCents +
        addonAmountCents;

    return {
        basePrice: centsToMoney(basePriceCents),
        memberOverageCount,
        memberOverageAmount: centsToMoney(memberOverageAmountCents),
        totalCreditsUsed: usage.totalCreditsUsed,
        extraCredits,
        creditOverageUnits,
        creditOverageAmount: centsToMoney(creditOverageAmountCents),
        addonAmount: centsToMoney(addonAmountCents),
        total: centsToMoney(totalCents),
    };
}

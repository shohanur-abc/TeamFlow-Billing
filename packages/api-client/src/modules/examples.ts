/* eslint-disable */
/**
 * Auto-generated from Swagger/OpenAPI examples.
 * Do not edit manually.
 */

import type * as Models from "./teamFlowBillingAPI.schemas.js"

export const MemberResponseExample = {
    id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
    organizationId: "11111111-1111-4111-8111-111111111111",
    name: "Ada Lovelace",
    email: "ada@acme.test",
    status: "active",
} satisfies Models.MemberResponse

export const CreateMemberRequestExample = {
    name: "Ada Lovelace",
    email: "ada@acme.test",
    status: "active",
} satisfies Models.CreateMemberRequest

export const CreateMemberResponseExample = {
    id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
    organizationId: "11111111-1111-4111-8111-111111111111",
    name: "Ada Lovelace",
    email: "ada@acme.test",
    status: "active",
} satisfies Models.CreateMemberResponse

export const UpdateMemberStatusRequestExample = {
    status: "inactive",
} satisfies Models.UpdateMemberStatusRequest

export const UpdateMemberStatusResponseExample = {
    id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
    organizationId: "11111111-1111-4111-8111-111111111111",
    name: "Ada Lovelace",
    email: "ada@acme.test",
    status: "active",
} satisfies Models.UpdateMemberStatusResponse

export const CancelSubscriptionResponseExample = {
    id: "11111111-1111-4111-8111-111111111111",
    name: "Acme Inc.",
    billingEmail: "billing@acme.test",
    subscriptionStatus: "active",
    canceledAt: null,
} satisfies Models.CancelSubscriptionResponse

export const AddonResponseExample = {
    id: "00000000-0000-4000-8000-000000000000",
    slug: "advanced-retention",
    name: "Advanced Retention",
    description: "Extended message retention and export tools.",
    monthlyPrice: 15,
    isActive: true,
} satisfies Models.AddonResponse

export const InstalledAddonResponseExample = {
    id: "00000000-0000-4000-8000-000000000000",
    slug: "advanced-retention",
    name: "Advanced Retention",
    description: "Extended message retention and export tools.",
    monthlyPrice: 15,
    isActive: true,
    installedAt: "2026-01-01T00:00:00.000Z",
} satisfies Models.InstalledAddonResponse

export const InstallAddonRequestExample = {
    addonId: "33333333-3333-4333-8333-333333333333",
} satisfies Models.InstallAddonRequest

export const InstallAddonResponseExample = {
    id: "00000000-0000-4000-8000-000000000000",
    slug: "advanced-retention",
    name: "Advanced Retention",
    description: "Extended message retention and export tools.",
    monthlyPrice: 15,
    isActive: true,
    installedAt: "2026-01-01T00:00:00.000Z",
} satisfies Models.InstallAddonResponse

export const UninstallAddonResponseExample = {
    removed: true,
    addonId: "33333333-3333-4333-8333-333333333333",
} satisfies Models.UninstallAddonResponse

export const CreateCreditUsageRequestExample = {
    amount: 500,
    source: "ai-summary",
    referenceId: "usage-123",
} satisfies Models.CreateCreditUsageRequest

export const CreateCreditUsageResponseExample = {
    id: "00000000-0000-4000-8000-000000000000",
    organizationId: "00000000-0000-4000-8000-000000000000",
    amount: 500,
    source: "ai-summary",
    referenceId: "usage-123",
    eventTimestamp: "2026-01-01T00:00:00.000Z",
} satisfies Models.CreateCreditUsageResponse

export const PlanSummaryResponseExample = {
    basePrice: 99,
    includedMembers: 5,
    pricePerExtraMember: 10,
    includedCredits: 10000,
    pricePerExtraCreditUnit: 2,
} satisfies Models.PlanSummaryResponse

export const UsageSummaryResponseExample = {
    activeMemberCount: 8,
    totalCreditsUsed: 14500,
} satisfies Models.UsageSummaryResponse

export const ChargeBreakdownResponseExample = {
    basePrice: 99,
    memberOverageCount: 3,
    memberOverageAmount: 30,
    totalCreditsUsed: 14500,
    extraCredits: 4500,
    creditOverageUnits: 5,
    creditOverageAmount: 10,
    addonAmount: 0,
} satisfies Models.ChargeBreakdownResponse

export const UpcomingInvoiceResponseExample = {
    organizationId: "00000000-0000-4000-8000-000000000000",
    organizationName: "Acme Inc.",
    billingPeriodStart: "2026-07-12",
    billingPeriodEnd: "2026-08-11",
    plan: {
        basePrice: 99,
        includedMembers: 5,
        pricePerExtraMember: 10,
        includedCredits: 10000,
        pricePerExtraCreditUnit: 2,
    },
    usage: {
        activeMemberCount: 8,
        totalCreditsUsed: 14500,
    },
    chargeBreakdown: {
        basePrice: 99,
        memberOverageCount: 3,
        memberOverageAmount: 30,
        totalCreditsUsed: 14500,
        extraCredits: 4500,
        creditOverageUnits: 5,
        creditOverageAmount: 10,
        addonAmount: 0,
    },
    total: 139,
    currency: "USD",
} satisfies Models.UpcomingInvoiceResponse

export const InvoiceItemResponseExample = {
    id: "00000000-0000-4000-8000-000000000000",
    type: "base",
    description: "3 additional active members",
    quantity: 3,
    unitAmount: 10,
    amount: 30,
} satisfies Models.InvoiceItemResponse

export const InvoiceResponseExample = {
    id: "00000000-0000-4000-8000-000000000000",
    organizationId: "00000000-0000-4000-8000-000000000000",
    billingPeriodStart: "2026-01-01",
    billingPeriodEnd: "2026-01-01",
    items: [
        {
            id: "00000000-0000-4000-8000-000000000000",
            type: "base",
            description: "3 additional active members",
            quantity: 3,
            unitAmount: 10,
            amount: 30,
        },
    ],
    subtotal: 139,
    total: 139,
    currency: "USD",
    status: "issued",
    issuedAt: "2026-01-01T00:00:00.000Z",
    dueAt: "2026-01-01T00:00:00.000Z",
} satisfies Models.InvoiceResponse

export const InvoicePageResponseExample = {
    items: [
        {
            id: "00000000-0000-4000-8000-000000000000",
            organizationId: "00000000-0000-4000-8000-000000000000",
            billingPeriodStart: "2026-01-01",
            billingPeriodEnd: "2026-01-01",
            items: [
                {
                    id: "00000000-0000-4000-8000-000000000000",
                    type: "base",
                    description: "3 additional active members",
                    quantity: 3,
                    unitAmount: 10,
                    amount: 30,
                },
            ],
            subtotal: 139,
            total: 139,
            currency: "USD",
            status: "issued",
            issuedAt: "2026-01-01T00:00:00.000Z",
            dueAt: "2026-01-01T00:00:00.000Z",
        },
    ],
    page: 1,
    limit: 10,
    total: 1,
    totalPages: 1,
} satisfies Models.InvoicePageResponse

export const GenerateInvoiceResponseExample = {
    id: "00000000-0000-4000-8000-000000000000",
    organizationId: "00000000-0000-4000-8000-000000000000",
    billingPeriodStart: "2026-01-01",
    billingPeriodEnd: "2026-01-01",
    items: [
        {
            id: "00000000-0000-4000-8000-000000000000",
            type: "base",
            description: "3 additional active members",
            quantity: 3,
            unitAmount: 10,
            amount: 30,
        },
    ],
    subtotal: 139,
    total: 139,
    currency: "USD",
    status: "issued",
    issuedAt: "2026-01-01T00:00:00.000Z",
    dueAt: "2026-01-01T00:00:00.000Z",
} satisfies Models.GenerateInvoiceResponse

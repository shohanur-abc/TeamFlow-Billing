import { faker } from '@faker-js/faker';
import demoOrganization from '../../../../config/demo-organization.json' with { type: 'json' };

const ORGANIZATION_ID = demoOrganization.organizationId;

const ADDONS = [
    {
        id: '22222222-2222-4222-8222-222222222222',
        slug: 'audit-log-lite',
        name: 'Audit Log Lite',
        description: 'A 30-day searchable audit log for administrators.',
        monthly_price: 0,
    },
    {
        id: '33333333-3333-4333-8333-333333333333',
        slug: 'advanced-retention',
        name: 'Advanced Retention',
        description: 'Extended message retention and export tools.',
        monthly_price: 15,
    },
    {
        id: '44444444-4444-4444-8444-444444444444',
        slug: 'ai-meeting-notes',
        name: 'AI Meeting Notes',
        description: 'Automatic meeting summaries, decisions, and action items.',
        monthly_price: 12,
    },
    {
        id: '55555555-5555-4555-8555-555555555555',
        slug: 'sso-scim',
        name: 'SSO and SCIM',
        description: 'Centralized identity, SSO, and automated user provisioning.',
        monthly_price: 30,
    },
    {
        id: '66666666-6666-4666-8666-666666666666',
        slug: 'compliance-export',
        name: 'Compliance Export',
        description: 'Scheduled compliance exports for legal and audit teams.',
        monthly_price: 25,
    },
    {
        id: '77777777-7777-4777-8777-777777777777',
        slug: 'priority-support',
        name: 'Priority Support',
        description: 'Faster support response with a dedicated escalation path.',
        monthly_price: 20,
    },
];

function dateOnly(date) {
    return date.toISOString().slice(0, 10);
}

function getCurrentBillingPeriod(now = new Date()) {
    const year = now.getUTCFullYear();
    const month = now.getUTCMonth();
    const day = now.getUTCDate();
    const start = new Date(Date.UTC(year, day >= 12 ? month : month - 1, 12));
    const end = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + 1, 11));
    return { start, end };
}

function addMonths(date, amount) {
    return new Date(Date.UTC(
        date.getUTCFullYear(),
        date.getUTCMonth() + amount,
        date.getUTCDate(),
    ));
}

function calculateInvoice(activeMembers, totalCreditsUsed, addonAmount) {
    const memberOverageCount = Math.max(0, activeMembers - 5);
    const memberOverageAmount = memberOverageCount * 10;
    const extraCredits = Math.max(0, totalCreditsUsed - 10_000);
    const creditOverageUnits = Math.ceil(extraCredits / 1_000);
    const creditOverageAmount = creditOverageUnits * 2;
    const total = 99 + memberOverageAmount + creditOverageAmount + addonAmount;

    return {
        memberOverageCount,
        memberOverageAmount,
        extraCredits,
        creditOverageUnits,
        creditOverageAmount,
        total,
    };
}

async function seedInvoice(knex, organizationId, currentPeriodStart, profile, offset) {
    const billingPeriodStart = addMonths(currentPeriodStart, -offset);
    const billingPeriodEnd = new Date(Date.UTC(
        billingPeriodStart.getUTCFullYear(),
        billingPeriodStart.getUTCMonth() + 1,
        11,
    ));
    const issuedAt = new Date(Date.UTC(
        billingPeriodEnd.getUTCFullYear(),
        billingPeriodEnd.getUTCMonth(),
        billingPeriodEnd.getUTCDate(),
        8,
    ));
    const dueAt = new Date(issuedAt);
    dueAt.setUTCDate(dueAt.getUTCDate() + 14);

    const calculation = calculateInvoice(
        profile.activeMembers,
        profile.totalCreditsUsed,
        profile.addonAmount,
    );

    const insertedInvoices = await knex('invoices').insert({
        organization_id: organizationId,
        billing_period_start: dateOnly(billingPeriodStart),
        billing_period_end: dateOnly(billingPeriodEnd),
        subtotal: calculation.total,
        total: calculation.total,
        currency: 'USD',
        issued_at: issuedAt,
        due_at: dueAt,
    }).returning('id');

    const invoiceId = insertedInvoices[0]?.id;
    if (!invoiceId) {
        throw new Error('Invoice seed did not return an id');
    }

    const items = [
        {
            invoice_id: invoiceId,
            type: 'base',
            description: 'TeamFlow monthly plan',
            quantity: 1,
            unit_amount: 99,
            amount: 99,
            metadata: {},
            sort_order: 10,
        },
    ];

    if (calculation.memberOverageCount > 0) {
        items.push({
            invoice_id: invoiceId,
            type: 'member_overage',
            description: `${calculation.memberOverageCount} additional active members`,
            quantity: calculation.memberOverageCount,
            unit_amount: 10,
            amount: calculation.memberOverageAmount,
            metadata: {
                includedMembers: 5,
                activeMembers: profile.activeMembers,
            },
            sort_order: 20,
        });
    }

    if (calculation.creditOverageUnits > 0) {
        items.push({
            invoice_id: invoiceId,
            type: 'credit_overage',
            description: `${calculation.creditOverageUnits} additional credit units`,
            quantity: calculation.creditOverageUnits,
            unit_amount: 2,
            amount: calculation.creditOverageAmount,
            metadata: {
                includedCredits: 10_000,
                totalCreditsUsed: profile.totalCreditsUsed,
                extraCredits: calculation.extraCredits,
            },
            sort_order: 30,
        });
    }

    if (profile.includeFreeAddon) {
        items.push({
            invoice_id: invoiceId,
            type: 'addon',
            description: 'Audit Log Lite',
            quantity: 1,
            unit_amount: 0,
            amount: 0,
            metadata: { addonSlug: 'audit-log-lite' },
            sort_order: 40,
        });
    }

    if (profile.addonAmount > 0) {
        items.push({
            invoice_id: invoiceId,
            type: 'addon',
            description: 'Advanced Retention',
            quantity: 1,
            unit_amount: profile.addonAmount,
            amount: profile.addonAmount,
            metadata: { addonSlug: 'advanced-retention' },
            sort_order: 50,
        });
    }

    await knex('invoice_items').insert(items);
}

/** @param {import('knex').Knex} knex */
exports.seed = async function seed(knex) {
    await knex('invoice_items').del();
    await knex('invoices').del();
    await knex('organization_addons').del();
    await knex('addons').del();
    await knex('credit_usage').del();
    await knex('organization_members').del();
    await knex('organizations').del();

    const period = getCurrentBillingPeriod();

    await knex('organizations').insert({
        id: ORGANIZATION_ID,
        name: 'Acme Inc.',
        billing_email: 'billing@acme.test',
        base_price: 99,
        included_members: 5,
        price_per_extra_member: 10,
        included_credits: 10_000,
        price_per_extra_credit_unit: 2,
        billing_period_start: dateOnly(period.start),
        billing_period_end: dateOnly(period.end),
        subscription_status: 'active',
        canceled_at: null,
    });

    const activeMembers = Array.from({ length: 8 }, () => ({
        organization_id: ORGANIZATION_ID,
        name: faker.person.fullName(),
        email: faker.internet.email({ provider: 'acme.test' }),
        status: 'active',
    }));

    const inactiveMembers = Array.from({ length: 3 }, () => ({
        organization_id: ORGANIZATION_ID,
        name: faker.person.fullName(),
        email: faker.internet.email({ provider: 'acme.test' }),
        status: 'inactive',
    }));

    await knex('organization_members').insert([
        ...activeMembers,
        ...inactiveMembers,
    ]);

    const usageTime = new Date(period.start);
    usageTime.setUTCDate(usageTime.getUTCDate() + 1);
    await knex('credit_usage').insert([
        {
            organization_id: ORGANIZATION_ID,
            amount: 6_000,
            source: 'ai-summary',
            reference_id: 'usage-ai-summary-001',
            event_timestamp: usageTime,
        },
        {
            organization_id: ORGANIZATION_ID,
            amount: 3_500,
            source: 'file-processing',
            reference_id: 'usage-file-processing-001',
            event_timestamp: usageTime,
        },
        {
            organization_id: ORGANIZATION_ID,
            amount: 3_000,
            source: 'meeting-notes',
            reference_id: 'usage-meeting-notes-001',
            event_timestamp: usageTime,
        },
        {
            organization_id: ORGANIZATION_ID,
            amount: 2_000,
            source: 'search-indexing',
            reference_id: 'usage-search-indexing-001',
            event_timestamp: usageTime,
        },
    ]);

    await knex('addons').insert(ADDONS);
    await knex('organization_addons').insert([
        {
            organization_id: ORGANIZATION_ID,
            addon_id: ADDONS[0].id,
        },
        {
            organization_id: ORGANIZATION_ID,
            addon_id: ADDONS[1].id,
        },
    ]);

    const invoiceProfiles = [
        { activeMembers: 8, totalCreditsUsed: 14_500, addonAmount: 15, includeFreeAddon: true },
        { activeMembers: 7, totalCreditsUsed: 12_200, addonAmount: 15, includeFreeAddon: true },
        { activeMembers: 9, totalCreditsUsed: 18_100, addonAmount: 15, includeFreeAddon: true },
        { activeMembers: 6, totalCreditsUsed: 9_600, addonAmount: 15, includeFreeAddon: true },
        { activeMembers: 8, totalCreditsUsed: 10_400, addonAmount: 15, includeFreeAddon: true },
        { activeMembers: 5, totalCreditsUsed: 11_250, addonAmount: 0, includeFreeAddon: false },
        { activeMembers: 7, totalCreditsUsed: 15_900, addonAmount: 0, includeFreeAddon: false },
        { activeMembers: 6, totalCreditsUsed: 8_750, addonAmount: 0, includeFreeAddon: false },
    ];

    for (const [index, profile] of invoiceProfiles.entries()) {
        await seedInvoice(knex, ORGANIZATION_ID, period.start, profile, index + 1);
    }
};

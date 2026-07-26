import { describe, expect, it } from 'vitest';
import { calculateInvoice } from './billing-calculator';

const acmePlan = {
    basePrice: 99,
    includedMembers: 5,
    pricePerExtraMember: 10,
    includedCredits: 10_000,
    pricePerExtraCreditUnit: 2,
};

describe('calculateInvoice', () => {
    it('calculates the required Acme example', () => {
        const invoice = calculateInvoice(acmePlan, {
            activeMemberCount: 8,
            totalCreditsUsed: 14_500,
        });

        expect(invoice.memberOverageCount).toBe(3);
        expect(invoice.memberOverageAmount).toBe(30);
        expect(invoice.extraCredits).toBe(4_500);
        expect(invoice.creditOverageUnits).toBe(5);
        expect(invoice.creditOverageAmount).toBe(10);
        expect(invoice.total).toBe(139);
    });

    it('charges each active member above the included allowance', () => {
        const invoice = calculateInvoice(acmePlan, {
            activeMemberCount: 7,
            totalCreditsUsed: 0,
        });

        expect(invoice.memberOverageCount).toBe(2);
        expect(invoice.memberOverageAmount).toBe(20);
    });

    it('charges complete extra credit units', () => {
        const invoice = calculateInvoice(acmePlan, {
            activeMemberCount: 0,
            totalCreditsUsed: 12_000,
        });

        expect(invoice.extraCredits).toBe(2_000);
        expect(invoice.creditOverageUnits).toBe(2);
        expect(invoice.creditOverageAmount).toBe(4);
    });

    it('does not charge member overage inside the included allowance', () => {
        const invoice = calculateInvoice(acmePlan, {
            activeMemberCount: 5,
            totalCreditsUsed: 0,
        });

        expect(invoice.memberOverageCount).toBe(0);
        expect(invoice.memberOverageAmount).toBe(0);
    });

    it('rounds partial extra credit units upward', () => {
        const invoice = calculateInvoice(acmePlan, {
            activeMemberCount: 0,
            totalCreditsUsed: 10_001,
        });

        expect(invoice.creditOverageUnits).toBe(1);
        expect(invoice.creditOverageAmount).toBe(2);
    });

    it('calculates money in cents to avoid floating-point totals', () => {
        const invoice = calculateInvoice(
            {
                ...acmePlan,
                basePrice: '99.10',
                pricePerExtraMember: '10.15',
                pricePerExtraCreditUnit: '2.05',
            },
            { activeMemberCount: 6, totalCreditsUsed: 10_001 },
        );

        expect(invoice.total).toBe(111.3);
    });
    it('adds free and paid marketplace add-ons to the invoice total', () => {
        const invoice = calculateInvoice(
            acmePlan,
            { activeMemberCount: 8, totalCreditsUsed: 14_500 },
            [
                { id: 'free-addon', name: 'Audit Log Lite', monthlyPrice: 0 },
                { id: 'paid-addon', name: 'Advanced Retention', monthlyPrice: 15 },
            ],
        );

        expect(invoice.addonAmount).toBe(15);
        expect(invoice.total).toBe(154);
    });

});

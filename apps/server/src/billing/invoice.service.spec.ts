import { ConflictException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { GenerateInvoiceResponse } from './contracts/billing.response';
import { InvoiceService } from './invoice.service';

const organization = {
    id: '11111111-1111-4111-8111-111111111111',
    name: 'Acme Inc.',
    billing_email: 'billing@acme.test',
    base_price: '99.00',
    included_members: 5,
    price_per_extra_member: '10.00',
    included_credits: 10_000,
    price_per_extra_credit_unit: '2.00',
    billing_period_start: '2026-07-12',
    billing_period_end: '2026-08-11',
    subscription_status: 'active',
    canceled_at: null,
    created_at: '2026-01-01T00:00:00.000Z',
    updated_at: '2026-01-01T00:00:00.000Z',
};

function createTransactionKnex() {
    const transaction = {};
    return {
        transaction,
        knex: {
            connection: {
                transaction: vi.fn(
                    async (callback: (trx: unknown) => unknown) => callback(transaction),
                ),
            },
        },
    };
}

describe('InvoiceService', () => {
    it('rejects a second invoice for the same organization and period', async () => {
        const { knex, transaction } = createTransactionKnex();
        const organizations = {
            getById: vi.fn().mockResolvedValue(organization),
        };
        const invoices = {
            findByPeriod: vi.fn().mockResolvedValue({ id: 'existing-invoice' }),
        };
        const service = new InvoiceService(
            knex as never,
            organizations as never,
            {} as never,
            {} as never,
            {} as never,
            invoices as never,
            {} as never,
        );

        await expect(
            service.generate('11111111-1111-4111-8111-111111111111'),
        ).rejects.toBeInstanceOf(ConflictException);
        expect(invoices.findByPeriod).toHaveBeenCalledWith(
            '11111111-1111-4111-8111-111111111111',
            '2026-07-12',
            '2026-08-11',
            transaction,
        );
    });

    it('persists a paid add-on as a normalized invoice item', async () => {
        const { knex, transaction } = createTransactionKnex();
        const organizations = {
            getById: vi.fn().mockResolvedValue(organization),
            advanceBillingPeriod: vi.fn(),
        };
        const members = { countActive: vi.fn().mockResolvedValue(8) };
        const usage = { sumForPeriod: vi.fn().mockResolvedValue(14_500) };
        const organizationAddons = {
            listInstalled: vi.fn().mockResolvedValue([
                {
                    id: '33333333-3333-4333-8333-333333333333',
                    name: 'Advanced Retention',
                    monthly_price: '15.00',
                },
            ]),
        };
        const createdInvoice = {
            id: 'invoice-id',
            organization_id: organization.id,
            billing_period_start: organization.billing_period_start,
            billing_period_end: organization.billing_period_end,
            subtotal: '154.00',
            total: '154.00',
            currency: 'USD',
            status: 'issued',
            issued_at: '2026-08-12T00:00:00.000Z',
            due_at: '2026-08-26T00:00:00.000Z',
        };
        const createdItems = [
            {
                id: 'addon-item-id',
                invoice_id: 'invoice-id',
                type: 'addon',
                description: 'Advanced Retention',
                quantity: 1,
                unit_amount: '15.00',
                amount: '15.00',
                metadata: {},
                sort_order: 100,
            },
        ];
        const invoices = {
            findByPeriod: vi.fn().mockResolvedValue(undefined),
            createWithItems: vi.fn().mockResolvedValue({
                invoice: createdInvoice,
                items: createdItems,
            }),
        };
        const mail = { sendInvoice: vi.fn().mockResolvedValue(undefined) };
        const service = new InvoiceService(
            knex as never,
            organizations as never,
            members as never,
            usage as never,
            organizationAddons as never,
            invoices as never,
            mail as never,
        );

        const result = await service.generate(organization.id);

        expect(result.total).toBe(154);
        expect(invoices.createWithItems).toHaveBeenCalledWith(
            expect.objectContaining({ total: 154, subtotal: 154 }),
            expect.arrayContaining([
                expect.objectContaining({
                    type: 'addon',
                    description: 'Advanced Retention',
                    amount: 15,
                }),
            ]),
            transaction,
        );
        expect(mail.sendInvoice).toHaveBeenCalledTimes(1);
    });

    it('returns server-side invoice pagination metadata', async () => {
        const organizations = { getById: vi.fn().mockResolvedValue(organization) };
        const invoices = {
            listByOrganization: vi.fn().mockResolvedValue({
                records: [],
                total: 23,
            }),
        };
        const service = new InvoiceService(
            {} as never,
            organizations as never,
            {} as never,
            {} as never,
            {} as never,
            invoices as never,
            {} as never,
        );

        const result = await service.list(organization.id, 3, 5);

        expect(result).toEqual({
            items: [],
            page: 3,
            limit: 5,
            total: 23,
            totalPages: 5,
        });
    });

    it('catches up multiple overdue billing periods in one scheduler run', async () => {
        const organizations = {
            listDueForBilling: vi.fn().mockResolvedValue([organization]),
            getById: vi.fn()
                .mockResolvedValueOnce({
                    ...organization,
                    billing_period_start: '2026-04-12',
                    billing_period_end: '2026-05-11',
                })
                .mockResolvedValueOnce({
                    ...organization,
                    billing_period_start: '2026-05-12',
                    billing_period_end: '2026-06-11',
                })
                .mockResolvedValueOnce({
                    ...organization,
                    billing_period_start: '2026-06-12',
                    billing_period_end: '2026-07-11',
                }),
        };
        const service = new InvoiceService(
            {} as never,
            organizations as never,
            {} as never,
            {} as never,
            {} as never,
            {} as never,
            {} as never,
        );
        vi.spyOn(service, 'generate').mockResolvedValue(
            new GenerateInvoiceResponse(),
        );

        const count = await service.generateDueInvoices('2026-07-01');

        expect(count).toBe(2);
        expect(service.generate).toHaveBeenCalledTimes(2);
    });
});

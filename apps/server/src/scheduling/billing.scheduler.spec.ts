import { describe, expect, it, vi } from 'vitest';
import { BillingScheduler } from './billing.scheduler';

describe('BillingScheduler', () => {
    it('runs due invoice generation when the daily job is enabled', async () => {
        const config = {
            get: vi.fn((_key: string, fallback: string) => fallback),
        };
        const invoices = {
            generateDueInvoices: vi.fn().mockResolvedValue(2),
        };
        const scheduler = new BillingScheduler(config as never, invoices as never);

        await scheduler.generateDueInvoices();

        expect(invoices.generateDueInvoices).toHaveBeenCalledTimes(1);
    });

    it('does not run when the cron feature flag is disabled', async () => {
        const config = {
            get: vi.fn(() => 'false'),
        };
        const invoices = {
            generateDueInvoices: vi.fn(),
        };
        const scheduler = new BillingScheduler(config as never, invoices as never);

        await scheduler.generateDueInvoices();

        expect(invoices.generateDueInvoices).not.toHaveBeenCalled();
    });
});

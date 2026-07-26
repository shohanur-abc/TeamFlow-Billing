import { describe, expect, it } from 'vitest';
import { buildInvoiceEmailContent } from './billing-mail.service';
import { InvoiceResponse } from '../billing/contracts/billing.response';

describe('buildInvoiceEmailContent', () => {
    it('includes normalized invoice items in text and HTML email bodies', () => {
        const invoice = Object.assign(new InvoiceResponse(), {
            id: 'invoice-id',
            organizationId: 'organization-id',
            billingPeriodStart: '2026-07-12',
            billingPeriodEnd: '2026-08-11',
            items: [
                {
                    id: 'item-id',
                    type: 'addon',
                    description: 'Advanced Retention',
                    quantity: 1,
                    unitAmount: 15,
                    amount: 15,
                },
            ],
            subtotal: 154,
            total: 154,
            currency: 'USD',
            status: 'issued',
            issuedAt: '2026-08-12T00:00:00.000Z',
            dueAt: '2026-08-26T00:00:00.000Z',
        });

        const content = buildInvoiceEmailContent('Acme Inc.', invoice);

        expect(content.subject).toContain('2026-07-12');
        expect(content.text).toContain('Advanced Retention');
        expect(content.text).toContain('$154.00');
        expect(content.html).toContain('Advanced Retention');
        expect(content.html).toContain('$154.00');
    });
});

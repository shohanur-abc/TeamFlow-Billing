import { validate } from 'class-validator';
import { describe, expect, it } from 'vitest';
import { CreateCreditUsageRequest } from './create-credit-usage.request';

describe('CreateCreditUsageRequest', () => {
    it('rejects negative credit usage', async () => {
        const input = Object.assign(new CreateCreditUsageRequest(), {
            amount: -1,
            source: 'ai-summary',
            referenceId: 'usage-negative',
        });

        const errors = await validate(input);
        expect(errors.some((error) => error.property === 'amount')).toBe(true);
    });
});

import { ConflictException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { CreditUsageService } from './credit-usage.service';

describe('CreditUsageService', () => {
    it('rejects a duplicate referenceId for the same organization', async () => {
        const organizations = {
            getById: vi.fn().mockResolvedValue({ id: 'org-id' }),
        };
        const creditUsage = {
            create: vi.fn().mockRejectedValue({
                code: '23505',
                constraint: 'credit_usage_org_ref_unique',
            }),
        };
        const service = new CreditUsageService(
            organizations as never,
            creditUsage as never,
        );

        await expect(
            service.record('org-id', {
                amount: 500,
                source: 'ai-summary',
                referenceId: 'usage-123',
            }),
        ).rejects.toBeInstanceOf(ConflictException);
    });
});

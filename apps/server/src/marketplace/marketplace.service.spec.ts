import { ConflictException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { MarketplaceService } from './marketplace.service';

describe('MarketplaceService', () => {
    it('returns the installed add-on after installation', async () => {
        const organizations = { getById: vi.fn().mockResolvedValue({ id: 'org-id' }) };
        const addons = { getActiveById: vi.fn().mockResolvedValue({ id: 'addon-id' }) };
        const organizationAddons = {
            install: vi.fn().mockResolvedValue(undefined),
            listInstalled: vi.fn().mockResolvedValue([
                {
                    id: 'addon-id',
                    slug: 'advanced-retention',
                    name: 'Advanced Retention',
                    description: 'Extended retention',
                    monthly_price: '15.00',
                    is_active: true,
                    installed_at: '2026-07-25T00:00:00.000Z',
                },
            ]),
        };
        const service = new MarketplaceService(
            organizations as never,
            addons as never,
            organizationAddons as never,
        );

        const result = await service.install('org-id', { addonId: 'addon-id' });

        expect(result.monthlyPrice).toBe(15);
        expect(organizationAddons.install).toHaveBeenCalledWith('org-id', 'addon-id');
    });

    it('returns a clear conflict for an already installed add-on', async () => {
        const organizations = { getById: vi.fn().mockResolvedValue({ id: 'org-id' }) };
        const addons = { getActiveById: vi.fn().mockResolvedValue({ id: 'addon-id' }) };
        const organizationAddons = {
            install: vi.fn().mockRejectedValue({
                code: '23505',
                constraint: 'organization_addons_pkey',
            }),
        };
        const service = new MarketplaceService(
            organizations as never,
            addons as never,
            organizationAddons as never,
        );

        await expect(
            service.install('org-id', { addonId: 'addon-id' }),
        ).rejects.toBeInstanceOf(ConflictException);
    });
});

import { ConflictException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { OrganizationsService } from './organizations.service';

describe('OrganizationsService stretch operations', () => {
    it('updates a member billing status', async () => {
        const organizations = { getById: vi.fn().mockResolvedValue({ id: 'org-id' }) };
        const members = {
            updateStatus: vi.fn().mockResolvedValue({
                id: 'member-id',
                organization_id: 'org-id',
                name: 'Ada',
                email: 'ada@example.com',
                status: 'inactive',
            }),
        };
        const service = new OrganizationsService(
            organizations as never,
            members as never,
        );

        const result = await service.updateMemberStatus(
            'org-id',
            'member-id',
            { status: 'inactive' },
        );

        expect(result.status).toBe('inactive');
        expect(members.updateStatus).toHaveBeenCalledWith(
            'org-id',
            'member-id',
            'inactive',
        );
    });

    it('rejects repeated subscription cancellation', async () => {
        const organizations = {
            getById: vi.fn().mockResolvedValue({ subscription_status: 'canceled' }),
        };
        const service = new OrganizationsService(
            organizations as never,
            {} as never,
        );

        await expect(service.cancelSubscription('org-id')).rejects.toBeInstanceOf(
            ConflictException,
        );
    });
});

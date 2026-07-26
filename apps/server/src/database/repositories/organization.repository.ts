import { Injectable, NotFoundException } from '@nestjs/common';
import { addUtcDays, buildAnchoredBillingPeriod, toDateOnly } from '../../common/date-only';
import type {
    DatabaseExecutor,
    OrganizationRow,
} from '../database.types';
import { KnexService } from '../knex.service';

@Injectable()
export class OrganizationRepository {
    constructor(private readonly knex: KnexService) {}

    async getById(
        organizationId: string,
        executor: DatabaseExecutor = this.knex.connection,
    ): Promise<OrganizationRow> {
        const organization = await executor<OrganizationRow>('organizations')
            .where({ id: organizationId })
            .first();
        if (!organization) throw new NotFoundException('Organization not found');
        return organization;
    }

    listDueForBilling(
        today: string,
        executor: DatabaseExecutor = this.knex.connection,
    ): Promise<OrganizationRow[]> {
        return executor<OrganizationRow>('organizations')
            .where({ subscription_status: 'active' })
            .andWhere('billing_period_end', '<', today)
            .orderBy('billing_period_end', 'asc');
    }

    async cancel(
        organizationId: string,
        executor: DatabaseExecutor = this.knex.connection,
    ): Promise<OrganizationRow> {
        const rows = await executor<OrganizationRow>('organizations')
            .where({ id: organizationId })
            .update({
                subscription_status: 'canceled',
                canceled_at: executor.fn.now(),
                updated_at: executor.fn.now(),
            })
            .returning('*');
        const organization = rows[0];
        if (!organization) throw new NotFoundException('Organization not found');
        return organization;
    }

    async advanceBillingPeriod(
        organization: OrganizationRow,
        executor: DatabaseExecutor = this.knex.connection,
    ): Promise<void> {
        const nextStart = addUtcDays(toDateOnly(organization.billing_period_end), 1);
        const next = buildAnchoredBillingPeriod(nextStart.slice(0, 7), nextStart);
        await executor<OrganizationRow>('organizations')
            .where({ id: organization.id })
            .update({
                billing_period_start: next.periodStart,
                billing_period_end: next.periodEnd,
                updated_at: executor.fn.now(),
            });
    }
}

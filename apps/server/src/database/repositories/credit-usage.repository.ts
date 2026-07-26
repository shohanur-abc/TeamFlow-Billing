import { Injectable } from '@nestjs/common';
import { toUtcStartOfDay } from '../../common/date-only';
import { requireRow } from '../assert-row';
import type { CreditUsageRow, DatabaseExecutor } from '../database.types';
import { KnexService } from '../knex.service';

export interface CreateCreditUsageRecord {
    organizationId: string;
    amount: number;
    source: string;
    referenceId: string;
    eventTimestamp: Date;
}

@Injectable()
export class CreditUsageRepository {
    constructor(private readonly knex: KnexService) {}

    async create(input: CreateCreditUsageRecord): Promise<CreditUsageRow> {
        const rows = await this.knex.connection<CreditUsageRow>('credit_usage')
            .insert({
                organization_id: input.organizationId,
                amount: input.amount,
                source: input.source,
                reference_id: input.referenceId,
                event_timestamp: input.eventTimestamp,
            })
            .returning('*');
        return requireRow(rows[0], 'credit usage');
    }

    async sumForPeriod(
        organizationId: string,
        periodStart: string,
        periodEndExclusive: string,
        executor: DatabaseExecutor = this.knex.connection,
    ): Promise<number> {
        const result = await executor('credit_usage')
            .where({ organization_id: organizationId })
            .where('event_timestamp', '>=', toUtcStartOfDay(periodStart))
            .where('event_timestamp', '<', toUtcStartOfDay(periodEndExclusive))
            .sum<{ total: string | null }[]>({ total: 'amount' })
            .first();
        return Number(result?.total ?? 0);
    }
}

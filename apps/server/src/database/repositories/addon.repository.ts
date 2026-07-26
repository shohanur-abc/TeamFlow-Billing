import { Injectable, NotFoundException } from '@nestjs/common';
import type { AddonRow, DatabaseExecutor } from '../database.types';
import { KnexService } from '../knex.service';

@Injectable()
export class AddonRepository {
    constructor(private readonly knex: KnexService) {}

    listActive(): Promise<AddonRow[]> {
        return this.knex.connection<AddonRow>('addons')
            .where({ is_active: true })
            .orderBy('monthly_price', 'asc');
    }

    async getActiveById(
        addonId: string,
        executor: DatabaseExecutor = this.knex.connection,
    ): Promise<AddonRow> {
        const addon = await executor<AddonRow>('addons')
            .where({ id: addonId, is_active: true })
            .first();
        if (!addon) throw new NotFoundException('Add-on not found');
        return addon;
    }
}

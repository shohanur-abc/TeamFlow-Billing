import { Injectable, NotFoundException } from '@nestjs/common';
import type {
    DatabaseExecutor,
    InstalledAddonRow,
    OrganizationAddonRow,
} from '../database.types';
import { KnexService } from '../knex.service';

@Injectable()
export class OrganizationAddonRepository {
    constructor(private readonly knex: KnexService) {}

    listInstalled(
        organizationId: string,
        executor: DatabaseExecutor = this.knex.connection,
    ): Promise<InstalledAddonRow[]> {
        return executor('organization_addons')
            .join('addons', 'addons.id', 'organization_addons.addon_id')
            .where('organization_addons.organization_id', organizationId)
            .select<InstalledAddonRow[]>(
                'addons.id',
                'addons.slug',
                'addons.name',
                'addons.description',
                'addons.monthly_price',
                'addons.is_active',
                'addons.created_at',
                'organization_addons.installed_at',
            );
    }

    async install(organizationId: string, addonId: string): Promise<void> {
        await this.knex.connection<OrganizationAddonRow>('organization_addons').insert({
            organization_id: organizationId,
            addon_id: addonId,
        });
    }

    async uninstall(organizationId: string, addonId: string): Promise<void> {
        const deleted = await this.knex.connection<OrganizationAddonRow>('organization_addons')
            .where({ organization_id: organizationId, addon_id: addonId })
            .delete();
        if (deleted === 0) throw new NotFoundException('Installed add-on not found');
    }
}

import { ConflictException, Injectable } from '@nestjs/common';
import { isUniqueViolation } from '../common/postgres-error';
import { AddonRepository } from '../database/repositories/addon.repository';
import { OrganizationAddonRepository } from '../database/repositories/organization-addon.repository';
import { OrganizationRepository } from '../database/repositories/organization.repository';
import type {
    AddonResponse,
    InstallAddonResponse,
    InstalledAddonResponse,
    UninstallAddonResponse,
} from './contracts/addon.response';
import type { InstallAddonRequest } from './contracts/install-addon.request';
import { mapAddon, mapInstalledAddon } from './marketplace.mapper';

const ORGANIZATION_ADDON_CONSTRAINT = 'organization_addons_pkey';

@Injectable()
export class MarketplaceService {
    constructor(
        private readonly organizations: OrganizationRepository,
        private readonly addons: AddonRepository,
        private readonly organizationAddons: OrganizationAddonRepository,
    ) {}

    async listAddons(): Promise<AddonResponse[]> {
        return (await this.addons.listActive()).map(mapAddon);
    }

    async listInstalled(organizationId: string): Promise<InstalledAddonResponse[]> {
        await this.organizations.getById(organizationId);
        return (await this.organizationAddons.listInstalled(organizationId)).map(
            mapInstalledAddon,
        );
    }

    async install(
        organizationId: string,
        input: InstallAddonRequest,
    ): Promise<InstallAddonResponse> {
        await this.organizations.getById(organizationId);
        await this.addons.getActiveById(input.addonId);
        try {
            await this.organizationAddons.install(organizationId, input.addonId);
        } catch (error) {
            if (isUniqueViolation(error, ORGANIZATION_ADDON_CONSTRAINT)) {
                throw new ConflictException('Add-on is already installed');
            }
            throw error;
        }
        const installed = await this.organizationAddons.listInstalled(organizationId);
        const addon = installed.find((item) => item.id === input.addonId);
        if (!addon) throw new Error('Installed add-on could not be loaded');
        return mapInstalledAddon(addon);
    }

    async uninstall(
        organizationId: string,
        addonId: string,
    ): Promise<UninstallAddonResponse> {
        await this.organizations.getById(organizationId);
        await this.organizationAddons.uninstall(organizationId, addonId);
        return { removed: true, addonId };
    }
}

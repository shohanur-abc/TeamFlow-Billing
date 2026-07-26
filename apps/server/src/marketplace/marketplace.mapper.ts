import type { AddonRow, InstalledAddonRow } from '../database/database.types';
import type {
    AddonResponse,
    InstalledAddonResponse,
} from './contracts/addon.response';

export function mapAddon(row: AddonRow): AddonResponse {
    return {
        id: row.id,
        slug: row.slug,
        name: row.name,
        description: row.description,
        monthlyPrice: Number(row.monthly_price),
        isActive: row.is_active,
    };
}

export function mapInstalledAddon(row: InstalledAddonRow): InstalledAddonResponse {
    return {
        ...mapAddon(row),
        installedAt:
            row.installed_at instanceof Date
                ? row.installed_at.toISOString()
                : row.installed_at,
    };
}

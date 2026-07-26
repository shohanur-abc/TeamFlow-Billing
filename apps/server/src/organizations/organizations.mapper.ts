import type { OrganizationMemberRow, OrganizationRow } from '../database/database.types';
import type { MemberResponse } from './contracts/member.response';
import type { OrganizationResponse } from './contracts/organization.response';

export function mapMember(row: OrganizationMemberRow): MemberResponse {
    return {
        id: row.id,
        organizationId: row.organization_id,
        name: row.name,
        email: row.email,
        status: row.status,
    };
}

export function mapOrganization(row: OrganizationRow): OrganizationResponse {
    return {
        id: row.id,
        name: row.name,
        billingEmail: row.billing_email,
        subscriptionStatus: row.subscription_status,
        canceledAt: row.canceled_at
            ? row.canceled_at instanceof Date
                ? row.canceled_at.toISOString()
                : row.canceled_at
            : null,
    };
}

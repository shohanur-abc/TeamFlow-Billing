import { Injectable, NotFoundException } from '@nestjs/common';
import { requireRow } from '../assert-row';
import type {
    DatabaseExecutor,
    MemberStatus,
    OrganizationMemberRow,
} from '../database.types';
import { KnexService } from '../knex.service';

export interface CreateMemberRecord {
    organizationId: string;
    name: string;
    email: string;
    status: MemberStatus;
}

@Injectable()
export class MemberRepository {
    constructor(private readonly knex: KnexService) {}

    listByOrganization(organizationId: string): Promise<OrganizationMemberRow[]> {
        return this.knex.connection<OrganizationMemberRow>('organization_members')
            .where({ organization_id: organizationId })
            .orderBy('name', 'asc');
    }

    async create(input: CreateMemberRecord): Promise<OrganizationMemberRow> {
        const rows = await this.knex.connection<OrganizationMemberRow>('organization_members')
            .insert({
                organization_id: input.organizationId,
                name: input.name,
                email: input.email.toLowerCase(),
                status: input.status,
            })
            .returning('*');
        return requireRow(rows[0], 'member');
    }

    async updateStatus(
        organizationId: string,
        memberId: string,
        status: MemberStatus,
    ): Promise<OrganizationMemberRow> {
        const rows = await this.knex.connection<OrganizationMemberRow>('organization_members')
            .where({ id: memberId, organization_id: organizationId })
            .update({ status, updated_at: this.knex.connection.fn.now() })
            .returning('*');
        const member = rows[0];
        if (!member) throw new NotFoundException('Member not found');
        return member;
    }

    async countActive(
        organizationId: string,
        executor: DatabaseExecutor = this.knex.connection,
    ): Promise<number> {
        const result = await executor('organization_members')
            .where({ organization_id: organizationId, status: 'active' })
            .count<{ count: string }[]>({ count: '*' })
            .first();
        return Number(result?.count ?? 0);
    }
}

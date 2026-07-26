import { ConflictException, Injectable } from '@nestjs/common';
import { isUniqueViolation } from '../common/postgres-error';
import { MemberRepository } from '../database/repositories/member.repository';
import { OrganizationRepository } from '../database/repositories/organization.repository';
import type { CreateMemberRequest } from './contracts/create-member.request';
import type {
    CreateMemberResponse,
    MemberResponse,
    UpdateMemberStatusResponse,
} from './contracts/member.response';
import type { CancelSubscriptionResponse } from './contracts/organization.response';
import type { UpdateMemberStatusRequest } from './contracts/update-member-status.request';
import { mapMember, mapOrganization } from './organizations.mapper';

const MEMBER_EMAIL_CONSTRAINT = 'organization_members_org_email_unique';

@Injectable()
export class OrganizationsService {
    constructor(
        private readonly organizations: OrganizationRepository,
        private readonly members: MemberRepository,
    ) {}

    async listMembers(organizationId: string): Promise<MemberResponse[]> {
        await this.organizations.getById(organizationId);
        const members = await this.members.listByOrganization(organizationId);
        return members.map(mapMember);
    }

    async createMember(
        organizationId: string,
        input: CreateMemberRequest,
    ): Promise<CreateMemberResponse> {
        await this.organizations.getById(organizationId);
        try {
            const member = await this.members.create({
                organizationId,
                name: input.name,
                email: input.email,
                status: input.status ?? 'active',
            });
            return mapMember(member);
        } catch (error) {
            if (isUniqueViolation(error, MEMBER_EMAIL_CONSTRAINT)) {
                throw new ConflictException(
                    'A member with this email already exists in the organization',
                );
            }
            throw error;
        }
    }

    async updateMemberStatus(
        organizationId: string,
        memberId: string,
        input: UpdateMemberStatusRequest,
    ): Promise<UpdateMemberStatusResponse> {
        await this.organizations.getById(organizationId);
        const member = await this.members.updateStatus(
            organizationId,
            memberId,
            input.status,
        );
        return mapMember(member);
    }

    async cancelSubscription(
        organizationId: string,
    ): Promise<CancelSubscriptionResponse> {
        const organization = await this.organizations.getById(organizationId);
        if (organization.subscription_status === 'canceled') {
            throw new ConflictException('Subscription is already canceled');
        }
        return mapOrganization(
            await this.organizations.cancel(organizationId),
        );
    }
}

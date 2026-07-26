import { ConflictException, Injectable } from '@nestjs/common';
import { isUniqueViolation } from '../common/postgres-error';
import { CreditUsageRepository } from '../database/repositories/credit-usage.repository';
import { OrganizationRepository } from '../database/repositories/organization.repository';
import { mapCreditUsage } from './billing.mapper';
import type { CreateCreditUsageRequest } from './contracts/create-credit-usage.request';
import type { CreateCreditUsageResponse } from './contracts/billing.response';

const CREDIT_REFERENCE_CONSTRAINT = 'credit_usage_org_ref_unique';

@Injectable()
export class CreditUsageService {
    constructor(
        private readonly organizations: OrganizationRepository,
        private readonly creditUsage: CreditUsageRepository,
    ) {}

    async record(
        organizationId: string,
        input: CreateCreditUsageRequest,
    ): Promise<CreateCreditUsageResponse> {
        await this.organizations.getById(organizationId);
        try {
            const usage = await this.creditUsage.create({
                organizationId,
                amount: input.amount,
                source: input.source,
                referenceId: input.referenceId,
                eventTimestamp: new Date(),
            });
            return mapCreditUsage(usage);
        } catch (error) {
            if (isUniqueViolation(error, CREDIT_REFERENCE_CONSTRAINT)) {
                throw new ConflictException(
                    'referenceId already exists for this organization',
                );
            }
            throw error;
        }
    }
}

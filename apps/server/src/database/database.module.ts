import { Global, Module } from '@nestjs/common';
import { AddonRepository } from './repositories/addon.repository';
import { CreditUsageRepository } from './repositories/credit-usage.repository';
import { InvoiceRepository } from './repositories/invoice.repository';
import { MemberRepository } from './repositories/member.repository';
import { OrganizationAddonRepository } from './repositories/organization-addon.repository';
import { OrganizationRepository } from './repositories/organization.repository';
import { KnexService } from './knex.service';

@Global()
@Module({
    providers: [
        KnexService,
        OrganizationRepository,
        MemberRepository,
        CreditUsageRepository,
        InvoiceRepository,
        AddonRepository,
        OrganizationAddonRepository,
    ],
    exports: [
        KnexService,
        OrganizationRepository,
        MemberRepository,
        CreditUsageRepository,
        InvoiceRepository,
        AddonRepository,
        OrganizationAddonRepository,
    ],
})
export class DatabaseModule {}

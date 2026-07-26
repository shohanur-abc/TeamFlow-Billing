import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ScheduleModule } from '@nestjs/schedule';
import { BillingModule } from './billing/billing.module';
import { DatabaseModule } from './database/database.module';
import { MailModule } from './mail/mail.module';
import { MarketplaceModule } from './marketplace/marketplace.module';
import { OrganizationsModule } from './organizations/organizations.module';
import { SchedulingModule } from './scheduling/scheduling.module';

@Module({
    imports: [
        ConfigModule.forRoot({ isGlobal: true }),
        ScheduleModule.forRoot(),
        DatabaseModule,
        MailModule,
        OrganizationsModule,
        MarketplaceModule,
        BillingModule,
        SchedulingModule,
    ],
})
export class AppModule {}

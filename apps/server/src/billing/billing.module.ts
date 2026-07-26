import { Module } from '@nestjs/common';
import { BillingController } from './billing.controller';
import { CreditUsageService } from './credit-usage.service';
import { InvoiceService } from './invoice.service';

@Module({
    controllers: [BillingController],
    providers: [CreditUsageService, InvoiceService],
    exports: [InvoiceService],
})
export class BillingModule {}

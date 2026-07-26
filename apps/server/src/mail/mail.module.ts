import { Global, Module } from '@nestjs/common';
import { BillingMailService } from './billing-mail.service';

@Global()
@Module({
    providers: [BillingMailService],
    exports: [BillingMailService],
})
export class MailModule {}

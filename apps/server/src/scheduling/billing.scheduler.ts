import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Cron } from '@nestjs/schedule';
import { InvoiceService } from '../billing/invoice.service';

@Injectable()
export class BillingScheduler {
    private readonly logger = new Logger(BillingScheduler.name);
    private isRunning = false;

    constructor(
        private readonly config: ConfigService,
        private readonly invoices: InvoiceService,
    ) {}

    @Cron('0 5 0 * * *', { timeZone: 'UTC' })
    async generateDueInvoices(): Promise<void> {
        if (this.config.get<string>('BILLING_CRON_ENABLED', 'true') !== 'true') {
            return;
        }
        if (this.isRunning) {
            this.logger.warn('Skipping overlapping billing scheduler run');
            return;
        }

        this.isRunning = true;
        try {
            const count = await this.invoices.generateDueInvoices();
            this.logger.log(`Billing scheduler completed; generated ${count} invoice(s)`);
        } catch (error) {
            this.logger.error(
                'Billing scheduler failed',
                error instanceof Error ? error.stack : String(error),
            );
        } finally {
            this.isRunning = false;
        }
    }
}

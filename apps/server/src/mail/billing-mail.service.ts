import { Injectable, Logger, type OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import nodemailer, { type Transporter } from 'nodemailer';
import type { InvoiceResponse } from '../billing/contracts/billing.response';

function escapeHtml(value: string): string {
    return value
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
        .replaceAll('"', '&quot;')
        .replaceAll("'", '&#039;');
}

function formatMoney(amount: number, currency: string): string {
    return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency,
    }).format(amount);
}

export interface InvoiceEmailContent {
    subject: string;
    text: string;
    html: string;
}

export function buildInvoiceEmailContent(
    organizationName: string,
    invoice: InvoiceResponse,
): InvoiceEmailContent {
    const itemLines = invoice.items.map(
        (item) =>
            `${item.description}: ${item.quantity} × ${formatMoney(item.unitAmount, invoice.currency)} = ${formatMoney(item.amount, invoice.currency)}`,
    );
    const itemRows = invoice.items
        .map((item) => `
                <tr>
                    <td style="padding:8px 0">${escapeHtml(item.description)}</td>
                    <td style="padding:8px 0;text-align:center">${item.quantity}</td>
                    <td style="padding:8px 0;text-align:right">${escapeHtml(formatMoney(item.amount, invoice.currency))}</td>
                </tr>`,
        )
        .join('');

    return {
        subject: `TeamFlow invoice ${invoice.billingPeriodStart} – ${invoice.billingPeriodEnd}`,
        text: [
            `Hello ${organizationName},`,
            '',
            `Your TeamFlow invoice for ${invoice.billingPeriodStart} through ${invoice.billingPeriodEnd} has been issued.`,
            '',
            ...itemLines,
            '',
            `Total: ${formatMoney(invoice.total, invoice.currency)}`,
            `Due: ${invoice.dueAt}`,
        ].join('\n'),
        html: `
            <div style="font-family:Arial,sans-serif;max-width:640px;margin:auto;color:#111827">
                <h1 style="font-size:22px">TeamFlow invoice</h1>
                <p>Hello ${escapeHtml(organizationName)},</p>
                <p>Your invoice for <strong>${escapeHtml(invoice.billingPeriodStart)}</strong> through <strong>${escapeHtml(invoice.billingPeriodEnd)}</strong> has been issued.</p>
                <table style="width:100%;border-collapse:collapse;margin:24px 0">
                    <thead>
                        <tr style="border-bottom:1px solid #d1d5db">
                            <th style="padding:8px 0;text-align:left">Item</th>
                            <th style="padding:8px 0;text-align:center">Quantity</th>
                            <th style="padding:8px 0;text-align:right">Amount</th>
                        </tr>
                    </thead>
                    <tbody>${itemRows}</tbody>
                    <tfoot>
                        <tr style="border-top:1px solid #d1d5db">
                            <th colspan="2" style="padding:12px 0;text-align:left">Total</th>
                            <th style="padding:12px 0;text-align:right">${escapeHtml(formatMoney(invoice.total, invoice.currency))}</th>
                        </tr>
                    </tfoot>
                </table>
                <p>Due: ${escapeHtml(invoice.dueAt)}</p>
            </div>`,
    };
}

@Injectable()
export class BillingMailService implements OnModuleInit {
    private readonly logger = new Logger(BillingMailService.name);
    private readonly transporter: Transporter | null;

    constructor(private readonly config: ConfigService) {
        const host = this.config.get<string>('SMTP_HOST');
        this.transporter = host
            ? nodemailer.createTransport({
                host,
                port: Number(this.config.get<string>('SMTP_PORT') ?? 587),
                secure: this.config.get<string>('SMTP_SECURE') === 'true',
                requireTLS: this.config.get<string>('SMTP_REQUIRE_TLS') === 'true',
                auth: this.config.get<string>('SMTP_USER')
                    ? {
                        user: this.config.get<string>('SMTP_USER'),
                        pass: this.config.get<string>('SMTP_PASSWORD'),
                    }
                    : undefined,
            })
            : null;
    }

    async onModuleInit(): Promise<void> {
        if (
            !this.transporter ||
            this.config.get<string>('SMTP_VERIFY_ON_START', 'false') !== 'true'
        ) {
            return;
        }

        try {
            await this.transporter.verify();
            this.logger.log('SMTP connection verified');
        } catch (error) {
            this.logger.error(
                'SMTP verification failed; invoice generation will continue and delivery errors will be logged',
                error instanceof Error ? error.stack : String(error),
            );
        }
    }

    async sendInvoice(
        recipient: string,
        organizationName: string,
        invoice: InvoiceResponse,
    ): Promise<void> {
        if (!this.transporter) {
            this.logger.log(
                `Invoice email would be sent to ${organizationName} (${recipient}) for ${formatMoney(invoice.total, invoice.currency)}`,
            );
            return;
        }

        const content = buildInvoiceEmailContent(organizationName, invoice);
        await this.transporter.sendMail({
            from:
                this.config.get<string>('SMTP_FROM') ??
                'TeamFlow Billing <billing@teamflow.local>',
            to: recipient,
            ...content,
        });
    }
}

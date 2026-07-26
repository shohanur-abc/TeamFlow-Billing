import { Injectable } from '@nestjs/common';
import { requireRow } from '../assert-row';
import type {
    DatabaseExecutor,
    InvoiceItemRow,
    InvoiceRow,
} from '../database.types';
import { KnexService } from '../knex.service';

export interface CreateInvoiceRecord {
    organizationId: string;
    billingPeriodStart: string;
    billingPeriodEnd: string;
    subtotal: number;
    total: number;
    currency: string;
    dueAt: Date;
}

export interface CreateInvoiceItemRecord {
    type: InvoiceItemRow['type'];
    description: string;
    quantity: number;
    unitAmount: number;
    amount: number;
    metadata?: Record<string, unknown>;
    sortOrder: number;
}

export interface InvoiceWithItems {
    invoice: InvoiceRow;
    items: InvoiceItemRow[];
}

@Injectable()
export class InvoiceRepository {
    constructor(private readonly knex: KnexService) {}

    async listByOrganization(
        organizationId: string,
        page: number,
        limit: number,
    ): Promise<{ records: InvoiceWithItems[]; total: number }> {
        const offset = (page - 1) * limit;
        const [countRow, invoices] = await Promise.all([
            this.knex.connection('invoices')
                .where({ organization_id: organizationId })
                .count<{ count: string }[]>({ count: '*' })
                .first(),
            this.knex.connection<InvoiceRow>('invoices')
                .where({ organization_id: organizationId })
                .orderBy('billing_period_start', 'desc')
                .limit(limit)
                .offset(offset),
        ]);

        const ids = invoices.map((invoice) => invoice.id);
        const items = ids.length
            ? await this.knex.connection<InvoiceItemRow>('invoice_items')
                .whereIn('invoice_id', ids)
                .orderBy([{ column: 'invoice_id' }, { column: 'sort_order' }])
            : [];
        const byInvoice = new Map<string, InvoiceItemRow[]>();
        for (const item of items) {
            const current = byInvoice.get(item.invoice_id) ?? [];
            current.push(item);
            byInvoice.set(item.invoice_id, current);
        }

        return {
            records: invoices.map((invoice) => ({
                invoice,
                items: byInvoice.get(invoice.id) ?? [],
            })),
            total: Number(countRow?.count ?? 0),
        };
    }

    async findByPeriod(
        organizationId: string,
        periodStart: string,
        periodEnd: string,
        executor: DatabaseExecutor = this.knex.connection,
    ): Promise<InvoiceRow | undefined> {
        return executor<InvoiceRow>('invoices')
            .where({
                organization_id: organizationId,
                billing_period_start: periodStart,
                billing_period_end: periodEnd,
            })
            .first();
    }

    async createWithItems(
        invoiceInput: CreateInvoiceRecord,
        items: CreateInvoiceItemRecord[],
        executor: DatabaseExecutor,
    ): Promise<InvoiceWithItems> {
        const invoiceRows = await executor<InvoiceRow>('invoices')
            .insert({
                organization_id: invoiceInput.organizationId,
                billing_period_start: invoiceInput.billingPeriodStart,
                billing_period_end: invoiceInput.billingPeriodEnd,
                subtotal: invoiceInput.subtotal,
                total: invoiceInput.total,
                currency: invoiceInput.currency,
                due_at: invoiceInput.dueAt,
            })
            .returning('*');
        const invoice = requireRow(invoiceRows[0], 'invoice');

        const itemRows = items.length
            ? await executor<InvoiceItemRow>('invoice_items')
                .insert(
                    items.map((item) => ({
                        invoice_id: invoice.id,
                        type: item.type,
                        description: item.description,
                        quantity: item.quantity,
                        unit_amount: item.unitAmount,
                        amount: item.amount,
                        metadata: item.metadata ?? {},
                        sort_order: item.sortOrder,
                    })),
                )
                .returning('*')
            : [];

        return { invoice, items: itemRows };
    }
}

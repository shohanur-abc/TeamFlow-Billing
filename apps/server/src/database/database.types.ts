import type { Knex } from 'knex';

export type DatabaseExecutor = Knex | Knex.Transaction;
export type DatabaseMoney = string | number;
export type DatabaseDate = string | Date;
export type MemberStatus = 'active' | 'inactive';
export type SubscriptionStatus = 'active' | 'canceled';
export type InvoiceStatus = 'issued';
export type InvoiceItemType =
    | 'base'
    | 'member_overage'
    | 'credit_overage'
    | 'addon';

export interface OrganizationRow {
    id: string;
    name: string;
    billing_email: string;
    base_price: DatabaseMoney;
    included_members: number;
    price_per_extra_member: DatabaseMoney;
    included_credits: number;
    price_per_extra_credit_unit: DatabaseMoney;
    billing_period_start: DatabaseDate;
    billing_period_end: DatabaseDate;
    subscription_status: SubscriptionStatus;
    canceled_at: Date | string | null;
    created_at: Date | string;
    updated_at: Date | string;
}

export interface OrganizationMemberRow {
    id: string;
    organization_id: string;
    name: string;
    email: string;
    status: MemberStatus;
    created_at: Date | string;
    updated_at: Date | string;
}

export interface CreditUsageRow {
    id: string;
    organization_id: string;
    amount: number;
    source: string;
    reference_id: string;
    event_timestamp: Date | string;
    created_at: Date | string;
}

export interface AddonRow {
    id: string;
    slug: string;
    name: string;
    description: string;
    monthly_price: DatabaseMoney;
    is_active: boolean;
    created_at: Date | string;
}

export interface OrganizationAddonRow {
    organization_id: string;
    addon_id: string;
    installed_at: Date | string;
}

export interface InstalledAddonRow extends AddonRow {
    installed_at: Date | string;
}

export interface InvoiceRow {
    id: string;
    organization_id: string;
    billing_period_start: DatabaseDate;
    billing_period_end: DatabaseDate;
    subtotal: DatabaseMoney;
    total: DatabaseMoney;
    currency: string;
    status: InvoiceStatus;
    issued_at: Date | string;
    due_at: Date | string;
}

export interface InvoiceItemRow {
    id: string;
    invoice_id: string;
    type: InvoiceItemType;
    description: string;
    quantity: number;
    unit_amount: DatabaseMoney;
    amount: DatabaseMoney;
    metadata: unknown;
    sort_order: number;
}

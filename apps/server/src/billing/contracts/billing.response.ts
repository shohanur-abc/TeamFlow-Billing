import { ApiProperty } from '@nestjs/swagger';
import type { InvoiceItemType, InvoiceStatus } from '../../database/database.types';

export class CreditUsageResponse {
    @ApiProperty({ format: 'uuid' })
    id!: string;

    @ApiProperty({ format: 'uuid' })
    organizationId!: string;

    @ApiProperty({ example: 500 })
    amount!: number;

    @ApiProperty({ example: 'ai-summary' })
    source!: string;

    @ApiProperty({ example: 'usage-123' })
    referenceId!: string;

    @ApiProperty({ format: 'date-time' })
    eventTimestamp!: string;
}

export class CreateCreditUsageResponse extends CreditUsageResponse {}

export class PlanSummaryResponse {
    @ApiProperty({ example: 99 })
    basePrice!: number;

    @ApiProperty({ example: 5 })
    includedMembers!: number;

    @ApiProperty({ example: 10 })
    pricePerExtraMember!: number;

    @ApiProperty({ example: 10000 })
    includedCredits!: number;

    @ApiProperty({ example: 2 })
    pricePerExtraCreditUnit!: number;
}

export class UsageSummaryResponse {
    @ApiProperty({ example: 8 })
    activeMemberCount!: number;

    @ApiProperty({ example: 14500 })
    totalCreditsUsed!: number;
}

export class ChargeBreakdownResponse {
    @ApiProperty({ example: 99 })
    basePrice!: number;

    @ApiProperty({ example: 3 })
    memberOverageCount!: number;

    @ApiProperty({ example: 30 })
    memberOverageAmount!: number;

    @ApiProperty({ example: 14500 })
    totalCreditsUsed!: number;

    @ApiProperty({ example: 4500 })
    extraCredits!: number;

    @ApiProperty({ example: 5 })
    creditOverageUnits!: number;

    @ApiProperty({ example: 10 })
    creditOverageAmount!: number;

    @ApiProperty({ example: 0 })
    addonAmount!: number;
}

export class UpcomingInvoiceResponse {
    @ApiProperty({ format: 'uuid' })
    organizationId!: string;

    @ApiProperty({ example: 'Acme Inc.' })
    organizationName!: string;

    @ApiProperty({ format: 'date', example: '2026-07-12' })
    billingPeriodStart!: string;

    @ApiProperty({ format: 'date', example: '2026-08-11' })
    billingPeriodEnd!: string;

    @ApiProperty({ type: PlanSummaryResponse })
    plan!: PlanSummaryResponse;

    @ApiProperty({ type: UsageSummaryResponse })
    usage!: UsageSummaryResponse;

    @ApiProperty({ type: ChargeBreakdownResponse })
    chargeBreakdown!: ChargeBreakdownResponse;

    @ApiProperty({ example: 139 })
    total!: number;

    @ApiProperty({ example: 'USD' })
    currency!: string;
}

export class InvoiceItemResponse {
    @ApiProperty({ format: 'uuid' })
    id!: string;

    @ApiProperty({ enum: ['base', 'member_overage', 'credit_overage', 'addon'] })
    type!: InvoiceItemType;

    @ApiProperty({ example: '3 additional active members' })
    description!: string;

    @ApiProperty({ example: 3 })
    quantity!: number;

    @ApiProperty({ example: 10 })
    unitAmount!: number;

    @ApiProperty({ example: 30 })
    amount!: number;
}

export class InvoiceResponse {
    @ApiProperty({ format: 'uuid' })
    id!: string;

    @ApiProperty({ format: 'uuid' })
    organizationId!: string;

    @ApiProperty({ format: 'date' })
    billingPeriodStart!: string;

    @ApiProperty({ format: 'date' })
    billingPeriodEnd!: string;

    @ApiProperty({ type: [InvoiceItemResponse] })
    items!: InvoiceItemResponse[];

    @ApiProperty({ example: 139 })
    subtotal!: number;

    @ApiProperty({ example: 139 })
    total!: number;

    @ApiProperty({ example: 'USD' })
    currency!: string;

    @ApiProperty({ enum: ['issued'], example: 'issued' })
    status!: InvoiceStatus;

    @ApiProperty({ format: 'date-time' })
    issuedAt!: string;

    @ApiProperty({ format: 'date-time' })
    dueAt!: string;
}

export class GenerateInvoiceResponse extends InvoiceResponse {}

export class InvoicePageResponse {
    @ApiProperty({ type: [InvoiceResponse] })
    items!: InvoiceResponse[];

    @ApiProperty({ example: 1 })
    page!: number;

    @ApiProperty({ example: 10 })
    limit!: number;

    @ApiProperty({ example: 1 })
    total!: number;

    @ApiProperty({ example: 1 })
    totalPages!: number;
}

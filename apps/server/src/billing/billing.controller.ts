import { Body, Controller, Get, Param, ParseUUIDPipe, Post, Query } from '@nestjs/common';
import { ApiConflictResponse, ApiCreatedResponse, ApiOkResponse, ApiOperation, ApiTags, } from '@nestjs/swagger';
import { CreateCreditUsageResponse, GenerateInvoiceResponse, InvoicePageResponse, UpcomingInvoiceResponse, } from './contracts/billing.response';
import { CreateCreditUsageRequest } from './contracts/create-credit-usage.request';
import { GenerateInvoiceRequest } from './contracts/generate-invoice.request';
import { ListInvoicesRequest } from './contracts/list-invoices.request';
import { CreditUsageService } from './credit-usage.service';
import { InvoiceService } from './invoice.service';

@ApiTags('Billing')
@Controller('organizations/:organizationId')
export class BillingController {
    constructor(
        private readonly creditUsage: CreditUsageService,
        private readonly invoices: InvoiceService,
    ) {}

    @Post('credit-usage')
    @ApiOperation({ summary: 'Record an idempotent credit usage event' })
    @ApiCreatedResponse({ type: CreateCreditUsageResponse })
    @ApiConflictResponse({ description: 'referenceId already exists' })
    createCreditUsage(
        @Param('organizationId', ParseUUIDPipe) organizationId: string,
        @Body() input: CreateCreditUsageRequest,
    ): Promise<CreateCreditUsageResponse> {
        return this.creditUsage.record(organizationId, input);
    }

    @Get('billing/upcoming-invoice')
    @ApiOperation({ summary: 'Preview the current billing period' })
    @ApiOkResponse({ type: UpcomingInvoiceResponse })
    getUpcomingInvoice(
        @Param('organizationId', ParseUUIDPipe) organizationId: string,
    ): Promise<UpcomingInvoiceResponse> {
        return this.invoices.getUpcoming(organizationId);
    }

    @Get('invoices')
    @ApiOperation({ summary: 'List paginated invoice history' })
    @ApiOkResponse({ type: InvoicePageResponse })
    listInvoices(
        @Param('organizationId', ParseUUIDPipe) organizationId: string,
        @Query() query: ListInvoicesRequest,
    ): Promise<InvoicePageResponse> {
        return this.invoices.list(organizationId, query.page, query.limit);
    }

    @Post('invoices/generate')
    @ApiOperation({ summary: 'Generate an invoice manually' })
    @ApiCreatedResponse({ type: GenerateInvoiceResponse })
    @ApiConflictResponse({ description: 'Invoice already exists for the period' })
    generateInvoice(
        @Param('organizationId', ParseUUIDPipe) organizationId: string,
        @Query() query: GenerateInvoiceRequest,
    ): Promise<GenerateInvoiceResponse> {
        return this.invoices.generate(organizationId, query.targetPeriod);
    }
}

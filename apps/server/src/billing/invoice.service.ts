import { BadRequestException, ConflictException, Injectable, Logger, } from '@nestjs/common';
import { addUtcDays, buildAnchoredBillingPeriod, toDateOnly } from '../common/date-only';
import { isUniqueViolation } from '../common/postgres-error';
import type { DatabaseExecutor, OrganizationRow } from '../database/database.types';
import { KnexService } from '../database/knex.service';
import { CreditUsageRepository } from '../database/repositories/credit-usage.repository';
import { type CreateInvoiceItemRecord, InvoiceRepository, } from '../database/repositories/invoice.repository';
import { MemberRepository } from '../database/repositories/member.repository';
import { OrganizationAddonRepository } from '../database/repositories/organization-addon.repository';
import { OrganizationRepository } from '../database/repositories/organization.repository';
import { BillingMailService } from '../mail/billing-mail.service';
import { mapChargeBreakdown, mapInvoice, mapPlan, toBillingPlanInput } from './billing.mapper';
import type {
    GenerateInvoiceResponse,
    InvoicePageResponse,
    UpcomingInvoiceResponse,
} from './contracts/billing.response';
import { calculateInvoice, type BillingAddonInput } from './domain/billing-calculator';

const INVOICE_PERIOD_CONSTRAINT = 'invoices_org_period_unique';
const CURRENCY = 'USD';

@Injectable()
export class InvoiceService {
    private readonly logger = new Logger(InvoiceService.name);

    constructor(
        private readonly knex: KnexService,
        private readonly organizations: OrganizationRepository,
        private readonly members: MemberRepository,
        private readonly creditUsage: CreditUsageRepository,
        private readonly organizationAddons: OrganizationAddonRepository,
        private readonly invoices: InvoiceRepository,
        private readonly mail: BillingMailService,
    ) {}

    async getUpcoming(organizationId: string): Promise<UpcomingInvoiceResponse> {
        const organization = await this.organizations.getById(organizationId);
        const periodStart = toDateOnly(organization.billing_period_start);
        const periodEnd = toDateOnly(organization.billing_period_end);
        const [usage, addons] = await Promise.all([
            this.getUsage(organizationId, periodStart, periodEnd),
            this.getAddons(organizationId),
        ]);
        const calculation = calculateInvoice(
            toBillingPlanInput(organization),
            usage,
            addons,
        );

        return {
            organizationId: organization.id,
            organizationName: organization.name,
            billingPeriodStart: periodStart,
            billingPeriodEnd: periodEnd,
            plan: mapPlan(organization),
            usage,
            chargeBreakdown: mapChargeBreakdown(calculation),
            total: calculation.total,
            currency: CURRENCY,
        };
    }

    async list(
        organizationId: string,
        page: number,
        limit: number,
    ): Promise<InvoicePageResponse> {
        await this.organizations.getById(organizationId);
        const result = await this.invoices.listByOrganization(
            organizationId,
            page,
            limit,
        );
        return {
            items: result.records.map(({ invoice, items }) => mapInvoice(invoice, items)),
            page,
            limit,
            total: result.total,
            totalPages: Math.ceil(result.total / limit),
        };
    }

    async generate(
        organizationId: string,
        targetPeriod?: string,
        advanceCurrentPeriod = false,
    ): Promise<GenerateInvoiceResponse> {
        let organizationForEmail: OrganizationRow | undefined;
        try {
            const generated = await this.knex.connection.transaction(async (transaction) => {
                const organization = await this.organizations.getById(
                    organizationId,
                    transaction,
                );
                organizationForEmail = organization;
                const period = targetPeriod
                    ? this.parseTargetPeriod(
                        targetPeriod,
                        toDateOnly(organization.billing_period_start),
                    )
                    : {
                        periodStart: toDateOnly(organization.billing_period_start),
                        periodEnd: toDateOnly(organization.billing_period_end),
                    };

                const existing = await this.invoices.findByPeriod(
                    organizationId,
                    period.periodStart,
                    period.periodEnd,
                    transaction,
                );
                if (existing) {
                    throw new ConflictException(
                        'Invoice already exists for this billing period',
                    );
                }

                const [usage, addons] = await Promise.all([
                    this.getUsage(
                        organizationId,
                        period.periodStart,
                        period.periodEnd,
                        transaction,
                    ),
                    this.getAddons(organizationId, transaction),
                ]);
                const calculation = calculateInvoice(
                    toBillingPlanInput(organization),
                    usage,
                    addons,
                );
                const dueAt = new Date();
                dueAt.setUTCDate(dueAt.getUTCDate() + 14);
                const created = await this.invoices.createWithItems(
                    {
                        organizationId,
                        billingPeriodStart: period.periodStart,
                        billingPeriodEnd: period.periodEnd,
                        subtotal: calculation.total,
                        total: calculation.total,
                        currency: CURRENCY,
                        dueAt,
                    },
                    this.buildInvoiceItems(organization, calculation, addons),
                    transaction,
                );

                const currentPeriodMatchesGeneratedPeriod =
                    toDateOnly(organization.billing_period_start) === period.periodStart &&
                    toDateOnly(organization.billing_period_end) === period.periodEnd;
                if (advanceCurrentPeriod && currentPeriodMatchesGeneratedPeriod) {
                    await this.organizations.advanceBillingPeriod(
                        organization,
                        transaction,
                    );
                }

                return mapInvoice(created.invoice, created.items);
            });

            if (organizationForEmail) {
                await this.mail.sendInvoice(
                    organizationForEmail.billing_email,
                    organizationForEmail.name,
                    generated,
                ).catch((error: unknown) => {
                    this.logger.error(
                        'Invoice generated, but email delivery failed',
                        error instanceof Error ? error.stack : String(error),
                    );
                });
            }
            return generated;
        } catch (error) {
            if (error instanceof ConflictException) throw error;
            if (isUniqueViolation(error, INVOICE_PERIOD_CONSTRAINT)) {
                throw new ConflictException(
                    'Invoice already exists for this billing period',
                );
            }
            throw error;
        }
    }

    async generateDueInvoices(today = toDateOnly(new Date())): Promise<number> {
        const dueOrganizations = await this.organizations.listDueForBilling(today);
        let generatedCount = 0;

        for (const dueOrganization of dueOrganizations) {
            // Catch up every missed period in one scheduler run. The upper bound
            // protects the worker from malformed dates causing an infinite loop.
            for (let periodIndex = 0; periodIndex < 120; periodIndex += 1) {
                const current = await this.organizations.getById(dueOrganization.id);
                if (toDateOnly(current.billing_period_end) >= today) break;

                try {
                    await this.generate(current.id, undefined, true);
                    generatedCount += 1;
                } catch (error) {
                    if (error instanceof ConflictException) {
                        this.logger.warn(
                            `Invoice already exists for organization ${current.id}; advancing its billing period`,
                        );
                        await this.knex.connection.transaction(async (transaction) => {
                            const lockedCurrent = await this.organizations.getById(
                                current.id,
                                transaction,
                            );
                            const stillOnDuplicatePeriod =
                                toDateOnly(lockedCurrent.billing_period_start) ===
                                    toDateOnly(current.billing_period_start) &&
                                toDateOnly(lockedCurrent.billing_period_end) ===
                                    toDateOnly(current.billing_period_end);
                            if (stillOnDuplicatePeriod) {
                                await this.organizations.advanceBillingPeriod(
                                    lockedCurrent,
                                    transaction,
                                );
                            }
                        });
                        continue;
                    }

                    this.logger.error(
                        `Failed to generate invoice for organization ${current.id}`,
                        error instanceof Error ? error.stack : String(error),
                    );
                    break;
                }
            }
        }

        return generatedCount;
    }

    private async getUsage(
        organizationId: string,
        periodStart: string,
        periodEnd: string,
        executor: DatabaseExecutor = this.knex.connection,
    ): Promise<{ activeMemberCount: number; totalCreditsUsed: number }> {
        const [activeMemberCount, totalCreditsUsed] = await Promise.all([
            this.members.countActive(organizationId, executor),
            this.creditUsage.sumForPeriod(
                organizationId,
                periodStart,
                addUtcDays(periodEnd, 1),
                executor,
            ),
        ]);
        return { activeMemberCount, totalCreditsUsed };
    }

    private async getAddons(
        organizationId: string,
        executor: DatabaseExecutor = this.knex.connection,
    ): Promise<BillingAddonInput[]> {
        const addons = await this.organizationAddons.listInstalled(
            organizationId,
            executor,
        );
        return addons.map((addon) => ({
            id: addon.id,
            name: addon.name,
            monthlyPrice: addon.monthly_price,
        }));
    }

    private buildInvoiceItems(
        organization: OrganizationRow,
        calculation: ReturnType<typeof calculateInvoice>,
        addons: BillingAddonInput[],
    ): CreateInvoiceItemRecord[] {
        const items: CreateInvoiceItemRecord[] = [
            {
                type: 'base',
                description: 'TeamFlow monthly plan',
                quantity: 1,
                unitAmount: calculation.basePrice,
                amount: calculation.basePrice,
                sortOrder: 10,
            },
        ];
        if (calculation.memberOverageCount > 0) {
            items.push({
                type: 'member_overage',
                description: `${calculation.memberOverageCount} additional active member${calculation.memberOverageCount === 1 ? '' : 's'}`,
                quantity: calculation.memberOverageCount,
                unitAmount: Number(organization.price_per_extra_member),
                amount: calculation.memberOverageAmount,
                metadata: { includedMembers: organization.included_members },
                sortOrder: 20,
            });
        }
        if (calculation.creditOverageUnits > 0) {
            items.push({
                type: 'credit_overage',
                description: `${calculation.creditOverageUnits} additional credit unit${calculation.creditOverageUnits === 1 ? '' : 's'}`,
                quantity: calculation.creditOverageUnits,
                unitAmount: Number(organization.price_per_extra_credit_unit),
                amount: calculation.creditOverageAmount,
                metadata: {
                    includedCredits: organization.included_credits,
                    totalCreditsUsed: calculation.totalCreditsUsed,
                },
                sortOrder: 30,
            });
        }
        addons.forEach((addon, index) => {
            items.push({
                type: 'addon',
                description: addon.name,
                quantity: 1,
                unitAmount: Number(addon.monthlyPrice),
                amount: Number(addon.monthlyPrice),
                metadata: { addonId: addon.id },
                sortOrder: 100 + index,
            });
        });
        return items;
    }

    private parseTargetPeriod(
        targetPeriod: string,
        anchorDate: string,
    ): { periodStart: string; periodEnd: string } {
        try {
            return buildAnchoredBillingPeriod(targetPeriod, anchorDate);
        } catch (error) {
            throw new BadRequestException(
                error instanceof Error ? error.message : 'Invalid targetPeriod',
            );
        }
    }
}

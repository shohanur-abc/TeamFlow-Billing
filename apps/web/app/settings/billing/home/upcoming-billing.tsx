"use client"
import { Box } from "@workspace/ui/components/box"
import { Separator } from "@workspace/ui/components/separator"
import { RiFileList3Line } from "@remixicon/react"
import { DEMO_ORGANIZATION_ID, formatCurrency, formatDate } from "@/lib/billing"
import { Button } from "@workspace/ui/components/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@workspace/ui/components/card"
import { BoxTableCell, Table, TableBody, TableRow } from "@workspace/ui/components/table"
import { useUpcomingBilling } from "@/hooks/use-upcoming-billing"

type UpcomingBilling = ReturnType<typeof useUpcomingBilling>

export function UpcomingBillingSection() {
    const b = useUpcomingBilling()

    return (
        <Box query={b.upcoming} errorMessage="Could not load the upcoming invoice.">
            <BillingMetrics preview={b.preview} />
            <div className="mt-4 grid gap-4 @lg:grid-cols-[1.2fr_0.8fr] *:min-w-0">
                <UpcomingInvoiceCard
                    generate={b.generate}
                    isSubscriptionCanceled={b.isSubscriptionCanceled}
                    preview={b.preview}
                    upcoming={b.upcoming}
                />
                <PlanRulesCard
                    cancel={b.cancel}
                    isSubscriptionCanceled={b.isSubscriptionCanceled}
                    preview={b.preview}
                    upcoming={b.upcoming}
                />
            </div>
        </Box>
    )
}

/**
 * BillingMetrics component displays the billing metrics for the upcoming invoice.
 */
function BillingMetrics({ preview }: BillingMetricsProps) {
    return (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <MetricCard label="Monthly base" value={formatCurrency(preview.plan.basePrice, preview.currency)} />
            <MetricCard
                label="Active members"
                value={String(preview.usage.activeMemberCount)}
                detail={`${preview.plan.includedMembers} included`}
            />
            <MetricCard
                label="Credits used"
                value={preview.usage.totalCreditsUsed.toLocaleString("en-US")}
                detail={`${preview.plan.includedCredits.toLocaleString("en-US")} included`}
            />
            <MetricCard
                label="Upcoming total"
                value={formatCurrency(preview.total, preview.currency)}
                detail={`${formatDate(preview.billingPeriodStart)} - ${formatDate(preview.billingPeriodEnd)}`}
                emphasized
            />
        </div>
    )
}

function MetricCard({ label, value, detail, emphasized = false }: MetricCardProps) {
    return (
        <Card className={emphasized ? "border bg-secondary/80" : undefined}>
            <CardContent className="p-5">
                <Box.p className="text-sm text-muted-foreground">{label}</Box.p>
                <Box.p className="mt-2 text-2xl font-semibold tracking-tight">{value}</Box.p>
                {detail && <Box.p className="mt-1 text-xs text-muted-foreground">{detail}</Box.p>}
            </CardContent>
        </Card>
    )
}

/**
 * UpcomingInvoiceCard displays the upcoming invoice details and allows generating an invoice.
 */
function UpcomingInvoiceCard({ generate, isSubscriptionCanceled, preview, upcoming }: UpcomingInvoiceCardProps) {
    return (
        <Card>
            <CardHeader>
                <CardTitle>Upcoming invoice</CardTitle>
                <CardDescription>Estimated charges if the current period were invoiced now.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                <Table>
                    <TableBody>
                        <TableRow>
                            <BoxTableCell className="text-muted-foreground">Base plan</BoxTableCell>
                            <BoxTableCell className="text-right font-medium">
                                {formatCurrency(preview.chargeBreakdown.basePrice, preview.currency)}
                            </BoxTableCell>
                        </TableRow>
                        <TableRow>
                            <BoxTableCell className="text-muted-foreground">
                                {preview.chargeBreakdown.memberOverageCount} extra members
                            </BoxTableCell>
                            <BoxTableCell className="text-right font-medium">
                                {formatCurrency(preview.chargeBreakdown.memberOverageAmount, preview.currency)}
                            </BoxTableCell>
                        </TableRow>
                        <TableRow>
                            <BoxTableCell className="text-muted-foreground">
                                {preview.chargeBreakdown.creditOverageUnits} credit overage units
                            </BoxTableCell>
                            <BoxTableCell className="text-right font-medium">
                                {formatCurrency(preview.chargeBreakdown.creditOverageAmount, preview.currency)}
                            </BoxTableCell>
                        </TableRow>
                        <TableRow>
                            <BoxTableCell className="text-muted-foreground">Installed add-ons</BoxTableCell>
                            <BoxTableCell className="text-right font-medium">
                                {formatCurrency(preview.chargeBreakdown.addonAmount, preview.currency)}
                            </BoxTableCell>
                        </TableRow>
                        <TableRow className="border-t">
                            <BoxTableCell className="font-semibold">Total</BoxTableCell>
                            <BoxTableCell className="text-right text-lg font-semibold">
                                {formatCurrency(preview.total, preview.currency)}
                            </BoxTableCell>
                        </TableRow>
                    </TableBody>
                </Table>
                <Button
                    className="w-full"
                    disabled={upcoming.isPlaceholderData || generate.isPending || isSubscriptionCanceled}
                    onClick={() => generate.mutate({ organizationId: DEMO_ORGANIZATION_ID })}
                >
                    <RiFileList3Line />
                    {isSubscriptionCanceled
                        ? "Subscription canceled"
                        : generate.isPending
                            ? "Generating..."
                            : "Generate invoice"}
                </Button>
            </CardContent>
        </Card>
    )
}

/**
 * PlanRulesCard displays the plan rules and pricing information.
 */
function PlanRulesCard({ cancel, isSubscriptionCanceled, preview, upcoming }: PlanRulesCardProps) {
    return (
        <Card>
            <CardHeader>
                <CardTitle>Plan rules</CardTitle>
                <CardDescription>The values used by the server-side billing calculator.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                <Table>
                    <TableBody>
                        <TableRow>
                            <BoxTableCell className="text-muted-foreground">Included members</BoxTableCell>
                            <BoxTableCell className="text-right font-medium">
                                {String(preview.plan.includedMembers)}
                            </BoxTableCell>
                        </TableRow>
                        <TableRow>
                            <BoxTableCell className="text-muted-foreground">Extra member</BoxTableCell>
                            <BoxTableCell className="text-right font-medium">
                                {formatCurrency(preview.plan.pricePerExtraMember, preview.currency)} / month
                            </BoxTableCell>
                        </TableRow>
                        <TableRow>
                            <BoxTableCell className="text-muted-foreground">Included credits</BoxTableCell>
                            <BoxTableCell className="text-right font-medium">
                                {preview.plan.includedCredits.toLocaleString("en-US")}
                            </BoxTableCell>
                        </TableRow>
                        <TableRow>
                            <BoxTableCell className="text-muted-foreground">Extra 1,000 credits</BoxTableCell>
                            <BoxTableCell className="text-right font-medium">
                                {formatCurrency(preview.plan.pricePerExtraCreditUnit, preview.currency)}
                            </BoxTableCell>
                        </TableRow>
                    </TableBody>
                </Table>
                <Separator />
                <Button
                    variant="destructive"
                    className="w-full"
                    disabled={upcoming.isPlaceholderData || cancel.isPending || isSubscriptionCanceled}
                    onClick={() => cancel.mutate({ organizationId: DEMO_ORGANIZATION_ID })}
                >
                    {isSubscriptionCanceled
                        ? "Subscription canceled"
                        : cancel.isPending
                            ? "Canceling..."
                            : "Cancel subscription"}
                </Button>
            </CardContent>
        </Card>
    )
}

// ------------ types ------------
type BillingMetricsProps = Pick<UpcomingBilling, "preview">

type MetricCardProps = {
    label: string
    value: string
    detail?: string
    emphasized?: boolean
}

type UpcomingInvoiceCardProps = Pick<UpcomingBilling, "generate" | "preview" | "upcoming"> & {
    isSubscriptionCanceled: boolean
}

type PlanRulesCardProps = Pick<UpcomingBilling, "cancel" | "preview" | "upcoming"> & {
    isSubscriptionCanceled: boolean
}

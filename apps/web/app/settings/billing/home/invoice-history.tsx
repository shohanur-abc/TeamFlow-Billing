"use client"

import { RiArrowLeftSLine, RiArrowRightSLine, RiRefreshLine } from "@remixicon/react"
import type { InvoiceResponse } from "@workspace/api-client"
import type { Dispatch, SetStateAction } from "react"
import { useState } from "react"

import { useBillingInvoices } from "@/hooks/use-billing-invoices"
import { formatCurrency, formatDate } from "@/lib/billing"
import { Box } from "@workspace/ui/components/box"
import { Button } from "@workspace/ui/components/button"
import { Card, CardContent } from "@workspace/ui/components/card"

export function InvoiceHistorySection() {
    const [page, setPage] = useState(1)
    const { invoicePage, query } = useBillingInvoices(page)

    return (
        <section className="pt-4">
            <InvoiceHistoryHeader isFetching={query.isFetching} onRefresh={() => void query.refetch()} />

            <Box
                query={query}
                emptyTitle="No invoices yet"
                emptyDescription="Generate the first invoice from the upcoming invoice card."
                errorMessage="Could not load invoice history."
            >
                <div className="space-y-3">
                    <InvoiceList invoices={invoicePage.items} />
                    <InvoicePagination page={page} totalPages={invoicePage.totalPages} onPageChange={setPage} />
                </div>
            </Box>
        </section>
    )
}

function InvoiceHistoryHeader({ isFetching, onRefresh }: InvoiceHistoryHeaderProps) {
    return (
        <div className="mb-3 flex items-center justify-between">
            <div>
                <h2 className="text-lg font-semibold">Invoice history</h2>
                <p className="text-sm text-muted-foreground">Normalized invoice items with server-side pagination.</p>
            </div>

            <Button variant="outline" size="sm" onClick={onRefresh} disabled={isFetching}>
                <RiRefreshLine className={isFetching ? "animate-spin" : ""} />
                Refresh
            </Button>
        </div>
    )
}

function InvoiceList({ invoices }: InvoiceListProps) {
    return invoices.map((invoice) => (
        <Card key={invoice.id}>
            <CardContent className="grid gap-4 p-5 md:grid-cols-[1fr_auto] md:items-center">
                <div>
                    <Box.p className="font-medium">
                        {formatDate(invoice.billingPeriodStart)} - {formatDate(invoice.billingPeriodEnd)}
                    </Box.p>

                    <Box.p className="mt-1 text-sm text-muted-foreground">
                        {invoice.items.map((item) => item.description).join(" · ")}
                    </Box.p>
                </div>

                <div className="md:text-right">
                    <Box.p className="text-lg font-semibold">{formatCurrency(invoice.total, invoice.currency)}</Box.p>

                    <Box.p className="text-xs tracking-wide text-muted-foreground uppercase">{invoice.status}</Box.p>
                </div>
            </CardContent>
        </Card>
    ))
}

function InvoicePagination({ page, totalPages, onPageChange }: InvoicePaginationProps) {
    if (totalPages <= 1) {
        return null
    }

    return (
        <div className="flex items-center justify-between pt-2">
            <p className="text-sm text-muted-foreground">
                Page {page} of {totalPages}
            </p>

            <div className="flex gap-2">
                <Button
                    variant="outline"
                    size="sm"
                    disabled={page === 1}
                    onClick={() => onPageChange((currentPage) => Math.max(1, currentPage - 1))}
                >
                    <RiArrowLeftSLine />
                    Previous
                </Button>

                <Button
                    variant="outline"
                    size="sm"
                    disabled={page >= totalPages}
                    onClick={() => onPageChange((currentPage) => currentPage + 1)}
                >
                    Next
                    <RiArrowRightSLine />
                </Button>
            </div>
        </div>
    )
}

// ------------ types ------------
type InvoiceHistoryHeaderProps = {
    isFetching: boolean
    onRefresh: () => void
}

type InvoiceListProps = {
    invoices: InvoiceResponse[]
}

type InvoicePaginationProps = {
    page: number
    totalPages: number
    onPageChange: Dispatch<SetStateAction<number>>
}

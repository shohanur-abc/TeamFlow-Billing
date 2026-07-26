"use client"

import { InvoicePageResponseExample, InvoiceResponseExample, type InvoicePageResponse, useListInvoices, } from "@workspace/api-client"
import { useMemo } from "react"

import { DEMO_ORGANIZATION_ID } from "@/lib/billing"
import { getDefinedQueryData } from "@/lib/query"

export const BILLING_INVOICE_PAGE_SIZE = 5

export function useBillingInvoices(page: number) {
    const placeholderData = useMemo(() => createInvoicePagePlaceholder(page), [page])
    const query = useListInvoices(
        DEMO_ORGANIZATION_ID,
        { page, limit: BILLING_INVOICE_PAGE_SIZE },
        { query: { placeholderData } }
    )

    return {
        invoicePage: getDefinedQueryData(query),
        query,
    }
}

function createInvoicePagePlaceholder(page: number): InvoicePageResponse {
    const items = Array.from({ length: BILLING_INVOICE_PAGE_SIZE }, (_, index) => ({
        ...InvoiceResponseExample,
        id: `00000000-0000-4000-8000-${String(page * BILLING_INVOICE_PAGE_SIZE + index).padStart(12, "0")}`,
    }))

    return {
        ...InvoicePageResponseExample,
        items,
        page,
        limit: BILLING_INVOICE_PAGE_SIZE,
        total: BILLING_INVOICE_PAGE_SIZE,
        totalPages: 1,
    }
}

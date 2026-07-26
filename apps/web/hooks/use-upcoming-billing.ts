"use client"

import { getGetUpcomingInvoiceQueryKey, getListInvoicesQueryKey, UpcomingInvoiceResponseExample, useCancelSubscription, useGenerateInvoice, useGetUpcomingInvoice, } from "@workspace/api-client"
import { useQueryClient } from "@tanstack/react-query"
import { useState } from "react"

import { DEMO_ORGANIZATION_ID } from "@/lib/billing"
import { getDefinedQueryData } from "@/lib/query"
import { toast } from "@workspace/ui/components/sonner"

export function useUpcomingBilling() {
    const queryClient = useQueryClient()
    const [isSubscriptionCanceled, setIsSubscriptionCanceled] = useState(false)
    const upcoming = useGetUpcomingInvoice(DEMO_ORGANIZATION_ID, {
        query: { placeholderData: UpcomingInvoiceResponseExample },
    })

    const invalidateBilling = async () => {
        await Promise.all([
            queryClient.invalidateQueries({
                queryKey: getListInvoicesQueryKey(DEMO_ORGANIZATION_ID),
            }),
            queryClient.invalidateQueries({
                queryKey: getGetUpcomingInvoiceQueryKey(DEMO_ORGANIZATION_ID),
            }),
        ])
    }

    const generate = useGenerateInvoice({
        mutation: {
            onSuccess: async () => {
                toast.success("Invoice generated")
                await invalidateBilling()
            },
            onError: (error) => toast.error(error.message),
        },
    })

    const cancel = useCancelSubscription({
        mutation: {
            onSuccess: () => {
                setIsSubscriptionCanceled(true)
                toast.success("Subscription canceled")
            },
            onError: (error) => toast.error(error.message),
        },
    })

    return {
        cancel,
        generate,
        isSubscriptionCanceled: isSubscriptionCanceled || cancel.data?.subscriptionStatus === "canceled",
        preview: getDefinedQueryData(upcoming),
        upcoming,
    }
}

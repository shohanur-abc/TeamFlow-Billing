"use client"

import { getGetUpcomingInvoiceQueryKey, getListMembersQueryKey, MemberResponseExample, useCreateMember, useListMembers, useUpdateMemberStatus, } from "@workspace/api-client"
import { useQueryClient } from "@tanstack/react-query"
import { useState, type ComponentProps } from "react"

import { DEMO_ORGANIZATION_ID } from "@/lib/billing"
import { getDefinedQueryData } from "@/lib/query"
import { toast } from "@workspace/ui/components/sonner"

export function useMembersBilling() {
    const queryClient = useQueryClient()
    const [name, setName] = useState("")
    const [email, setEmail] = useState("")
    const members = useListMembers(DEMO_ORGANIZATION_ID, {
        query: { placeholderData: memberPlaceholderData },
    })

    const invalidateBilling = async () => {
        await Promise.all([
            queryClient.invalidateQueries({
                queryKey: getListMembersQueryKey(DEMO_ORGANIZATION_ID),
            }),
            queryClient.invalidateQueries({
                queryKey: getGetUpcomingInvoiceQueryKey(DEMO_ORGANIZATION_ID),
            }),
        ])
    }

    const createMember = useCreateMember({
        mutation: {
            onSuccess: async () => {
                setName("")
                setEmail("")
                toast.success("Member added")
                await invalidateBilling()
            },
            onError: (error) => toast.error(error.message),
        },
    })

    const updateStatus = useUpdateMemberStatus({
        mutation: {
            onSuccess: async () => {
                toast.success("Member status updated")
                await invalidateBilling()
            },
            onError: (error) => toast.error(error.message),
        },
    })

    const submit: NonNullable<ComponentProps<"form">["onSubmit"]> = (event) => {
        event.preventDefault()
        createMember.mutate({
            organizationId: DEMO_ORGANIZATION_ID,
            data: { name: name.trim(), email: email.trim(), status: "active" },
        })
    }

    return {
        createMember,
        email,
        memberData: getDefinedQueryData(members),
        members,
        name,
        setEmail,
        setName,
        submit,
        updateStatus,
    }
}

const memberPlaceholderData = Array.from({ length: 10 }, (_, idx) => ({
    ...MemberResponseExample,
    id: `00000000-0000-4000-8000-${String(idx + 1).padStart(12, "0")}`,
    name: `Placeholder member ${idx + 1}`,
    email: `member-${idx + 1}@example.com`,
}))

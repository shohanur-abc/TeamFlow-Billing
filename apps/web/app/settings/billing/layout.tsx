"use client"

import { RiBankCardLine, RiPuzzle2Line, RiTeamLine } from "@remixicon/react"
import { DashboardTabs } from "@/components/dashboard-tabs"
import { PageHeaderView, useHeaderStore } from "@/components/page-header"

const billingTabs = [
    { href: "/settings/billing", label: "Overview", icon: RiBankCardLine },
    { href: "/settings/billing/members", label: "Members", icon: RiTeamLine },
    { href: "/settings/billing/addons", label: "Add-ons", icon: RiPuzzle2Line },
] as const

export default function BillingLayout({ children }: { children: React.ReactNode }) {
    const header = useHeaderStore((state) => state.header)

    return (
        <main className="@container min-h-screen bg-muted/20">
            <PageHeaderView {...header} />
            <DashboardTabs tabs={billingTabs} fallback="/settings/billing" />
            {children}
        </main>
    )
}

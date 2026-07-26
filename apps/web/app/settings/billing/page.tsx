"use client"

import { DashboardShell } from "@/components/dashboard-shell"
import { UpcomingBillingSection } from "./home/upcoming-billing"
import { InvoiceHistorySection } from "./home/invoice-history"

export default function BillingOverviewPage() {
    return (
        <DashboardShell
            eyebrow="Settings"
            title="Billing"
            description="Manage your subscription, usage, and billing history."
        >
            <UpcomingBillingSection />
            <InvoiceHistorySection />
        </DashboardShell>
    )
}

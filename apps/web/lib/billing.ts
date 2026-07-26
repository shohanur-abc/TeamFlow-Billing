import demoOrganization from "../../../config/demo-organization.json"

export const DEMO_ORGANIZATION_ID =
    process.env.NEXT_PUBLIC_DEMO_ORGANIZATION_ID || demoOrganization.organizationId

export function formatCurrency(amount: number, currency = "USD"): string {
    return new Intl.NumberFormat("en-US", {
        style: "currency",
        currency,
        maximumFractionDigits: 2,
    }).format(amount)
}

export function formatDate(value: string): string {
    return new Intl.DateTimeFormat("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
        timeZone: "UTC",
    }).format(new Date(`${value.slice(0, 10)}T00:00:00.000Z`))
}

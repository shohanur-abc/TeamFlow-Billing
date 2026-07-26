"use client"

import { RiPuzzle2Line } from "@remixicon/react"
import type { AddonResponse } from "@workspace/api-client"

import { useAddonsBilling } from "@/hooks/use-addons-billing"
import { DEMO_ORGANIZATION_ID, formatCurrency } from "@/lib/billing"
import { BoxBadge } from "@workspace/ui/components/badge"
import { Box } from "@workspace/ui/components/box"
import { Button } from "@workspace/ui/components/button"
import { BoxCardDescription, BoxCardTitle, Card, CardContent, CardHeader } from "@workspace/ui/components/card"
import { DashboardShell } from "@/components/dashboard-shell"

type AddonsBilling = ReturnType<typeof useAddonsBilling>

export default function AddonsPage() {
    const b = useAddonsBilling()

    return (
        <DashboardShell
            eyebrow="Billing settings"
            title="Add-ons"
            description="Install optional features for your organization. Paid add-ons are included in your monthly bill."
        >
            <AddonsHeader
                icon={RiPuzzle2Line}
                title="Marketplace add-ons"
            />
            <Box
                query={[b.addons, b.installed]}
                emptyTitle="No add-ons available"
                emptyDescription="The marketplace does not currently contain active add-ons."
                errorMessage="Could not load the add-on marketplace."
            >
                <AddonGrid
                    addonData={b.addonData}
                    addons={b.addons}
                    install={b.install}
                    installed={b.installed}
                    installedIds={b.installedIds}
                    uninstall={b.uninstall}
                />
            </Box>
        </DashboardShell>
    )
}



function AddonsHeader({ icon: Icon, title }: AddonsHeaderProps) {
    return (
        <div className="mb-4 flex items-center gap-2">
            <Icon className="size-5 text-primary" />
            <p className="text-sm text-muted-foreground">{title}</p>
        </div>
    )
}

function AddonGrid({ addonData, addons, install, installed, installedIds, uninstall }: AddonGridProps) {
    return (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {addonData.map((addon) => {
                const isInstalled = installedIds.has(addon.id)
                const isPending = install.isPending || uninstall.isPending || installed.isPlaceholderData || addons.isPlaceholderData

                return (
                    <Card key={addon.id} className="flex flex-col">
                        <CardHeader>
                            <div className="flex items-start justify-between gap-3">
                                <BoxCardTitle>{addon.name}</BoxCardTitle>
                                <BoxBadge variant={isInstalled ? "default" : "outline"}>
                                    {isInstalled ? "Installed" : "Available"}
                                </BoxBadge>
                            </div>
                            <BoxCardDescription>{addon.description}</BoxCardDescription>
                        </CardHeader>
                        <CardContent className="mt-auto space-y-4">
                            <Box.p className="text-2xl font-semibold">
                                {addon.monthlyPrice === 0 ? "Free" : `${formatCurrency(addon.monthlyPrice)} / month`}
                            </Box.p>
                            <Box.button asChild>
                                <Button
                                    className="w-full"
                                    variant={isInstalled ? "destructive" : "default"}
                                    disabled={isPending}
                                    onClick={() => toggleAddon({ addon, install, isInstalled, uninstall })}
                                >
                                    {isInstalled ? "Uninstall" : "Install"}
                                </Button>
                            </Box.button>
                        </CardContent>
                    </Card>
                )
            })}
        </div>
    )
}


const toggleAddon = ({ addon, install, isInstalled, uninstall, }: ToggleAddonParams) => (
    isInstalled
        ? uninstall.mutate({
            organizationId: DEMO_ORGANIZATION_ID,
            addonId: addon.id,
        })
        : install.mutate({
            organizationId: DEMO_ORGANIZATION_ID,
            data: {
                addonId: addon.id,
            },
        })
)

// ------------ types ------------
type AddonsHeaderProps = {
    icon: React.ElementType
    title: string
}

type AddonGridProps = Pick<AddonsBilling, "addons" | "install" | "installed" | "uninstall"> & {
    addonData: AddonResponse[]
    installedIds: Set<string>
}

type ToggleAddonParams = Pick<AddonsBilling, "install" | "uninstall"> & {
    addon: AddonResponse
    isInstalled: boolean
}

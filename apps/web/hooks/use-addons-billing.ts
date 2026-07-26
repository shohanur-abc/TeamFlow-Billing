"use client"

import { AddonResponseExample, getGetUpcomingInvoiceQueryKey, getListInstalledAddonsQueryKey, InstalledAddonResponseExample, type AddonResponse, type InstalledAddonResponse, useInstallAddon, useListAddons, useListInstalledAddons, useUninstallAddon, } from "@workspace/api-client"
import { useQueryClient } from "@tanstack/react-query"

import { DEMO_ORGANIZATION_ID } from "@/lib/billing"
import { getDefinedQueryData } from "@/lib/query"
import { toast } from "@workspace/ui/components/sonner"

export function useAddonsBilling() {
    const queryClient = useQueryClient()
    const addons = useListAddons({
        query: { placeholderData: addonPlaceholderData },
    })
    const installed = useListInstalledAddons(DEMO_ORGANIZATION_ID, {
        query: { placeholderData: installedAddonPlaceholderData },
    })

    const refresh = async () => {
        await Promise.all([
            queryClient.invalidateQueries({
                queryKey: getListInstalledAddonsQueryKey(DEMO_ORGANIZATION_ID),
            }),
            queryClient.invalidateQueries({
                queryKey: getGetUpcomingInvoiceQueryKey(DEMO_ORGANIZATION_ID),
            }),
        ])
    }

    const install = useInstallAddon({
        mutation: {
            onSuccess: async () => {
                toast.success("Add-on installed")
                await refresh()
            },
            onError: (error) => toast.error(error.message),
        },
    })

    const uninstall = useUninstallAddon({
        mutation: {
            onSuccess: async () => {
                toast.success("Add-on removed")
                await refresh()
            },
            onError: (error) => toast.error(error.message),
        },
    })

    return {
        addonData: getDefinedQueryData(addons),
        addons,
        install,
        installed,
        installedIds: new Set(getDefinedQueryData(installed).map((addon) => addon.id)),
        uninstall,
    }
}

const addonPlaceholderData = Array.from({ length: 6 }, (_, index) => ({
    ...AddonResponseExample,
    id: `00000000-0000-4000-8000-${String(index + 1).padStart(12, "0")}`,
    slug: `placeholder-addon-${index + 1}`,
    name: `Placeholder add-on ${index + 1}`,
})) satisfies AddonResponse[]

const installedAddonPlaceholderData = [InstalledAddonResponseExample] satisfies InstalledAddonResponse[]

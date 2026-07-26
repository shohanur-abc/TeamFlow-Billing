"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { Tabs, TabsList, TabsTrigger } from "@workspace/ui/components/tabs"
import { Container } from "./container"

export type DashboardTab = {
    href: string
    label: string
    icon?: React.ElementType
}

export function DashboardTabs({ tabs, fallback }: { tabs: readonly DashboardTab[]; fallback: string }) {
    const pathname = usePathname()
    const active =
        [...tabs]
            .sort((a, b) => b.href.length - a.href.length)
            .find((tab) => pathname === `${tab.href}` || pathname.startsWith(`${tab.href}/`))?.href ?? fallback

    return (
        <Container className="pt-6">
            <Tabs value={active} className="min-w-0">
                <div className="scrollbar-none -mx-4 overflow-x-auto px-4 pb-1 @2xl:mx-0 @2xl:px-0 @2xl:pb-0">
                    <TabsList className="h-auto min-w-max justify-start gap-1 rounded-none" variant="line">
                        {tabs.map((tab) => (
                            <TabsTrigger
                                key={tab.href}
                                value={tab.href}
                                asChild
                                className="flex-none px-3 py-2 text-sm after:bg-primary @2xl:px-3.5"
                            >
                                <Link href={tab.href}>
                                    {tab.icon && <tab.icon className="size-4" aria-hidden="true" />}
                                    <span>{tab.label}</span>
                                </Link>
                            </TabsTrigger>
                        ))}
                    </TabsList>
                </div>
            </Tabs>
        </Container>
    )
}

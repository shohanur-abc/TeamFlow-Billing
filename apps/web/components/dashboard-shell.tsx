"use client"

import { PageHeaderState, SetPageHeader } from "./page-header"
import { useEffect } from "react"
import { Container } from "./container"
import { Box } from "@workspace/ui/components/box"

type DashboardShellProps = Partial<Pick<React.ComponentProps<typeof Box>, "query">> & {
    className?: string
    children: React.ReactNode
} & PageHeaderState

export const DashboardShell = ({
    query,
    eyebrow,
    title,
    description,
    className = "space-y-4 py-8 @2xl:py-10",
    children,
}: DashboardShellProps) => {
    useEffect(() => {
        document.title = title ? `${title} | Dashboard` : "Dashboard"
    }, [title])

    return (
        <>
            <SetPageHeader eyebrow={eyebrow} title={title} description={description} />

            <Container className={className}>{query ? <Box query={query}>{children}</Box> : children}</Container>
        </>
    )
}

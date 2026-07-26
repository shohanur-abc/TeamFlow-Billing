"use client"

import { cn } from "@workspace/ui/lib/utils"
import { Container } from "./container"
import { create } from "zustand/react"
import { useEffect } from "react"

type PageHeaderProps = {
    eyebrow?: string
    title?: string
    subtitle?: string
    description?: string
    actions?: React.ReactNode
    className?: string
}

/**
 * Top-of-page header for dashboard pages.
 * Distinct from `Section` — no vertical padding bloat, sits at page top.
 */
export function PageHeaderView({ eyebrow, title, subtitle, description, actions, className }: PageHeaderProps) {

    return (
        <header className={cn("border-b border-border bg-card/40", className)}>
            <Container className="py-8 @2xl:py-16">
                <div className="flex flex-col gap-4 @2xl:flex-row @2xl:items-end @2xl:justify-between">
                    <div className="flex max-w-3xl flex-col gap-2">
                        {eyebrow && (
                            <span className="text-sm font-semibold tracking-wide text-primary uppercase">
                                {eyebrow}
                            </span>
                        )}
                        <h1 className="text-3xl font-bold tracking-tight text-foreground @2xl:text-4xl">{title}</h1>
                        {subtitle && (
                            <p className="text-base font-medium text-foreground/80 @2xl:text-lg">{subtitle}</p>
                        )}
                        {description && (
                            <p className="mt-1 text-base leading-relaxed text-muted-foreground">{description}</p>
                        )}
                    </div>
                    {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
                </div>
            </Container>
        </header>
    )
}

export type PageHeaderState = {
    eyebrow?: string
    title?: string
    description?: string
}

type AdminHeaderStore = {
    header: PageHeaderState
    setHeader: (header: PageHeaderState) => void
}

export const useHeaderStore = create<AdminHeaderStore>((set) => ({
    header: {
        eyebrow: "\u00A0",
        title: "\u00A0",
        description: "\u00A0",
    },
    setHeader: (header) => set({ header }),
}))

export function SetPageHeader(props: PageHeaderState) {
    const setHeader = useHeaderStore((s) => s.setHeader)
    const { eyebrow, title, description } = props

    useEffect(() => {
        setHeader({ eyebrow, title, description })
    }, [description, eyebrow, setHeader, title])

    return null
}

export function PageHeader(props: PageHeaderState) {
    return <SetPageHeader {...props} />
}

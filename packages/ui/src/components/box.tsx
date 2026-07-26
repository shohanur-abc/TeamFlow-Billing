"use client"

import { RiErrorWarningLine, RiInboxLine } from "@remixicon/react"
import { Button } from "@workspace/ui/components/button"
import { cn } from "@workspace/ui/lib/utils"
import { Slot } from "radix-ui"
import * as React from "react"
import { ComponentType, createContext, useContext, type ComponentProps } from "react"

type BoxContextValue = {
    isStreaming: boolean
    isEmpty: boolean
    isError: boolean
    refetch: () => void
}

const BoxContext = createContext<BoxContextValue | null>(null)

function useBoxContext(): BoxContextValue {
    const context = useContext(BoxContext)
    if (!context) throw new Error("Box.* components must be used inside <Box>")
    return context
}

function isEmptyData(data: unknown): boolean {
    if (data === undefined || data === null) return true
    if (Array.isArray(data)) return data.length === 0
    if (typeof data !== "object") return false
    if ("items" in data && Array.isArray(data.items)) {
        return data.items.length === 0
    }
    return Object.keys(data).length === 0
}

type BoxQuery = {
    data: unknown
    isFetching: boolean
    isPlaceholderData: boolean
    isError: boolean
    refetch: () => unknown
}

export interface BoxProps extends ComponentProps<"div"> {
    query: BoxQuery | BoxQuery[]
    errorMessage?: string
    emptyTitle?: string
    emptyDescription?: string
}

function BoxRoot({
    query,
    errorMessage = "Something went wrong. Please try again.",
    emptyTitle = "No data found",
    emptyDescription = "There is nothing to show here.",
    children,
    ...props
}: BoxProps) {
    const queries = Array.isArray(query) ? query : [query]
    const primaryQuery = queries[0]
    const isStreaming = queries.some((item) => item.isPlaceholderData)
    const isError = queries.some((item) => item.isError)
    const value: BoxContextValue = {
        isStreaming,
        isEmpty: !isStreaming && !isError && isEmptyData(primaryQuery?.data),
        isError,
        refetch: () => {
            for (const item of queries) void item.refetch()
        },
    }

    return (
        <BoxContext.Provider value={value}>
            {value.isError ? (
                <div className="flex min-h-40 items-center justify-center rounded-xl border-2 border-dashed border-destructive/20 bg-destructive/5">
                    <div className="flex flex-col items-center gap-3 py-16 text-center">
                        <RiErrorWarningLine className="size-10 text-destructive" aria-hidden="true" />
                        <p className="text-sm text-muted-foreground">{errorMessage}</p>
                        <Button size="sm" onClick={value.refetch}>Try again</Button>
                    </div>
                </div>
            ) : value.isEmpty ? (
                <div className="flex min-h-40 items-center justify-center rounded-xl border border-dashed bg-background/60">
                    <div className="flex flex-col items-center gap-3 py-16 text-center">
                        <RiInboxLine className="size-10 text-muted-foreground" aria-hidden="true" />
                        <p className="text-base font-medium">{emptyTitle}</p>
                        <p className="max-w-sm text-sm text-muted-foreground">{emptyDescription}</p>
                    </div>
                </div>
            ) : (
                <div {...props}>{children}</div>
            )}
        </BoxContext.Provider>
    )
}

function createBoxElement<Tag extends keyof React.JSX.IntrinsicElements>(tag: Tag) {
    function BoxElement({ asChild, className, ...props }: React.ComponentProps<Tag> & { asChild?: boolean }) {
        const { isStreaming } = useBoxContext()
        const Component = (asChild ? Slot.Root : tag) as React.ElementType
        return (
            <Component
                {...props}
                className={cn(
                    className,
                    isStreaming && tag !== "button" && "w-fit",
                    isStreaming && "animate-pulse rounded-md bg-muted text-transparent! select-none",
                )}
            />
        )
    }
    BoxElement.displayName = `Box.${String(tag)}`
    return BoxElement
}



const elements: Array<keyof React.JSX.IntrinsicElements> = [
    "h1",
    "h2",
    "h3",
    "p",
    "div",
    "span",
    "button",
    "dl",
    "dt",
    "dd",
]
const boxElements = Object.fromEntries(
    elements.map((tag) => [tag, createBoxElement(tag)])
) as {
        [K in (typeof elements)[number]]: ReturnType<typeof createBoxElement<K>>;
    };

export const Box = Object.assign(BoxRoot, boxElements);



type WithClassName = {
    className?: string;
};

export function withBox<P extends WithClassName>(
    Component: ComponentType<P>,
    className?: string,
) {
    return (props: P) => (
        <Box.div asChild>
            <Component
                {...props}
                className={cn(props.className, className)}
            />
        </Box.div>
    );
}
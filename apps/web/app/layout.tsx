import type { Metadata } from "next"

import "@workspace/ui/globals.css"
import { Toaster } from "@workspace/ui/components/sonner"
import { QueryProvider } from "@/components/query-provider"
import { ThemeProvider } from "@/components/theme-provider"

export const metadata: Metadata = {
    title: "TeamFlow Billing",
    description: "Usage-based billing dashboard for TeamFlow organizations.",
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
    return (
        <html lang="en" suppressHydrationWarning className="antialiased">
            <body>
                <ThemeProvider>
                    <QueryProvider>{children}</QueryProvider>
                    <Toaster richColors />
                </ThemeProvider>
            </body>
        </html>
    )
}

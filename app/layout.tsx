import type { Metadata } from "next"
import { Geist, Geist_Mono } from "next/font/google"
import "./globals.css"
import { UiProvider } from "@/components/ui/provider"
import { Toaster } from "@/components/ui/toaster"
import Providers from "./providers"

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] })
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] })

export const metadata: Metadata = {
  title: "Renewable Buddy admin",
  description: "Manage users, projects, tariffs and documents",
  robots: { index: false, follow: false },
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable}`} suppressHydrationWarning>
      <body>
        <Providers>
          <UiProvider>
            {children}
            <Toaster />
          </UiProvider>
        </Providers>
      </body>
    </html>
  )
}

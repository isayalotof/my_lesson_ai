import { useState } from "react"
import type { ReactNode } from "react"
import { Sidebar } from "./Sidebar"
import { MobileNav } from "./MobileNav"
import { MobileMenu } from "./MobileMenu"
import { cn } from "@/lib/utils"

interface AppShellProps {
  children: ReactNode
  user?: {
    full_name: string
    email: string
    avatar_url?: string
  }
  subscription?: {
    plan: string
    lessons_used: number
    lessons_limit: number
  }
  onLogout?: () => void
}

export function AppShell({ children, user, subscription, onLogout }: AppShellProps) {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Desktop Sidebar */}
      <Sidebar user={user} subscription={subscription} onLogout={onLogout} />

      {/* Mobile Navigation */}
      <MobileNav onMenuOpen={() => setIsMobileMenuOpen(true)} />

      {/* Mobile Menu Drawer */}
      <MobileMenu
        isOpen={isMobileMenuOpen}
        onClose={() => setIsMobileMenuOpen(false)}
        user={user}
        subscription={subscription}
        onLogout={onLogout}
      />

      {/* Main Content */}
      <main
        className={cn(
          "min-h-screen pb-20 lg:pb-0 lg:pl-[280px]",
          "px-4 py-6 sm:px-6 lg:px-8"
        )}
      >
        <div className="mx-auto max-w-6xl">{children}</div>
      </main>
    </div>
  )
}

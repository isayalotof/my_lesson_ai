import { NavLink, useLocation } from "react-router-dom"
import {
  LayoutDashboard,
  BookOpen,
  Users,
  Plus,
  Menu,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { ROUTES } from "@/lib/constants"

interface MobileNavProps {
  onMenuOpen?: () => void
}

export function MobileNav({ onMenuOpen }: MobileNavProps) {
  const location = useLocation()

  const navItems = [
    { href: ROUTES.DASHBOARD, icon: LayoutDashboard, label: "Главная" },
    { href: ROUTES.LESSONS, icon: BookOpen, label: "Уроки" },
    { href: ROUTES.LESSON_NEW, icon: Plus, label: "Новый", isAction: true },
    { href: ROUTES.STUDENTS, icon: Users, label: "Ученики" },
    { href: "#menu", icon: Menu, label: "Меню", isMenu: true },
  ]

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 flex h-16 items-center justify-around border-t border-slate-200 bg-white lg:hidden">
      {navItems.map((item) => {
        const Icon = item.icon
        const isActive =
          !item.isAction &&
          !item.isMenu &&
          (location.pathname === item.href ||
            (item.href !== ROUTES.DASHBOARD &&
              location.pathname.startsWith(item.href)))

        if (item.isMenu) {
          return (
            <button
              key={item.href}
              onClick={onMenuOpen}
              className="flex flex-col items-center gap-1 px-3 py-2 text-slate-500"
            >
              <Icon className="h-5 w-5" />
              <span className="text-xs">{item.label}</span>
            </button>
          )
        }

        if (item.isAction) {
          return (
            <NavLink
              key={item.href}
              to={item.href}
              className="flex h-12 w-12 items-center justify-center rounded-full bg-indigo-500 text-white shadow-lg -translate-y-2"
            >
              <Icon className="h-6 w-6" />
            </NavLink>
          )
        }

        return (
          <NavLink
            key={item.href}
            to={item.href}
            className={cn(
              "flex flex-col items-center gap-1 px-3 py-2",
              isActive ? "text-indigo-500" : "text-slate-500"
            )}
          >
            <Icon className="h-5 w-5" />
            <span className="text-xs">{item.label}</span>
          </NavLink>
        )
      })}
    </nav>
  )
}

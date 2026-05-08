import { NavLink } from "react-router-dom"
import {
  X,
  BarChart3,
  FileText,
  Settings,
  HelpCircle,
  LogOut,
  User,
  CreditCard,
  Bell,
} from "lucide-react"
import { cn, getAvatarUrl, getInitials } from "@/lib/utils"
import { Logo } from "./Logo"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Separator } from "@/components/ui/separator"
import { ROUTES } from "@/lib/constants"

interface MobileMenuProps {
  isOpen: boolean
  onClose: () => void
  user?: {
    full_name: string
    email: string
    avatar_url?: string
  }
  subscription?: {
    plan: string
  }
  onLogout?: () => void
}

export function MobileMenu({
  isOpen,
  onClose,
  user,
  subscription,
  onLogout,
}: MobileMenuProps) {
  const planLabels: Record<string, string> = {
    free: "Бесплатный",
    basic: "Базовый тариф",
    pro: "Профессиональный",
    trial: "Пробный период",
  }

  if (!isOpen) return null

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 z-50 bg-black/50 lg:hidden"
        onClick={onClose}
      />

      {/* Menu Panel */}
      <div className="fixed inset-y-0 right-0 z-50 w-full max-w-xs bg-white shadow-xl lg:hidden">
        {/* Header */}
        <div className="flex h-16 items-center justify-between border-b border-slate-200 px-4">
          <Logo variant="compact" />
          <Button variant="ghost" size="icon" onClick={onClose}>
            <X className="h-5 w-5" />
          </Button>
        </div>

        {/* User Info */}
        {user && (
          <div className="border-b border-slate-200 p-4">
            <div className="flex items-center gap-3">
              <Avatar className="h-12 w-12">
                <AvatarImage src={getAvatarUrl(user.avatar_url)} />
                <AvatarFallback>
                  {getInitials(user.full_name)}
                </AvatarFallback>
              </Avatar>
              <div>
                <div className="font-medium text-slate-900">
                  {user.full_name}
                </div>
                <div className="text-sm text-slate-500">
                  {planLabels[subscription?.plan || "free"]}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Navigation */}
        <nav className="flex-1 space-y-1 p-4">
          <NavLink
            to={ROUTES.ANALYTICS}
            onClick={onClose}
            className={({ isActive }) =>
              cn(
                "flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition-colors",
                isActive
                  ? "bg-indigo-50 text-indigo-700"
                  : "text-slate-600 hover:bg-slate-100"
              )
            }
          >
            <BarChart3 className="h-5 w-5" />
            Аналитика
          </NavLink>

          <NavLink
            to={ROUTES.TEMPLATES}
            onClick={onClose}
            className={({ isActive }) =>
              cn(
                "flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition-colors",
                isActive
                  ? "bg-indigo-50 text-indigo-700"
                  : "text-slate-600 hover:bg-slate-100"
              )
            }
          >
            <FileText className="h-5 w-5" />
            Шаблоны
          </NavLink>

          <Separator className="my-4" />

          <NavLink
            to={ROUTES.SETTINGS_PROFILE}
            onClick={onClose}
            className={({ isActive }) =>
              cn(
                "flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition-colors",
                isActive
                  ? "bg-indigo-50 text-indigo-700"
                  : "text-slate-600 hover:bg-slate-100"
              )
            }
          >
            <User className="h-5 w-5" />
            Профиль
          </NavLink>

          <NavLink
            to={ROUTES.SETTINGS_BILLING}
            onClick={onClose}
            className={({ isActive }) =>
              cn(
                "flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition-colors",
                isActive
                  ? "bg-indigo-50 text-indigo-700"
                  : "text-slate-600 hover:bg-slate-100"
              )
            }
          >
            <CreditCard className="h-5 w-5" />
            Тариф и оплата
          </NavLink>

          <NavLink
            to={ROUTES.SETTINGS_NOTIFICATIONS}
            onClick={onClose}
            className={({ isActive }) =>
              cn(
                "flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition-colors",
                isActive
                  ? "bg-indigo-50 text-indigo-700"
                  : "text-slate-600 hover:bg-slate-100"
              )
            }
          >
            <Bell className="h-5 w-5" />
            Уведомления
          </NavLink>

          <NavLink
            to={ROUTES.SETTINGS}
            onClick={onClose}
            className={({ isActive }) =>
              cn(
                "flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition-colors",
                isActive
                  ? "bg-indigo-50 text-indigo-700"
                  : "text-slate-600 hover:bg-slate-100"
              )
            }
          >
            <Settings className="h-5 w-5" />
            Настройки
          </NavLink>

          <a
            href="/help"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100"
          >
            <HelpCircle className="h-5 w-5" />
            Помощь
          </a>
        </nav>

        {/* Logout */}
        <div className="border-t border-slate-200 p-4">
          <Button
            variant="ghost"
            className="w-full justify-start gap-3 text-red-600 hover:bg-red-50 hover:text-red-700"
            onClick={() => {
              onLogout?.()
              onClose()
            }}
          >
            <LogOut className="h-5 w-5" />
            Выйти
          </Button>
        </div>
      </div>
    </>
  )
}

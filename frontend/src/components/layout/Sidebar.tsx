import { NavLink, useLocation } from "react-router-dom"
import {
  LayoutDashboard,
  BookOpen,
  Users,
  BarChart3,
  FileText,
  Settings,
  HelpCircle,
  Plus,
  ChevronDown,
  LogOut,
  User,
  CreditCard,
} from "lucide-react"
import { cn, getAvatarUrl, getInitials } from "@/lib/utils"
import { Logo } from "./Logo"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Separator } from "@/components/ui/separator"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { ROUTES, MAIN_NAV_ITEMS } from "@/lib/constants"

const iconMap = {
  LayoutDashboard,
  BookOpen,
  Users,
  BarChart3,
  FileText,
}

interface SidebarProps {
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

export function Sidebar({ user, subscription, onLogout }: SidebarProps) {
  const location = useLocation()

  const usagePercentage = subscription
    ? (subscription.lessons_used / subscription.lessons_limit) * 100
    : 0

  const planLabels: Record<string, string> = {
    free: "Бесплатный",
    basic: "Базовый",
    pro: "Профессиональный",
    trial: "Пробный период",
  }

  return (
    <aside className="fixed left-0 top-0 z-40 hidden h-screen w-[280px] flex-col border-r border-slate-200 bg-white lg:flex">
      {/* Logo */}
      <div className="flex h-16 items-center px-6">
        <Logo variant="full" />
      </div>

      {/* New Lesson Button */}
      <div className="px-4 py-2">
        <Button asChild className="w-full gap-2">
          <NavLink to={ROUTES.LESSON_NEW}>
            <Plus className="h-4 w-4" />
            Новый урок
          </NavLink>
        </Button>
      </div>

      {/* Main Navigation */}
      <nav className="flex-1 space-y-1 px-3 py-4">
        {MAIN_NAV_ITEMS.map((item) => {
          const Icon = iconMap[item.icon as keyof typeof iconMap]
          const isActive =
            location.pathname === item.href ||
            (item.href !== ROUTES.DASHBOARD &&
              location.pathname.startsWith(item.href))

          return (
            <NavLink
              key={item.href}
              to={item.href}
              className={cn(
                "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
                isActive
                  ? "bg-indigo-50 text-indigo-700"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              )}
            >
              <Icon className="h-5 w-5" />
              {item.label}
            </NavLink>
          )
        })}
      </nav>

      {/* Usage Stats */}
      {subscription && (
        <div className="border-t border-slate-200 px-4 py-4">
          <div className="mb-2 text-xs font-medium text-slate-500">
            Использовано в этом месяце
          </div>
          <Progress value={usagePercentage} className="mb-2" />
          <div className="text-sm text-slate-600">
            {subscription.lessons_used} / {subscription.lessons_limit} уроков
          </div>
        </div>
      )}

      <Separator />

      {/* Secondary Navigation */}
      <nav className="space-y-1 px-3 py-4">
        <NavLink
          to={ROUTES.SETTINGS}
          className={cn(
            "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
            location.pathname.startsWith(ROUTES.SETTINGS)
              ? "bg-indigo-50 text-indigo-700"
              : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
          )}
        >
          <Settings className="h-5 w-5" />
          Настройки
        </NavLink>
        <a
          href="/help"
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900"
        >
          <HelpCircle className="h-5 w-5" />
          Помощь
        </a>
      </nav>

      <Separator />

      {/* User Menu */}
      {user && (
        <div className="p-4">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button className="flex w-full items-center gap-3 rounded-md p-2 text-left transition-colors hover:bg-slate-100">
                <Avatar className="h-9 w-9">
                  <AvatarImage src={getAvatarUrl(user.avatar_url)} />
                  <AvatarFallback>
                    {getInitials(user.full_name)}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1 overflow-hidden">
                  <div className="truncate text-sm font-medium text-slate-900">
                    {user.full_name}
                  </div>
                  <div className="truncate text-xs text-slate-500">
                    {planLabels[subscription?.plan || "free"]}
                  </div>
                </div>
                <ChevronDown className="h-4 w-4 text-slate-400" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuItem asChild>
                <NavLink to={ROUTES.SETTINGS_PROFILE} className="flex gap-2">
                  <User className="h-4 w-4" />
                  Профиль
                </NavLink>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <NavLink to={ROUTES.SETTINGS_BILLING} className="flex gap-2">
                  <CreditCard className="h-4 w-4" />
                  Тариф и оплата
                </NavLink>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={onLogout}
                className="text-red-600 focus:text-red-600"
              >
                <LogOut className="mr-2 h-4 w-4" />
                Выйти
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      )}
    </aside>
  )
}

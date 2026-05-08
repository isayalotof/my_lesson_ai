import type { ReactNode } from "react"
import { ChevronLeft } from "lucide-react"
import { useNavigate } from "react-router-dom"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"

interface PageHeaderProps {
  title: string
  description?: string
  backHref?: string
  backButton?: {
    label: string
    onClick: () => void
  }
  actions?: ReactNode
  className?: string
}

export function PageHeader({
  title,
  description,
  backHref,
  backButton,
  actions,
  className,
}: PageHeaderProps) {
  const navigate = useNavigate()

  const showBackButton = backHref || backButton

  return (
    <div
      className={cn(
        "mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between",
        className
      )}
    >
      <div className="space-y-1">
        {showBackButton && (
          <Button
            variant="ghost"
            size="sm"
            className="-ml-2 mb-1 gap-1 text-slate-500"
            onClick={() => {
              if (backButton) {
                backButton.onClick()
              } else if (backHref) {
                navigate(backHref)
              }
            }}
          >
            <ChevronLeft className="h-4 w-4" />
            {backButton?.label || "Назад"}
          </Button>
        )}
        <h1 className="text-2xl font-bold tracking-tight text-slate-800 sm:text-3xl">
          {title}
        </h1>
        {description && (
          <p className="text-sm text-slate-500 sm:text-base">{description}</p>
        )}
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </div>
  )
}

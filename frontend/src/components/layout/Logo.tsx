import { cn } from "@/lib/utils"

interface LogoProps {
  variant?: "full" | "compact" | "icon"
  className?: string
}

export function Logo({ variant = "full", className }: LogoProps) {
  if (variant === "icon") {
    return (
      <div className={cn("flex items-center justify-center", className)}>
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-500">
          <span className="text-lg font-bold text-white">N</span>
        </div>
      </div>
    )
  }

  return (
    <div className={cn("flex items-center gap-2", className)}>
      <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-500">
        <span className="text-lg font-bold text-white">N</span>
      </div>
      <span
        className={cn(
          "font-semibold text-slate-800",
          variant === "full" ? "text-xl" : "text-lg"
        )}
      >
        {variant === "full" ? "Nota" : "nota"}
      </span>
    </div>
  )
}

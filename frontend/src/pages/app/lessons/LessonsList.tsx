import { useState } from "react"
import { Link, useNavigate } from "react-router-dom"
import { useQuery } from "@tanstack/react-query"
import {
  Plus,
  Search,
  BookOpen,
  MoreVertical,
  FileText,
  Download,
  Trash2,
  CheckCircle,
  Clock,
  AlertCircle,
  Loader2,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { PageHeader } from "@/components/layout"
import { EmptyState } from "@/components/common"
import { ROUTES } from "@/lib/constants"
import { getInitials, formatRelativeTime, truncate } from "@/lib/utils"
import { api } from "@/lib/api"
import type { Lesson, ProcessingStatus, PaginatedResponse } from "@/types"

const statusIcons: Record<ProcessingStatus, React.ReactNode> = {
  pending: <Clock className="h-4 w-4 text-slate-400" />,
  processing: <Loader2 className="h-4 w-4 animate-spin text-blue-500" />,
  completed: <CheckCircle className="h-4 w-4 text-emerald-500" />,
  failed: <AlertCircle className="h-4 w-4 text-red-500" />,
}

const statusLabels: Record<ProcessingStatus, string> = {
  pending: "В очереди",
  processing: "Обработка",
  completed: "Готово",
  failed: "Ошибка",
}

const statusVariants: Record<ProcessingStatus, "default" | "secondary" | "success" | "destructive"> = {
  pending: "secondary",
  processing: "default",
  completed: "success",
  failed: "destructive",
}

export function LessonsList() {
  const navigate = useNavigate()
  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState<string>("all")

  const { data, isLoading, error } = useQuery<PaginatedResponse<Lesson>>({
    queryKey: ['lessons', search, statusFilter],
    queryFn: async () => {
      const params: Record<string, string> = {}
      if (search) params.search = search
      if (statusFilter !== "all") params.status = statusFilter
      const response = await api.lessons.list(params)
      return response.data
    },
  })

  const lessons = data?.items ?? []

  return (
    <div>
      <PageHeader
        title="Уроки"
        description="История уроков и материалы"
        actions={
          <Button asChild>
            <Link to={ROUTES.LESSON_NEW}>
              <Plus className="mr-2 h-4 w-4" />
              Новый урок
            </Link>
          </Button>
        }
      />

      {/* Filters */}
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <Input
            placeholder="Поиск по теме или ученику..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="Статус" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Все статусы</SelectItem>
            <SelectItem value="completed">Готовые</SelectItem>
            <SelectItem value="processing">В обработке</SelectItem>
            <SelectItem value="failed">С ошибкой</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Lessons List */}
      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-slate-400" />
        </div>
      ) : error ? (
        <div className="text-center py-12 text-slate-500">
          Ошибка загрузки данных
        </div>
      ) : lessons.length === 0 ? (
        <EmptyState
          icon={<BookOpen className="h-8 w-8" />}
          title="Ещё нет уроков"
          description="Создайте первый урок после занятия с учеником"
          action={{
            label: "Создать урок",
            onClick: () => navigate(ROUTES.LESSON_NEW),
          }}
        />
      ) : (
        <div className="space-y-4">
          {lessons.map((lesson) => (
            <Card key={lesson.id} className="transition-shadow hover:shadow-md">
              <CardContent className="p-4 sm:p-6">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-start gap-4">
                    <Avatar className="hidden sm:flex">
                      <AvatarFallback>
                        {lesson.student_name
                          ? getInitials(lesson.student_name)
                          : lesson.subject?.slice(0, 2).toUpperCase() || "УР"}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0 flex-1">
                      <Link
                        to={ROUTES.LESSON(lesson.id)}
                        className="block font-medium text-slate-900 hover:text-indigo-600"
                      >
                        {lesson.title}
                      </Link>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-slate-500">
                        <span>
                          {lesson.student_name || lesson.subject || "Без названия"}
                        </span>
                        <span>·</span>
                        <span>{formatRelativeTime(lesson.lesson_date)}</span>
                      </div>
                      {lesson.topic && (
                        <p className="mt-2 text-sm text-slate-600 hidden sm:block">
                          {truncate(lesson.topic, 100)}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 sm:flex-col sm:items-end">
                    <Badge variant={statusVariants[lesson.status]}>
                      {statusIcons[lesson.status]}
                      <span className="ml-1">
                        {statusLabels[lesson.status]}
                      </span>
                    </Badge>

                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-8 w-8">
                          <MoreVertical className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem asChild>
                          <Link to={ROUTES.LESSON(lesson.id)}>
                            <FileText className="mr-2 h-4 w-4" />
                            Открыть
                          </Link>
                        </DropdownMenuItem>
                        {lesson.status === "completed" && (
                          <DropdownMenuItem>
                            <Download className="mr-2 h-4 w-4" />
                            Скачать PDF
                          </DropdownMenuItem>
                        )}
                        <DropdownMenuSeparator />
                        <DropdownMenuItem className="text-red-600">
                          <Trash2 className="mr-2 h-4 w-4" />
                          Удалить
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}

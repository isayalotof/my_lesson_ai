import { useState } from "react"
import { Link, useNavigate } from "react-router-dom"
import { useQuery } from "@tanstack/react-query"
import {
  Plus,
  Search,
  Users,
  MoreVertical,
  BookOpen,
  Archive,
  Edit,
  Mail,
  Loader2,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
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
import { SUBJECTS, GRADE_LEVELS } from "@/types"
import { getInitials, pluralize, getAvatarUrl } from "@/lib/utils"
import { api } from "@/lib/api"
import type { Student, PaginatedResponse } from "@/types"

export function StudentsList() {
  const navigate = useNavigate()
  const [search, setSearch] = useState("")
  const [subjectFilter, setSubjectFilter] = useState<string>("all")

  const { data, isLoading, error } = useQuery<PaginatedResponse<Student>>({
    queryKey: ['students', search],
    queryFn: async () => {
      const params: Record<string, string> = {}
      if (search) params.search = search
      const response = await api.students.list(params)
      return response.data
    },
  })

  const students = data?.items ?? []

  // Filter locally for subject (since backend might not support it)
  const filteredStudents = students.filter((student) => {
    if (subjectFilter === "all") return true
    return student.subjects?.includes(subjectFilter)
  })

  const getGradeLevelLabel = (level?: string) => {
    if (!level) return null
    const found = GRADE_LEVELS.find(g => g.value === level)
    return found?.label || level
  }

  return (
    <div>
      <PageHeader
        title="Ученики"
        description="Управление списком учеников"
        actions={
          <Button asChild>
            <Link to={ROUTES.STUDENT_NEW}>
              <Plus className="mr-2 h-4 w-4" />
              Добавить ученика
            </Link>
          </Button>
        }
      />

      {/* Filters */}
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <Input
            placeholder="Поиск по имени..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <div className="flex gap-2">
          <Select value={subjectFilter} onValueChange={setSubjectFilter}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Предмет" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Все предметы</SelectItem>
              {SUBJECTS.map((subject) => (
                <SelectItem key={subject} value={subject}>
                  {subject}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Students Grid */}
      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-slate-400" />
        </div>
      ) : error ? (
        <div className="text-center py-12 text-slate-500">
          Ошибка загрузки данных
        </div>
      ) : filteredStudents.length === 0 ? (
        <EmptyState
          icon={<Users className="h-8 w-8" />}
          title="Пока нет учеников"
          description="Добавьте первого ученика, чтобы начать работу"
          action={{
            label: "Добавить ученика",
            onClick: () => navigate(ROUTES.STUDENT_NEW),
          }}
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredStudents.map((student) => (
            <Card
              key={student.id}
              className="transition-shadow hover:shadow-md"
            >
              <CardContent className="pt-6">
                <div className="flex items-start justify-between">
                  <Link
                    to={ROUTES.STUDENT(student.id)}
                    className="flex items-center gap-3"
                  >
                    <Avatar className="h-12 w-12">
                      <AvatarImage src={getAvatarUrl(student.avatar_url)} />
                      <AvatarFallback>
                        {getInitials(student.full_name)}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <p className="font-medium text-slate-900">
                        {student.full_name}
                      </p>
                      <p className="text-sm text-slate-500">
                        {student.subjects?.join(', ') || 'Предмет не указан'}
                      </p>
                    </div>
                  </Link>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" className="h-8 w-8">
                        <MoreVertical className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem asChild>
                        <Link to={ROUTES.LESSON_NEW + `?studentId=${student.id}`}>
                          <BookOpen className="mr-2 h-4 w-4" />
                          Новый урок
                        </Link>
                      </DropdownMenuItem>
                      <DropdownMenuItem asChild>
                        <Link to={ROUTES.STUDENT_EDIT(student.id)}>
                          <Edit className="mr-2 h-4 w-4" />
                          Редактировать
                        </Link>
                      </DropdownMenuItem>
                      {student.parent_email && (
                        <DropdownMenuItem asChild>
                          <a href={`mailto:${student.parent_email}`}>
                            <Mail className="mr-2 h-4 w-4" />
                            Написать родителям
                          </a>
                        </DropdownMenuItem>
                      )}
                      <DropdownMenuSeparator />
                      <DropdownMenuItem className="text-red-600">
                        <Archive className="mr-2 h-4 w-4" />
                        Архивировать
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>

                <div className="mt-4 flex items-center gap-2 flex-wrap">
                  {student.grade_level && (
                    <Badge variant="secondary">
                      {getGradeLevelLabel(student.grade_level)}
                    </Badge>
                  )}
                </div>

                <div className="mt-4 flex items-center justify-between text-sm text-slate-500">
                  <span>
                    {student.total_lessons}{" "}
                    {pluralize(student.total_lessons || 0, [
                      "урок",
                      "урока",
                      "уроков",
                    ])}
                  </span>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}

import { useNavigate, useParams, Link } from "react-router-dom"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import {
  Edit,
  Mail,
  Phone,
  BookOpen,
  Loader2,
  Archive,
  Plus,
  Calendar,
} from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Separator } from "@/components/ui/separator"
import { PageHeader } from "@/components/layout"
import { LoadingSpinner, EmptyState } from "@/components/common"
import { ROUTES } from "@/lib/constants"
import { GRADE_LEVELS } from "@/types"
import { getInitials, pluralize, formatDate, getAvatarUrl } from "@/lib/utils"
import { api, getErrorMessage } from "@/lib/api"
import type { Student, Lesson, PaginatedResponse } from "@/types"

export function StudentDetail() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const { data: student, isLoading: isLoadingStudent } = useQuery<Student>({
    queryKey: ['students', id],
    queryFn: async () => {
      const response = await api.students.get(id!)
      return response.data
    },
    enabled: !!id,
  })

  const { data: lessonsData, isLoading: isLoadingLessons } = useQuery<PaginatedResponse<Lesson>>({
    queryKey: ['lessons', { student_id: id }],
    queryFn: async () => {
      const response = await api.lessons.list({ student_id: id, per_page: 10 })
      return response.data
    },
    enabled: !!id,
  })

  const archiveStudentMutation = useMutation({
    mutationFn: (studentId: string) => api.students.delete(studentId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['students'] })
      toast.success("Ученик архивирован")
      navigate(ROUTES.STUDENTS)
    },
    onError: (error) => {
      toast.error(getErrorMessage(error))
    },
  })

  const handleArchive = () => {
    if (confirm("Вы уверены, что хотите архивировать этого ученика?")) {
      archiveStudentMutation.mutate(id!)
    }
  }

  const getGradeLevelLabel = (level?: string) => {
    if (!level) return null
    const found = GRADE_LEVELS.find(g => g.value === level)
    return found?.label || level
  }

  if (isLoadingStudent) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <LoadingSpinner size="lg" />
      </div>
    )
  }

  if (!student) {
    return (
      <div>
        <PageHeader
          title="Ученик не найден"
          backButton={{
            label: "Назад к списку",
            onClick: () => navigate(ROUTES.STUDENTS),
          }}
        />
        <EmptyState
          title="Ученик не найден"
          description="Возможно, ученик был удален или не существует"
        />
      </div>
    )
  }

  const lessons = lessonsData?.items || []

  return (
    <div>
      <PageHeader
        title={student.full_name}
        backButton={{
          label: "Назад к списку",
          onClick: () => navigate(ROUTES.STUDENTS),
        }}
        actions={
          <div className="flex gap-2">
            <Button asChild>
              <Link to={ROUTES.LESSON_NEW + `?studentId=${student.id}`}>
                <Plus className="mr-2 h-4 w-4" />
                Новый урок
              </Link>
            </Button>
            <Button variant="outline" asChild>
              <Link to={ROUTES.STUDENT_EDIT(student.id)}>
                <Edit className="mr-2 h-4 w-4" />
                Редактировать
              </Link>
            </Button>
          </div>
        }
      />

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Student Info Card */}
        <div>
          <Card>
            <CardHeader>
              <div className="flex items-center gap-4">
                <Avatar className="h-16 w-16">
                  <AvatarImage src={getAvatarUrl(student.avatar_url)} />
                  <AvatarFallback className="text-lg">
                    {getInitials(student.full_name)}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <CardTitle className="text-xl">{student.full_name}</CardTitle>
                  {student.grade_level && (
                    <p className="text-sm text-slate-500">
                      {getGradeLevelLabel(student.grade_level)}
                    </p>
                  )}
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {student.subjects && student.subjects.length > 0 && (
                <div>
                  <p className="mb-2 text-sm font-medium text-slate-700">Предметы</p>
                  <div className="flex flex-wrap gap-2">
                    {student.subjects.map((subject) => (
                      <Badge key={subject} variant="secondary">
                        {subject}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}

              <Separator />

              {(student.email || student.phone) && (
                <div className="space-y-2">
                  <p className="text-sm font-medium text-slate-700">Контакты ученика</p>
                  {student.email && (
                    <a
                      href={`mailto:${student.email}`}
                      className="flex items-center gap-2 text-sm text-slate-600 hover:text-slate-900"
                    >
                      <Mail className="h-4 w-4" />
                      {student.email}
                    </a>
                  )}
                  {student.phone && (
                    <a
                      href={`tel:${student.phone}`}
                      className="flex items-center gap-2 text-sm text-slate-600 hover:text-slate-900"
                    >
                      <Phone className="h-4 w-4" />
                      {student.phone}
                    </a>
                  )}
                </div>
              )}

              {(student.parent_name || student.parent_email || student.parent_phone) && (
                <>
                  <Separator />
                  <div className="space-y-2">
                    <p className="text-sm font-medium text-slate-700">Родители</p>
                    {student.parent_name && (
                      <p className="text-sm text-slate-600">{student.parent_name}</p>
                    )}
                    {student.parent_email && (
                      <a
                        href={`mailto:${student.parent_email}`}
                        className="flex items-center gap-2 text-sm text-slate-600 hover:text-slate-900"
                      >
                        <Mail className="h-4 w-4" />
                        {student.parent_email}
                      </a>
                    )}
                    {student.parent_phone && (
                      <a
                        href={`tel:${student.parent_phone}`}
                        className="flex items-center gap-2 text-sm text-slate-600 hover:text-slate-900"
                      >
                        <Phone className="h-4 w-4" />
                        {student.parent_phone}
                      </a>
                    )}
                  </div>
                </>
              )}

              {student.notes && (
                <>
                  <Separator />
                  <div>
                    <p className="mb-2 text-sm font-medium text-slate-700">Заметки</p>
                    <p className="text-sm text-slate-600 whitespace-pre-wrap">
                      {student.notes}
                    </p>
                  </div>
                </>
              )}

              <Separator />

              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-slate-600">Всего уроков</span>
                  <span className="font-medium">{student.total_lessons}</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-slate-600">Создан</span>
                  <span className="font-medium">{formatDate(student.created_at)}</span>
                </div>
              </div>

              <Separator />

              <Button
                variant="destructive"
                className="w-full"
                onClick={handleArchive}
                disabled={archiveStudentMutation.isPending}
              >
                {archiveStudentMutation.isPending ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Архивирование...
                  </>
                ) : (
                  <>
                    <Archive className="mr-2 h-4 w-4" />
                    Архивировать
                  </>
                )}
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* Lessons List */}
        <div className="lg:col-span-2">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>
                Последние уроки
                {lessonsData && (
                  <span className="ml-2 text-sm font-normal text-slate-500">
                    ({lessonsData.total} {pluralize(lessonsData.total, ["урок", "урока", "уроков"])})
                  </span>
                )}
              </CardTitle>
              <Button asChild size="sm">
                <Link to={ROUTES.LESSONS + `?studentId=${student.id}`}>
                  Все уроки
                </Link>
              </Button>
            </CardHeader>
            <CardContent>
              {isLoadingLessons ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="h-6 w-6 animate-spin text-slate-400" />
                </div>
              ) : lessons.length === 0 ? (
                <EmptyState
                  icon={<BookOpen className="h-8 w-8" />}
                  title="Уроков пока нет"
                  description="Создайте первый урок для этого ученика"
                  action={{
                    label: "Создать урок",
                    onClick: () => navigate(ROUTES.LESSON_NEW + `?studentId=${student.id}`),
                  }}
                />
              ) : (
                <div className="space-y-4">
                  {lessons.map((lesson) => (
                    <Link
                      key={lesson.id}
                      to={ROUTES.LESSON(lesson.id)}
                      className="block rounded-lg border border-slate-200 p-4 transition-colors hover:bg-slate-50"
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <h3 className="font-medium text-slate-900">{lesson.title}</h3>
                          <div className="mt-1 flex items-center gap-2 text-sm text-slate-500">
                            <Badge variant="secondary">{lesson.subject}</Badge>
                            {lesson.topic && <span>• {lesson.topic}</span>}
                          </div>
                        </div>
                        <div className="flex items-center gap-2 text-sm text-slate-500">
                          <Calendar className="h-4 w-4" />
                          {formatDate(lesson.lesson_date)}
                        </div>
                      </div>
                      {lesson.duration_minutes && (
                        <div className="mt-2 text-sm text-slate-600">
                          Длительность: {lesson.duration_minutes} мин
                        </div>
                      )}
                    </Link>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}

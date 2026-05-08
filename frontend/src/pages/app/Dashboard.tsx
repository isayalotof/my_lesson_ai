import { Link } from "react-router-dom"
import { useQuery } from "@tanstack/react-query"
import {
  Plus,
  BookOpen,
  Users,
  TrendingUp,
  Clock,
  ArrowRight,
  CheckCircle,
  Loader2,
  AlertCircle,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { PageHeader } from "@/components/layout"
import { ROUTES, PROCESSING_STATUS_LABELS } from "@/lib/constants"
import { formatRelativeTime } from "@/lib/utils"
import { useAuthStore } from "@/stores/auth"
import { api } from "@/lib/api"
import type { DashboardStats, ProcessingStatus } from "@/types"

const statusIcons: Record<ProcessingStatus, React.ReactNode> = {
  pending: <Clock className="h-3 w-3" />,
  processing: <Loader2 className="h-3 w-3 animate-spin" />,
  completed: <CheckCircle className="h-3 w-3" />,
  failed: <AlertCircle className="h-3 w-3" />,
}

const statusVariants: Record<ProcessingStatus, "default" | "secondary" | "success" | "destructive"> = {
  pending: "secondary",
  processing: "default",
  completed: "success",
  failed: "destructive",
}

export function Dashboard() {
  const { user, subscription } = useAuthStore()

  const { data: stats, isLoading, error } = useQuery<DashboardStats>({
    queryKey: ['dashboard'],
    queryFn: async () => {
      const response = await api.analytics.dashboard()
      return response.data
    },
  })

  const usagePercentage = subscription
    ? (subscription.lessons_used / subscription.lessons_limit) * 100
    : 0

  // Get first name from full_name
  const firstName = user?.full_name?.split(' ')[0] || 'Преподаватель'

  const planLabels: Record<string, string> = {
    free: "Бесплатный",
    basic: "Базовый",
    pro: "Профессиональный",
    trial: "Пробный период",
  }

  return (
    <div>
      <PageHeader
        title={`Привет, ${firstName}!`}
        description="Вот что происходит с вашими уроками"
        actions={
          <Button asChild>
            <Link to={ROUTES.LESSON_NEW}>
              <Plus className="mr-2 h-4 w-4" />
              Новый урок
            </Link>
          </Button>
        }
      />

      {/* Stats Grid */}
      <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500">Уроков в этом месяце</p>
                <p className="text-3xl font-bold text-slate-900">
                  {isLoading ? '-' : stats?.lessons_this_month ?? 0}
                </p>
              </div>
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-indigo-100">
                <BookOpen className="h-6 w-6 text-indigo-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500">Всего учеников</p>
                <p className="text-3xl font-bold text-slate-900">
                  {isLoading ? '-' : stats?.total_students ?? 0}
                </p>
              </div>
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100">
                <Users className="h-6 w-6 text-emerald-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500">Всего уроков</p>
                <p className="text-3xl font-bold text-slate-900">
                  {isLoading ? '-' : stats?.total_lessons ?? 0}
                </p>
              </div>
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-amber-100">
                <TrendingUp className="h-6 w-6 text-amber-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500">Лимит использования</p>
                <p className="text-3xl font-bold text-slate-900">{Math.round(usagePercentage)}%</p>
              </div>
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-blue-100">
                <Clock className="h-6 w-6 text-blue-600" />
              </div>
            </div>
            <Progress value={usagePercentage} className="mt-3" />
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-8 lg:grid-cols-3">
        {/* Recent Lessons */}
        <div className="lg:col-span-2">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Последние уроки</CardTitle>
              <Button variant="ghost" size="sm" asChild>
                <Link to={ROUTES.LESSONS}>
                  Все уроки
                  <ArrowRight className="ml-1 h-4 w-4" />
                </Link>
              </Button>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="h-6 w-6 animate-spin text-slate-400" />
                </div>
              ) : error ? (
                <div className="text-center py-8 text-slate-500">
                  Ошибка загрузки данных
                </div>
              ) : stats?.recent_activity && stats.recent_activity.length > 0 ? (
                <div className="space-y-4">
                  {stats.recent_activity.slice(0, 5).map((lesson) => (
                    <Link
                      key={lesson.id}
                      to={ROUTES.LESSON(lesson.id)}
                      className="flex items-center gap-4 rounded-lg border border-slate-200 p-4 transition-colors hover:bg-slate-50"
                    >
                      <Avatar>
                        <AvatarFallback>
                          {lesson.subject?.slice(0, 2).toUpperCase() || 'УР'}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-slate-900 truncate">
                          {lesson.title}
                        </p>
                        <p className="text-sm text-slate-500">
                          {lesson.subject} · {formatRelativeTime(lesson.created_at)}
                        </p>
                      </div>
                      <Badge variant={statusVariants[lesson.status]}>
                        {statusIcons[lesson.status]}
                        <span className="ml-1">
                          {lesson.status === 'completed' ? 'Готово' : PROCESSING_STATUS_LABELS[lesson.status as keyof typeof PROCESSING_STATUS_LABELS] || lesson.status}
                        </span>
                      </Badge>
                    </Link>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-slate-500">
                  Пока нет уроков. Создайте первый!
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Quick Actions & Tasks */}
        <div className="space-y-6">
          {/* Subscription Card */}
          {subscription && (
            <Card className="border-indigo-200 bg-indigo-50">
              <CardContent className="pt-6">
                <div className="mb-2 text-sm font-medium text-indigo-800">
                  {subscription.status === 'trialing' ? 'Пробный период' : 'Ваш тариф'}
                </div>
                <div className="text-lg font-semibold text-indigo-900">
                  {planLabels[subscription.plan] || subscription.plan}
                </div>
                <div className="mt-2 text-sm text-indigo-700">
                  {subscription.lessons_used} / {subscription.lessons_limit} уроков
                </div>
                <Button size="sm" className="mt-3" asChild>
                  <Link to={ROUTES.SETTINGS_BILLING}>
                    {subscription.status === 'trialing' ? 'Выбрать тариф' : 'Управление'}
                  </Link>
                </Button>
              </CardContent>
            </Card>
          )}

          {/* Subject Stats */}
          {stats?.subjects && stats.subjects.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Предметы</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {stats.subjects.slice(0, 5).map((subj) => (
                    <div
                      key={subj.subject}
                      className="flex items-center justify-between text-sm"
                    >
                      <span className="text-slate-700">{subj.subject}</span>
                      <Badge variant="secondary">{subj.count}</Badge>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Quick Tips */}
          <Card>
            <CardContent className="pt-6">
              <p className="mb-2 text-sm font-medium text-slate-800">
                Совет дня
              </p>
              <p className="text-sm text-slate-600">
                Используйте шаблоны генерации, чтобы настроить стиль материалов
                под ваши предпочтения.
              </p>
              <Button variant="link" size="sm" className="mt-2 h-auto p-0" asChild>
                <Link to={ROUTES.TEMPLATES}>
                  Настроить шаблоны
                  <ArrowRight className="ml-1 h-3 w-3" />
                </Link>
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}

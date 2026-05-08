import { useState } from "react"
import { Link, useNavigate } from "react-router-dom"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { Plus, FileText, Clock, Copy, MoreVertical, Edit, Trash, Loader2, Search } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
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
import { SUBJECTS } from "@/types"
import { api, getErrorMessage } from "@/lib/api"
import { formatDate } from "@/lib/utils"
import type { Template, PaginatedResponse } from "@/types"

export function TemplatesList() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [search, setSearch] = useState("")
  const [subjectFilter, setSubjectFilter] = useState<string>("all")

  const { data, isLoading } = useQuery<PaginatedResponse<Template>>({
    queryKey: ['templates', search, subjectFilter],
    queryFn: async () => {
      const params: Record<string, string> = {}
      if (search) params.search = search
      if (subjectFilter !== "all") params.subject = subjectFilter
      const response = await api.templates.list(params)
      return response.data
    },
  })

  const deleteTemplateMutation = useMutation({
    mutationFn: (id: string) => api.templates.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['templates'] })
      toast.success("Шаблон удален")
    },
    onError: (error) => {
      toast.error(getErrorMessage(error))
    },
  })

  const handleDelete = (id: string) => {
    if (confirm("Вы уверены, что хотите удалить этот шаблон?")) {
      deleteTemplateMutation.mutate(id)
    }
  }

  const templates = data?.items || []

  return (
    <div>
      <PageHeader
        title="Шаблоны уроков"
        description="Создавайте и используйте шаблоны для быстрого создания уроков"
        actions={
          <Button asChild>
            <Link to={ROUTES.TEMPLATE_NEW}>
              <Plus className="mr-2 h-4 w-4" />
              Создать шаблон
            </Link>
          </Button>
        }
      />

      {/* Filters */}
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <Input
            placeholder="Поиск по названию..."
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

      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-slate-400" />
        </div>
      ) : templates.length === 0 ? (
        <EmptyState
          icon={<FileText className="h-8 w-8" />}
          title="Пока нет шаблонов"
          description="Создайте первый шаблон, чтобы ускорить создание уроков"
          action={{
            label: "Создать шаблон",
            onClick: () => navigate(ROUTES.TEMPLATE_NEW),
          }}
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {templates.map((template) => (
            <Card
              key={template.id}
              className="transition-shadow hover:shadow-md"
            >
              <CardHeader>
                <div className="flex items-start justify-between">
                  <FileText className="h-8 w-8 text-indigo-600" />
                  <div className="flex items-center gap-2">
                    <Badge variant="secondary">{template.subject}</Badge>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-8 w-8">
                          <MoreVertical className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem asChild>
                          <Link to={ROUTES.TEMPLATE(template.id)}>
                            <Edit className="mr-2 h-4 w-4" />
                            Редактировать
                          </Link>
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          className="text-red-600"
                          onClick={() => handleDelete(template.id)}
                        >
                          <Trash className="mr-2 h-4 w-4" />
                          Удалить
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </div>
                <CardTitle className="mt-4 line-clamp-2">{template.name}</CardTitle>
              </CardHeader>
              <CardContent>
                {template.description && (
                  <p className="text-sm text-slate-600 mb-4 line-clamp-2">
                    {template.description}
                  </p>
                )}
                <div className="flex items-center justify-between text-sm text-slate-500">
                  <div className="flex items-center gap-1">
                    <Copy className="h-4 w-4" />
                    <span>Использован {template.use_count} раз</span>
                  </div>
                </div>
                {template.last_used_at && (
                  <div className="mt-2 flex items-center gap-1 text-xs text-slate-400">
                    <Clock className="h-3 w-3" />
                    <span>Последний: {formatDate(template.last_used_at)}</span>
                  </div>
                )}
                {template.tags && template.tags.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1">
                    {template.tags.map((tag) => (
                      <Badge key={tag} variant="outline" className="text-xs">
                        {tag}
                      </Badge>
                    ))}
                  </div>
                )}
                <div className="mt-4">
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full"
                    asChild
                  >
                    <Link to={ROUTES.LESSON_NEW + `?templateId=${template.id}`}>
                      Использовать шаблон
                    </Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}

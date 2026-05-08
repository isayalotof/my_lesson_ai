import { useState } from "react"
import { useNavigate } from "react-router-dom"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { ArrowLeft, Loader2, Plus } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { PageHeader } from "@/components/layout"
import { ROUTES } from "@/lib/constants"
import { SUBJECTS } from "@/types"
import { api, getErrorMessage } from "@/lib/api"
import type { TemplateFormData } from "@/types"

export function TemplateNew() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [formData, setFormData] = useState<TemplateFormData>({
    name: "",
    description: "",
    subject: "",
    default_topic: "",
    default_duration_minutes: undefined,
    notes_template: "",
    homework_template: "",
    tags: [],
  })

  const createTemplateMutation = useMutation({
    mutationFn: (data: TemplateFormData) => api.templates.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['templates'] })
      toast.success("Шаблон успешно создан")
      navigate(ROUTES.TEMPLATES)
    },
    onError: (error) => {
      toast.error(getErrorMessage(error))
    },
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()

    if (!formData.name.trim()) {
      toast.error("Введите название шаблона")
      return
    }

    if (!formData.subject.trim()) {
      toast.error("Выберите предмет")
      return
    }

    const cleanData = {
      ...formData,
      description: formData.description?.trim() || undefined,
      default_topic: formData.default_topic?.trim() || undefined,
      notes_template: formData.notes_template?.trim() || undefined,
      homework_template: formData.homework_template?.trim() || undefined,
      tags: formData.tags && formData.tags.length > 0 ? formData.tags : undefined,
    }

    createTemplateMutation.mutate(cleanData)
  }

  return (
    <div>
      <PageHeader
        title="Создать шаблон"
        description="Создание нового шаблона для уроков"
        backButton={{
          label: "Назад к списку",
          onClick: () => navigate(ROUTES.TEMPLATES),
        }}
      />

      <form onSubmit={handleSubmit}>
        <div className="max-w-3xl mx-auto space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Основная информация</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="name">
                  Название шаблона <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) =>
                    setFormData({ ...formData, name: e.target.value })
                  }
                  placeholder="Например: Урок математики для 5 класса"
                  required
                />
              </div>

              <div>
                <Label htmlFor="description">Описание</Label>
                <Textarea
                  id="description"
                  value={formData.description}
                  onChange={(e) =>
                    setFormData({ ...formData, description: e.target.value })
                  }
                  placeholder="Краткое описание шаблона..."
                  rows={3}
                />
              </div>

              <div>
                <Label htmlFor="subject">
                  Предмет <span className="text-red-500">*</span>
                </Label>
                <Select
                  value={formData.subject}
                  onValueChange={(value) =>
                    setFormData({ ...formData, subject: value })
                  }
                >
                  <SelectTrigger id="subject">
                    <SelectValue placeholder="Выберите предмет" />
                  </SelectTrigger>
                  <SelectContent>
                    {SUBJECTS.map((subject) => (
                      <SelectItem key={subject} value={subject}>
                        {subject}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <Label htmlFor="default_topic">Тема по умолчанию</Label>
                  <Input
                    id="default_topic"
                    value={formData.default_topic}
                    onChange={(e) =>
                      setFormData({ ...formData, default_topic: e.target.value })
                    }
                    placeholder="Например: Дроби"
                  />
                </div>
                <div>
                  <Label htmlFor="default_duration">Длительность (мин)</Label>
                  <Input
                    id="default_duration"
                    type="number"
                    value={formData.default_duration_minutes || ""}
                    onChange={(e) =>
                      setFormData({ ...formData, default_duration_minutes: e.target.value ? parseInt(e.target.value) : undefined })
                    }
                    placeholder="60"
                    min="1"
                    max="480"
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Шаблоны содержания</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="notes_template">Шаблон конспекта</Label>
                <Textarea
                  id="notes_template"
                  value={formData.notes_template}
                  onChange={(e) =>
                    setFormData({ ...formData, notes_template: e.target.value })
                  }
                  placeholder="Шаблон для генерации конспекта урока..."
                  rows={6}
                />
              </div>

              <div>
                <Label htmlFor="homework_template">Шаблон домашнего задания</Label>
                <Textarea
                  id="homework_template"
                  value={formData.homework_template}
                  onChange={(e) =>
                    setFormData({ ...formData, homework_template: e.target.value })
                  }
                  placeholder="Шаблон для генерации домашнего задания..."
                  rows={6}
                />
              </div>
            </CardContent>
          </Card>

          <div className="flex gap-3 justify-end">
            <Button
              type="button"
              variant="outline"
              onClick={() => navigate(ROUTES.TEMPLATES)}
              disabled={createTemplateMutation.isPending}
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              Отмена
            </Button>
            <Button
              type="submit"
              disabled={createTemplateMutation.isPending}
            >
              {createTemplateMutation.isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Создание...
                </>
              ) : (
                <>
                  <Plus className="mr-2 h-4 w-4" />
                  Создать шаблон
                </>
              )}
            </Button>
          </div>
        </div>
      </form>
    </div>
  )
}

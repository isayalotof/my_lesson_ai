import { useState, useEffect } from "react"
import { useNavigate, useParams } from "react-router-dom"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { ArrowLeft, Loader2, Save } from "lucide-react"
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
import { Checkbox } from "@/components/ui/checkbox"
import { PageHeader } from "@/components/layout"
import { LoadingSpinner } from "@/components/common"
import { ROUTES } from "@/lib/constants"
import { SUBJECTS, GRADE_LEVELS } from "@/types"
import { api, getErrorMessage } from "@/lib/api"
import type { Student, StudentFormData } from "@/types"

export function StudentEdit() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [formData, setFormData] = useState<StudentFormData>({
    full_name: "",
    grade_level: undefined,
    email: "",
    phone: "",
    parent_name: "",
    parent_email: "",
    parent_phone: "",
    subjects: [],
    notes: "",
  })

  const { data: student, isLoading } = useQuery<Student>({
    queryKey: ['students', id],
    queryFn: async () => {
      const response = await api.students.get(id!)
      return response.data
    },
    enabled: !!id,
  })

  useEffect(() => {
    if (student) {
      setFormData({
        full_name: student.full_name,
        grade_level: student.grade_level,
        email: student.email || "",
        phone: student.phone || "",
        parent_name: student.parent_name || "",
        parent_email: student.parent_email || "",
        parent_phone: student.parent_phone || "",
        subjects: student.subjects || [],
        notes: student.notes || "",
      })
    }
  }, [student])

  const updateStudentMutation = useMutation({
    mutationFn: (data: Partial<StudentFormData>) => api.students.update(id!, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['students'] })
      queryClient.invalidateQueries({ queryKey: ['students', id] })
      toast.success("Изменения сохранены")
      navigate(ROUTES.STUDENT(id!))
    },
    onError: (error) => {
      toast.error(getErrorMessage(error))
    },
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()

    if (!formData.full_name.trim()) {
      toast.error("Введите имя ученика")
      return
    }

    // Filter out empty strings and undefined values
    const cleanData = {
      ...formData,
      email: formData.email?.trim() || undefined,
      phone: formData.phone?.trim() || undefined,
      parent_name: formData.parent_name?.trim() || undefined,
      parent_email: formData.parent_email?.trim() || undefined,
      parent_phone: formData.parent_phone?.trim() || undefined,
      notes: formData.notes?.trim() || undefined,
      subjects: formData.subjects && formData.subjects.length > 0 ? formData.subjects : undefined,
    }

    updateStudentMutation.mutate(cleanData)
  }

  const toggleSubject = (subject: string) => {
    setFormData(prev => ({
      ...prev,
      subjects: prev.subjects?.includes(subject)
        ? prev.subjects.filter(s => s !== subject)
        : [...(prev.subjects || []), subject]
    }))
  }

  if (isLoading) {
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
        <p className="text-center text-slate-500">
          Возможно, ученик был удален или не существует
        </p>
      </div>
    )
  }

  return (
    <div>
      <PageHeader
        title={`Редактировать: ${student.full_name}`}
        description="Изменение информации об ученике"
        backButton={{
          label: "Назад",
          onClick: () => navigate(ROUTES.STUDENT(id!)),
        }}
      />

      <form onSubmit={handleSubmit}>
        <div className="grid gap-6 lg:grid-cols-3">
          {/* Main Information */}
          <div className="lg:col-span-2">
            <Card>
              <CardHeader>
                <CardTitle>Основная информация</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="full_name">
                    Имя ученика <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    id="full_name"
                    value={formData.full_name}
                    onChange={(e) =>
                      setFormData({ ...formData, full_name: e.target.value })
                    }
                    placeholder="Например: Иванов Иван"
                    required
                  />
                </div>

                <div>
                  <Label htmlFor="grade_level">Класс / Уровень</Label>
                  <Select
                    value={formData.grade_level || ""}
                    onValueChange={(value) =>
                      setFormData({ ...formData, grade_level: value as any })
                    }
                  >
                    <SelectTrigger id="grade_level">
                      <SelectValue placeholder="Выберите класс" />
                    </SelectTrigger>
                    <SelectContent>
                      {GRADE_LEVELS.map((grade) => (
                        <SelectItem key={grade.value} value={grade.value}>
                          {grade.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <Label htmlFor="email">Email ученика</Label>
                    <Input
                      id="email"
                      type="email"
                      value={formData.email}
                      onChange={(e) =>
                        setFormData({ ...formData, email: e.target.value })
                      }
                      placeholder="student@example.com"
                    />
                  </div>
                  <div>
                    <Label htmlFor="phone">Телефон ученика</Label>
                    <Input
                      id="phone"
                      type="tel"
                      value={formData.phone}
                      onChange={(e) =>
                        setFormData({ ...formData, phone: e.target.value })
                      }
                      placeholder="+7 (999) 123-45-67"
                    />
                  </div>
                </div>

                <div>
                  <Label>Предметы</Label>
                  <div className="mt-2 grid gap-2 sm:grid-cols-2">
                    {SUBJECTS.map((subject) => (
                      <div key={subject} className="flex items-center space-x-2">
                        <Checkbox
                          id={`subject-${subject}`}
                          checked={formData.subjects?.includes(subject)}
                          onCheckedChange={() => toggleSubject(subject)}
                        />
                        <Label
                          htmlFor={`subject-${subject}`}
                          className="font-normal cursor-pointer"
                        >
                          {subject}
                        </Label>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <Label htmlFor="notes">Заметки</Label>
                  <Textarea
                    id="notes"
                    value={formData.notes}
                    onChange={(e) =>
                      setFormData({ ...formData, notes: e.target.value })
                    }
                    placeholder="Дополнительная информация об ученике..."
                    rows={4}
                  />
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Parent Information */}
          <div>
            <Card>
              <CardHeader>
                <CardTitle>Информация о родителях</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="parent_name">Имя родителя</Label>
                  <Input
                    id="parent_name"
                    value={formData.parent_name}
                    onChange={(e) =>
                      setFormData({ ...formData, parent_name: e.target.value })
                    }
                    placeholder="Например: Иванова Мария"
                  />
                </div>

                <div>
                  <Label htmlFor="parent_email">Email родителя</Label>
                  <Input
                    id="parent_email"
                    type="email"
                    value={formData.parent_email}
                    onChange={(e) =>
                      setFormData({ ...formData, parent_email: e.target.value })
                    }
                    placeholder="parent@example.com"
                  />
                </div>

                <div>
                  <Label htmlFor="parent_phone">Телефон родителя</Label>
                  <Input
                    id="parent_phone"
                    type="tel"
                    value={formData.parent_phone}
                    onChange={(e) =>
                      setFormData({ ...formData, parent_phone: e.target.value })
                    }
                    placeholder="+7 (999) 123-45-67"
                  />
                </div>
              </CardContent>
            </Card>

            {/* Action Buttons */}
            <div className="mt-6 flex flex-col gap-3">
              <Button
                type="submit"
                disabled={updateStudentMutation.isPending}
                className="w-full"
              >
                {updateStudentMutation.isPending ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Сохранение...
                  </>
                ) : (
                  <>
                    <Save className="mr-2 h-4 w-4" />
                    Сохранить изменения
                  </>
                )}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => navigate(ROUTES.STUDENT(id!))}
                disabled={updateStudentMutation.isPending}
                className="w-full"
              >
                <ArrowLeft className="mr-2 h-4 w-4" />
                Отмена
              </Button>
            </div>
          </div>
        </div>
      </form>
    </div>
  )
}

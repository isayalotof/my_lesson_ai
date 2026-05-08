import { useState, useRef, useCallback } from "react"
import { useNavigate, useSearchParams } from "react-router-dom"
import { useForm } from "react-hook-form"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { Upload, FileText, Video, X, Loader2, Mic } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { PageHeader } from "@/components/layout"
import { ROUTES } from "@/lib/constants"
import { SUBJECTS } from "@/types"
import { api } from "@/lib/api"
import type { Student, PaginatedResponse, LessonFormData, InputType, Template } from "@/types"

const lessonSchema = z.object({
  student_id: z.string().min(1, "Выберите ученика"),
  lesson_date: z.string().min(1, "Укажите дату урока"),
  title: z.string().min(3, "Минимум 3 символа").max(200, "Максимум 200 символов"),
  subject: z.string().min(1, "Выберите предмет"),
  topic: z.string().optional(),
  duration_minutes: z.number().optional(),
  input_text: z.string().optional(),
  generate_notes: z.boolean(),
  generate_homework: z.boolean(),
  generate_parent_report: z.boolean(),
})

type FormData = z.infer<typeof lessonSchema>

export function LessonNew() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [searchParams] = useSearchParams()
  const preselectedStudentId = searchParams.get("studentId") || ""

  const [uploadType, setUploadType] = useState<InputType>("text")
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [isDragging, setIsDragging] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const { data: studentsData, isLoading: studentsLoading } = useQuery<PaginatedResponse<Student>>({
    queryKey: ['students'],
    queryFn: async () => {
      const response = await api.students.list({})
      return response.data
    },
  })

  const { data: templatesData, isLoading: templatesLoading } = useQuery<PaginatedResponse<Template>>({
    queryKey: ['templates'],
    queryFn: async () => {
      const response = await api.templates.list({})
      return response.data
    },
  })

  const students = studentsData?.items ?? []
  const templates = templatesData?.items ?? []

  const createLessonMutation = useMutation({
    mutationFn: async (data: { formData: FormData; file?: File }) => {
      const lessonData: LessonFormData = {
        student_id: data.formData.student_id,
        title: data.formData.title,
        subject: data.formData.subject,
        topic: data.formData.topic,
        lesson_date: data.formData.lesson_date,
        duration_minutes: data.formData.duration_minutes,
        input_type: uploadType,
        input_text: data.formData.input_text,
        generate_notes: data.formData.generate_notes,
        generate_homework: data.formData.generate_homework,
        generate_parent_report: data.formData.generate_parent_report,
      }

      if (data.file) {
        // Upload with file
        const response = await api.lessons.createWithFile(lessonData, data.file)
        return response.data
      } else {
        // Create text-based lesson
        const response = await api.lessons.create(lessonData)
        return response.data
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['lessons'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard'] })
      toast.success("Урок создан! Генерируем материалы...")
      navigate(ROUTES.LESSONS)
    },
    onError: (error: Error) => {
      toast.error(error.message || "Ошибка создания урока")
    },
  })

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<FormData>({
    resolver: zodResolver(lessonSchema),
    defaultValues: {
      student_id: preselectedStudentId,
      lesson_date: new Date().toISOString().split("T")[0],
      title: "",
      subject: "",
      topic: "",
      input_text: "",
      generate_notes: true,
      generate_homework: true,
      generate_parent_report: false,
    },
  })

  const selectedStudentId = watch("student_id")
  const generateNotes = watch("generate_notes")
  const generateHomework = watch("generate_homework")
  const generateParentReport = watch("generate_parent_report")

  const handleTemplateSelect = (templateId: string) => {
    if (!templateId) return

    const template = templates.find(t => t.id === templateId)
    if (template) {
      if (template.subject) setValue("subject", template.subject)
      if (template.default_topic) setValue("topic", template.default_topic)
      if (template.default_duration_minutes) setValue("duration_minutes", template.default_duration_minutes)

      // Track template usage
      api.templates.use(templateId).catch(() => {
        // Silent fail - usage tracking is not critical
      })

      toast.success(`Шаблон "${template.name}" применён`)
    }
  }

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(true)
  }, [])

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
  }, [])

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
    const file = e.dataTransfer.files[0]
    if (file) {
      setSelectedFile(file)
    }
  }, [])

  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      setSelectedFile(file)
    }
  }, [])

  const removeFile = useCallback(() => {
    setSelectedFile(null)
    if (fileInputRef.current) {
      fileInputRef.current.value = ""
    }
  }, [])

  const onSubmit = async (data: FormData) => {
    createLessonMutation.mutate({
      formData: data,
      file: uploadType !== "text" ? selectedFile ?? undefined : undefined,
    })
  }

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
    if (bytes < 1024 * 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(1)} MB`
    return `${(bytes / 1024 / 1024 / 1024).toFixed(1)} GB`
  }

  return (
    <div>
      <PageHeader
        title="Новый урок"
        description="Создайте урок и получите готовые материалы"
        backHref={ROUTES.LESSONS}
      />

      <div className="mx-auto max-w-2xl">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          {/* Template Selection */}
          {templates.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Использовать шаблон</CardTitle>
                <CardDescription>
                  Выберите шаблон для быстрого заполнения формы
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Select onValueChange={handleTemplateSelect} disabled={templatesLoading}>
                  <SelectTrigger>
                    <SelectValue placeholder={templatesLoading ? "Загрузка..." : "Выберите шаблон (опционально)"} />
                  </SelectTrigger>
                  <SelectContent>
                    {templates.map((template) => (
                      <SelectItem key={template.id} value={template.id}>
                        <div className="flex items-center gap-2">
                          <span>{template.name}</span>
                          <span className="text-xs text-slate-500">— {template.subject}</span>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </CardContent>
            </Card>
          )}

          {/* Basic Info */}
          <Card>
            <CardHeader>
              <CardTitle>Основная информация</CardTitle>
              <CardDescription>
                Укажите данные об уроке
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="student_id">Ученик</Label>
                  <Select
                    value={selectedStudentId}
                    onValueChange={(value) => setValue("student_id", value)}
                    disabled={studentsLoading}
                  >
                    <SelectTrigger className={errors.student_id ? "border-red-500" : ""}>
                      <SelectValue placeholder={studentsLoading ? "Загрузка..." : "Выберите ученика"} />
                    </SelectTrigger>
                    <SelectContent>
                      {students.map((student) => (
                        <SelectItem key={student.id} value={student.id}>
                          {student.full_name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {errors.student_id && (
                    <p className="text-sm text-red-500">{errors.student_id.message}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="lesson_date">Дата урока</Label>
                  <Input
                    id="lesson_date"
                    type="date"
                    className={errors.lesson_date ? "border-red-500" : ""}
                    {...register("lesson_date")}
                  />
                  {errors.lesson_date && (
                    <p className="text-sm text-red-500">{errors.lesson_date.message}</p>
                  )}
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="title">Название урока</Label>
                <Input
                  id="title"
                  placeholder="Например: Урок по функциям"
                  className={errors.title ? "border-red-500" : ""}
                  {...register("title")}
                />
                {errors.title && (
                  <p className="text-sm text-red-500">{errors.title.message}</p>
                )}
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="subject">Предмет</Label>
                  <Select
                    value={watch("subject")}
                    onValueChange={(value) => setValue("subject", value)}
                  >
                    <SelectTrigger className={errors.subject ? "border-red-500" : ""}>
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
                  {errors.subject && (
                    <p className="text-sm text-red-500">{errors.subject.message}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="duration_minutes">Длительность (мин)</Label>
                  <Input
                    id="duration_minutes"
                    type="number"
                    placeholder="60"
                    {...register("duration_minutes", { valueAsNumber: true })}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="topic">Тема урока</Label>
                <Input
                  id="topic"
                  placeholder="Например: Функции и замыкания в JavaScript"
                  {...register("topic")}
                />
              </div>
            </CardContent>
          </Card>

          {/* Content Type */}
          <Card>
            <CardHeader>
              <CardTitle>Материалы урока</CardTitle>
              <CardDescription>
                Добавьте заметки или загрузите запись
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Tabs value={uploadType} onValueChange={(v) => setUploadType(v as InputType)}>
                <TabsList className="grid w-full grid-cols-3">
                  <TabsTrigger value="text" className="gap-2">
                    <FileText className="h-4 w-4" />
                    Текст
                  </TabsTrigger>
                  <TabsTrigger value="audio" className="gap-2">
                    <Mic className="h-4 w-4" />
                    Аудио
                  </TabsTrigger>
                  <TabsTrigger value="video" className="gap-2">
                    <Video className="h-4 w-4" />
                    Видео
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="text" className="mt-4">
                  <div className="space-y-2">
                    <Label htmlFor="input_text">Заметки с урока</Label>
                    <Textarea
                      id="input_text"
                      placeholder="Опишите, что прошли на уроке: темы, примеры, код..."
                      className="min-h-[200px]"
                      {...register("input_text")}
                    />
                    <p className="text-xs text-slate-500">
                      Чем подробнее заметки, тем качественнее материалы
                    </p>
                  </div>
                </TabsContent>

                <TabsContent value="audio" className="mt-4">
                  <div
                    className={`rounded-lg border-2 border-dashed p-8 text-center transition-colors ${
                      isDragging ? "border-indigo-500 bg-indigo-50" : "border-slate-200"
                    }`}
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onDrop={handleDrop}
                  >
                    {selectedFile ? (
                      <div className="flex items-center justify-center gap-4">
                        <Mic className="h-8 w-8 text-indigo-500" />
                        <div className="text-left">
                          <p className="font-medium text-slate-900">{selectedFile.name}</p>
                          <p className="text-sm text-slate-500">{formatFileSize(selectedFile.size)}</p>
                        </div>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={removeFile}
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    ) : (
                      <>
                        <Upload className="mx-auto h-12 w-12 text-slate-400" />
                        <p className="mt-4 text-sm font-medium text-slate-900">
                          Перетащите аудиофайл сюда
                        </p>
                        <p className="mt-1 text-sm text-slate-500">
                          или нажмите для выбора
                        </p>
                        <p className="mt-4 text-xs text-slate-400">
                          mp3, wav, m4a — до 500 МБ
                        </p>
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept="audio/*"
                          className="hidden"
                          onChange={handleFileSelect}
                        />
                        <Button
                          variant="outline"
                          className="mt-4"
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                        >
                          Выбрать файл
                        </Button>
                      </>
                    )}
                  </div>
                </TabsContent>

                <TabsContent value="video" className="mt-4">
                  <div
                    className={`rounded-lg border-2 border-dashed p-8 text-center transition-colors ${
                      isDragging ? "border-indigo-500 bg-indigo-50" : "border-slate-200"
                    }`}
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onDrop={handleDrop}
                  >
                    {selectedFile ? (
                      <div className="flex items-center justify-center gap-4">
                        <Video className="h-8 w-8 text-indigo-500" />
                        <div className="text-left">
                          <p className="font-medium text-slate-900">{selectedFile.name}</p>
                          <p className="text-sm text-slate-500">{formatFileSize(selectedFile.size)}</p>
                        </div>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={removeFile}
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    ) : (
                      <>
                        <Upload className="mx-auto h-12 w-12 text-slate-400" />
                        <p className="mt-4 text-sm font-medium text-slate-900">
                          Перетащите видеофайл сюда
                        </p>
                        <p className="mt-1 text-sm text-slate-500">
                          или нажмите для выбора
                        </p>
                        <p className="mt-4 text-xs text-slate-400">
                          mp4, webm, mov — до 2 ГБ
                        </p>
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept="video/*"
                          className="hidden"
                          onChange={handleFileSelect}
                        />
                        <Button
                          variant="outline"
                          className="mt-4"
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                        >
                          Выбрать файл
                        </Button>
                      </>
                    )}
                  </div>
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>

          {/* Generation Options */}
          <Card>
            <CardHeader>
              <CardTitle>Генерация материалов</CardTitle>
              <CardDescription>
                Выберите какие материалы создать
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="generate_notes"
                  checked={generateNotes}
                  onCheckedChange={(checked) => setValue("generate_notes", !!checked)}
                />
                <Label htmlFor="generate_notes" className="cursor-pointer">
                  Конспект урока
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="generate_homework"
                  checked={generateHomework}
                  onCheckedChange={(checked) => setValue("generate_homework", !!checked)}
                />
                <Label htmlFor="generate_homework" className="cursor-pointer">
                  Домашнее задание
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="generate_parent_report"
                  checked={generateParentReport}
                  onCheckedChange={(checked) => setValue("generate_parent_report", !!checked)}
                />
                <Label htmlFor="generate_parent_report" className="cursor-pointer">
                  Отчёт для родителей
                </Label>
              </div>
            </CardContent>
          </Card>

          {/* Actions */}
          <div className="flex items-center justify-end gap-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => navigate(ROUTES.LESSONS)}
            >
              Отмена
            </Button>
            <Button type="submit" disabled={createLessonMutation.isPending}>
              {createLessonMutation.isPending && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}
              Создать урок
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}

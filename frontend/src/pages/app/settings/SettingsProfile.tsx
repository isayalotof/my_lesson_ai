import { useRef } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { toast } from "sonner"
import { useMutation } from "@tanstack/react-query"
import { Camera, Loader2, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { PageHeader } from "@/components/layout"
import { useAuthStore } from "@/stores/auth"
import { getInitials, getAvatarUrl } from "@/lib/utils"
import { api, getErrorMessage } from "@/lib/api"

const profileSchema = z.object({
  full_name: z.string().min(2, "Минимум 2 символа").max(100),
  phone: z.string().optional(),
  timezone: z.string(),
})

const passwordSchema = z.object({
  current_password: z.string().min(1, "Введите текущий пароль"),
  new_password: z.string().min(8, "Минимум 8 символов").max(100),
  confirm_password: z.string(),
}).refine((data) => data.new_password === data.confirm_password, {
  message: "Пароли не совпадают",
  path: ["confirm_password"],
})

type ProfileFormData = z.infer<typeof profileSchema>
type PasswordFormData = z.infer<typeof passwordSchema>

const timezones = [
  { value: "Europe/Moscow", label: "Москва (UTC+3)" },
  { value: "Europe/Kaliningrad", label: "Калининград (UTC+2)" },
  { value: "Europe/Samara", label: "Самара (UTC+4)" },
  { value: "Asia/Yekaterinburg", label: "Екатеринбург (UTC+5)" },
  { value: "Asia/Novosibirsk", label: "Новосибирск (UTC+7)" },
  { value: "Asia/Vladivostok", label: "Владивосток (UTC+10)" },
]

export function SettingsProfile() {
  const { user, fetchUser } = useAuthStore()
  const fileInputRef = useRef<HTMLInputElement>(null)

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<ProfileFormData>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      full_name: user?.full_name || "",
      phone: user?.phone || "",
      timezone: user?.timezone || "Europe/Moscow",
    },
  })

  const {
    register: registerPassword,
    handleSubmit: handlePasswordSubmit,
    reset: resetPasswordForm,
    formState: { errors: passwordErrors },
  } = useForm<PasswordFormData>({
    resolver: zodResolver(passwordSchema),
    defaultValues: {
      current_password: "",
      new_password: "",
      confirm_password: "",
    },
  })

  const timezone = watch("timezone")

  const updateProfileMutation = useMutation({
    mutationFn: (data: Partial<ProfileFormData>) => api.users.updateProfile(data),
    onSuccess: async () => {
      await fetchUser()
      toast.success("Профиль обновлён")
    },
    onError: (error) => {
      toast.error(getErrorMessage(error))
    },
  })

  const uploadAvatarMutation = useMutation({
    mutationFn: (file: File) => api.users.uploadAvatar(file),
    onSuccess: async () => {
      await fetchUser()
      toast.success("Фото загружено")
    },
    onError: (error) => {
      toast.error(getErrorMessage(error))
    },
  })

  const deleteAvatarMutation = useMutation({
    mutationFn: () => api.users.deleteAvatar(),
    onSuccess: async () => {
      await fetchUser()
      toast.success("Фото удалено")
    },
    onError: (error) => {
      toast.error(getErrorMessage(error))
    },
  })

  const changePasswordMutation = useMutation({
    mutationFn: (data: { current_password: string; new_password: string }) =>
      api.auth.changePassword(data),
    onSuccess: () => {
      toast.success("Пароль успешно изменён")
      resetPasswordForm()
    },
    onError: (error) => {
      toast.error(getErrorMessage(error))
    },
  })

  const onSubmit = async (data: ProfileFormData) => {
    updateProfileMutation.mutate(data)
  }

  const onPasswordSubmit = async (data: PasswordFormData) => {
    changePasswordMutation.mutate({
      current_password: data.current_password,
      new_password: data.new_password,
    })
  }

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (file) {
      // Check file size (5MB)
      if (file.size > 5 * 1024 * 1024) {
        toast.error("Файл слишком большой. Максимум 5 МБ")
        return
      }

      // Check file type
      if (!file.type.startsWith('image/')) {
        toast.error("Можно загружать только изображения")
        return
      }

      uploadAvatarMutation.mutate(file)
    }
  }

  const handleDeleteAvatar = () => {
    if (confirm("Удалить фото профиля?")) {
      deleteAvatarMutation.mutate()
    }
  }

  return (
    <div>
      <PageHeader
        title="Профиль"
        description="Управление личными данными"
      />

      <div className="mx-auto max-w-2xl space-y-6">
        {/* Avatar */}
        <Card>
          <CardHeader>
            <CardTitle>Фото профиля</CardTitle>
          </CardHeader>
          <CardContent className="flex items-center gap-6">
            <Avatar className="h-20 w-20">
              <AvatarImage src={getAvatarUrl(user?.avatar_url)} />
              <AvatarFallback className="text-xl">
                {user ? getInitials(user.full_name) : "?"}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="hidden"
              />
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  className="gap-2"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploadAvatarMutation.isPending}
                >
                  {uploadAvatarMutation.isPending ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Загрузка...
                    </>
                  ) : (
                    <>
                      <Camera className="h-4 w-4" />
                      Загрузить фото
                    </>
                  )}
                </Button>
                {user?.avatar_url && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={handleDeleteAvatar}
                    disabled={deleteAvatarMutation.isPending}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                )}
              </div>
              <p className="mt-2 text-xs text-slate-500">
                JPG, PNG до 5 МБ
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Profile Form */}
        <Card>
          <CardHeader>
            <CardTitle>Личные данные</CardTitle>
            <CardDescription>
              Эта информация будет отображаться в отчётах
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="full_name">Полное имя</Label>
                <Input
                  id="full_name"
                  error={!!errors.full_name}
                  {...register("full_name")}
                  placeholder="Иванов Иван Иванович"
                />
                {errors.full_name && (
                  <p className="text-sm text-red-500">{errors.full_name.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  value={user?.email || ""}
                  disabled
                  className="bg-slate-50"
                />
                <p className="text-xs text-slate-500">
                  Email нельзя изменить
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="phone">Телефон</Label>
                <Input
                  id="phone"
                  type="tel"
                  placeholder="+7 (___) ___-__-__"
                  {...register("phone")}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="timezone">Часовой пояс</Label>
                <Select
                  value={timezone}
                  onValueChange={(value) => setValue("timezone", value)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {timezones.map((tz) => (
                      <SelectItem key={tz.value} value={tz.value}>
                        {tz.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="flex justify-end pt-4">
                <Button
                  type="submit"
                  disabled={updateProfileMutation.isPending}
                >
                  {updateProfileMutation.isPending ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Сохранение...
                    </>
                  ) : (
                    "Сохранить"
                  )}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        {/* Password Change */}
        <Card>
          <CardHeader>
            <CardTitle>Изменить пароль</CardTitle>
            <CardDescription>
              Обновите пароль для входа в аккаунт
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handlePasswordSubmit(onPasswordSubmit)} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="current_password">Текущий пароль</Label>
                <Input
                  id="current_password"
                  type="password"
                  error={!!passwordErrors.current_password}
                  {...registerPassword("current_password")}
                  placeholder="Введите текущий пароль"
                />
                {passwordErrors.current_password && (
                  <p className="text-sm text-red-500">{passwordErrors.current_password.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="new_password">Новый пароль</Label>
                <Input
                  id="new_password"
                  type="password"
                  error={!!passwordErrors.new_password}
                  {...registerPassword("new_password")}
                  placeholder="Минимум 8 символов"
                />
                {passwordErrors.new_password && (
                  <p className="text-sm text-red-500">{passwordErrors.new_password.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="confirm_password">Подтвердите пароль</Label>
                <Input
                  id="confirm_password"
                  type="password"
                  error={!!passwordErrors.confirm_password}
                  {...registerPassword("confirm_password")}
                  placeholder="Повторите новый пароль"
                />
                {passwordErrors.confirm_password && (
                  <p className="text-sm text-red-500">{passwordErrors.confirm_password.message}</p>
                )}
              </div>

              <div className="flex justify-end pt-4">
                <Button
                  type="submit"
                  disabled={changePasswordMutation.isPending}
                >
                  {changePasswordMutation.isPending ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Изменение...
                    </>
                  ) : (
                    "Изменить пароль"
                  )}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        {/* Danger Zone */}
        <Card className="border-red-200">
          <CardHeader>
            <CardTitle className="text-red-600">Опасная зона</CardTitle>
          </CardHeader>
          <CardContent className="flex items-center justify-between">
            <div>
              <p className="font-medium text-slate-900">Удалить аккаунт</p>
              <p className="text-sm text-slate-500">
                Все данные будут удалены безвозвратно
              </p>
            </div>
            <Button variant="destructive">Удалить</Button>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

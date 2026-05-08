import { useState } from "react"
import { Link, useNavigate } from "react-router-dom"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { Eye, EyeOff, CheckCircle } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Logo } from "@/components/layout"
import { ROUTES } from "@/lib/constants"
import { useAuthStore } from "@/stores/auth"
import { getErrorMessage } from "@/lib/api"

const registerSchema = z.object({
  full_name: z.string().min(2, "Минимум 2 символа").max(100, "Максимум 100 символов"),
  email: z.string().email("Введите корректный email"),
  password: z
    .string()
    .min(8, "Минимум 8 символов")
    .regex(/[A-Z]/, "Должен содержать заглавную букву")
    .regex(/[a-z]/, "Должен содержать строчную букву")
    .regex(/[0-9]/, "Должен содержать цифру"),
})

type RegisterFormData = z.infer<typeof registerSchema>

export function Register() {
  const navigate = useNavigate()
  const { register: registerUser } = useAuthStore()
  const [showPassword, setShowPassword] = useState(false)
  const [isLoading, setIsLoading] = useState(false)

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<RegisterFormData>({
    resolver: zodResolver(registerSchema),
  })

  const password = watch("password", "")

  const passwordRequirements = [
    { label: "Минимум 8 символов", met: password.length >= 8 },
    { label: "Заглавная буква", met: /[A-Z]/.test(password) },
    { label: "Строчная буква", met: /[a-z]/.test(password) },
    { label: "Содержит цифру", met: /[0-9]/.test(password) },
  ]

  const onSubmit = async (data: RegisterFormData) => {
    setIsLoading(true)
    try {
      await registerUser(data.email, data.password, data.full_name)
      toast.success("Добро пожаловать в Nota!")
      navigate(ROUTES.DASHBOARD)
    } catch (error) {
      toast.error(getErrorMessage(error))
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <Link to={ROUTES.HOME} className="inline-block">
            <Logo variant="full" className="justify-center" />
          </Link>
        </div>

        <Card>
          <CardHeader className="text-center">
            <CardTitle>Создайте аккаунт</CardTitle>
            <CardDescription>
              Начните бесплатно — 5 уроков в месяц
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="full_name">Полное имя</Label>
                <Input
                  id="full_name"
                  placeholder="Иван Петров"
                  error={!!errors.full_name}
                  {...register("full_name")}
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
                  placeholder="name@example.com"
                  error={!!errors.email}
                  {...register("email")}
                />
                {errors.email && (
                  <p className="text-sm text-red-500">{errors.email.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="password">Пароль</Label>
                <div className="relative">
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    placeholder="Придумайте пароль"
                    error={!!errors.password}
                    {...register("password")}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
                <div className="mt-2 space-y-1">
                  {passwordRequirements.map((req) => (
                    <div key={req.label} className="flex items-center gap-2 text-xs">
                      <CheckCircle
                        className={`h-3 w-3 ${
                          req.met ? "text-emerald-500" : "text-slate-300"
                        }`}
                      />
                      <span className={req.met ? "text-emerald-600" : "text-slate-500"}>
                        {req.label}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <Button type="submit" className="w-full" isLoading={isLoading}>
                Создать аккаунт
              </Button>
            </form>

            <p className="mt-6 text-center text-sm text-slate-500">
              Уже есть аккаунт?{" "}
              <Link to={ROUTES.LOGIN} className="text-indigo-500 hover:underline">
                Войти
              </Link>
            </p>

            <p className="mt-4 text-center text-xs text-slate-400">
              Регистрируясь, вы соглашаетесь с{" "}
              <Link to="/terms" className="underline">
                условиями использования
              </Link>{" "}
              и{" "}
              <Link to="/privacy" className="underline">
                политикой конфиденциальности
              </Link>
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

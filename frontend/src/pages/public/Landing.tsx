import { Link } from "react-router-dom"
import { ArrowRight, CheckCircle, Zap, Clock, Users, FileText, BarChart3 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Logo } from "@/components/layout"
import { ROUTES, PLANS } from "@/lib/constants"
import { formatCurrency } from "@/lib/utils"

const features = [
  {
    icon: Zap,
    title: "Мгновенная генерация",
    description: "Конспекты, ДЗ и отчёты готовы за 2 минуты после урока",
  },
  {
    icon: Clock,
    title: "Экономия времени",
    description: "40 минут на урок превращаются в 2 минуты загрузки заметок",
  },
  {
    icon: Users,
    title: "Отчёты для родителей",
    description: "Понятные отчёты на человеческом языке, без технического жаргона",
  },
  {
    icon: FileText,
    title: "Персонализированные ДЗ",
    description: "Задания под уровень каждого ученика с подсказками",
  },
  {
    icon: BarChart3,
    title: "Умная аналитика",
    description: "AI выявляет проблемные темы и даёт рекомендации",
  },
]

export function Landing() {
  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <header className="border-b border-slate-200">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Logo variant="full" />
          <div className="flex items-center gap-4">
            <Button variant="ghost" asChild>
              <Link to={ROUTES.LOGIN}>Войти</Link>
            </Button>
            <Button asChild>
              <Link to={ROUTES.REGISTER}>Начать бесплатно</Link>
            </Button>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="py-20 sm:py-32">
        <div className="mx-auto max-w-6xl px-4 text-center sm:px-6 lg:px-8">
          <h1 className="mx-auto max-w-4xl text-4xl font-bold tracking-tight text-slate-900 sm:text-6xl">
            Урок провёл —{" "}
            <span className="text-indigo-500">материалы готовы</span>
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg leading-8 text-slate-600">
            Nota превращает ваши заметки с урока в готовые конспекты, домашние задания
            и отчёты для родителей за пару минут. AI-методист в вашем кармане.
          </p>
          <div className="mt-10 flex items-center justify-center gap-4">
            <Button size="lg" asChild>
              <Link to={ROUTES.REGISTER}>
                Попробовать бесплатно
                <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
            <Button variant="outline" size="lg" asChild>
              <Link to={ROUTES.PRICING}>Тарифы</Link>
            </Button>
          </div>
          <p className="mt-4 text-sm text-slate-500">
            14 дней бесплатно, без привязки карты
          </p>
        </div>
      </section>

      {/* Features */}
      <section className="border-t border-slate-200 bg-slate-50 py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <h2 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              Всё для репетитора в одном месте
            </h2>
            <p className="mt-4 text-lg text-slate-600">
              Освободите время для того, что действительно важно — для ученика
            </p>
          </div>
          <div className="mt-16 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((feature) => (
              <Card key={feature.title} variant="elevated">
                <CardContent className="pt-6">
                  <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-lg bg-indigo-100 text-indigo-600">
                    <feature.icon className="h-6 w-6" />
                  </div>
                  <h3 className="text-lg font-semibold text-slate-900">
                    {feature.title}
                  </h3>
                  <p className="mt-2 text-slate-600">{feature.description}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing Preview */}
      <section className="py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <h2 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              Простые и понятные тарифы
            </h2>
            <p className="mt-4 text-lg text-slate-600">
              Начните бесплатно, масштабируйтесь когда понадобится
            </p>
          </div>
          <div className="mt-16 grid gap-8 lg:grid-cols-3">
            {PLANS.map((plan) => {
              const isRecommended = 'recommended' in plan && plan.recommended
              return (
              <Card
                key={plan.id}
                className={
                  isRecommended
                    ? "relative border-2 border-indigo-500"
                    : undefined
                }
              >
                {isRecommended && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-indigo-500 px-3 py-1 text-xs font-medium text-white">
                    Рекомендуем
                  </div>
                )}
                <CardContent className="pt-6">
                  <h3 className="text-xl font-semibold text-slate-900">
                    {plan.name}
                  </h3>
                  <div className="mt-4">
                    <span className="text-4xl font-bold text-slate-900">
                      {formatCurrency(plan.price)}
                    </span>
                    <span className="text-slate-500">/мес</span>
                  </div>
                  <ul className="mt-6 space-y-3">
                    {plan.features.slice(0, 5).map((feature) => (
                      <li key={feature} className="flex items-start gap-2">
                        <CheckCircle className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                        <span className="text-sm text-slate-600">{feature}</span>
                      </li>
                    ))}
                  </ul>
                  <Button
                    className="mt-6 w-full"
                    variant={isRecommended ? "default" : "outline"}
                    asChild
                  >
                    <Link to={ROUTES.REGISTER}>Начать</Link>
                  </Button>
                </CardContent>
              </Card>
            )})}

          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="border-t border-slate-200 bg-indigo-600 py-16">
        <div className="mx-auto max-w-6xl px-4 text-center sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
            Начните экономить время уже сегодня
          </h2>
          <p className="mt-4 text-lg text-indigo-100">
            Присоединяйтесь к сотням репетиторов, которые доверяют Nota
          </p>
          <Button size="lg" variant="secondary" className="mt-8" asChild>
            <Link to={ROUTES.REGISTER}>
              Попробовать бесплатно
              <ArrowRight className="ml-2 h-4 w-4" />
            </Link>
          </Button>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200 py-12">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
            <Logo variant="compact" />
            <p className="text-sm text-slate-500">
              © {new Date().getFullYear()} Nota. Все права защищены.
            </p>
            <div className="flex gap-4">
              <Link to="/terms" className="text-sm text-slate-500 hover:text-slate-700">
                Условия
              </Link>
              <Link to="/privacy" className="text-sm text-slate-500 hover:text-slate-700">
                Конфиденциальность
              </Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  )
}

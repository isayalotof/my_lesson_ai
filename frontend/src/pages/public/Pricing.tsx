import { useState } from "react"
import { Link } from "react-router-dom"
import { CheckCircle, XCircle, ArrowRight, Building2, User, Users } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Logo } from "@/components/layout"
import { ROUTES, PLANS, BUSINESS_PLANS } from "@/lib/constants"
import { formatCurrency } from "@/lib/utils"
import { Badge } from "@/components/ui/badge"

type CustomerType = 'individual' | 'business'
type BillingCycle = 'monthly' | 'yearly'

export function Pricing() {
  const [customerType, setCustomerType] = useState<CustomerType>('individual')
  const [billingCycle, setBillingCycle] = useState<BillingCycle>('monthly')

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

      {/* Hero Section */}
      <section className="py-16 sm:py-20">
        <div className="mx-auto max-w-6xl px-4 text-center sm:px-6 lg:px-8">
          <h1 className="text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">
            Простые и понятные тарифы
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-lg text-slate-600">
            Выберите план, который подходит именно вам. Все планы включают 14 дней бесплатного пробного периода.
          </p>

          {/* Customer Type Toggle */}
          <div className="mt-8 flex justify-center">
            <div className="inline-flex rounded-lg border border-slate-200 p-1">
              <button
                onClick={() => setCustomerType('individual')}
                className={`flex items-center gap-2 rounded-md px-6 py-2 text-sm font-medium transition-colors ${
                  customerType === 'individual'
                    ? 'bg-indigo-500 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <User className="h-4 w-4" />
                Репетиторам
              </button>
              <button
                onClick={() => setCustomerType('business')}
                className={`flex items-center gap-2 rounded-md px-6 py-2 text-sm font-medium transition-colors ${
                  customerType === 'business'
                    ? 'bg-indigo-500 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Building2 className="h-4 w-4" />
                Онлайн-школам
              </button>
            </div>
          </div>

          {/* Billing Cycle Toggle */}
          <div className="mt-6 flex items-center justify-center gap-4">
            <span className={`text-sm ${billingCycle === 'monthly' ? 'font-semibold text-slate-900' : 'text-slate-600'}`}>
              Ежемесячно
            </span>
            <button
              onClick={() => setBillingCycle(billingCycle === 'monthly' ? 'yearly' : 'monthly')}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                billingCycle === 'yearly' ? 'bg-indigo-500' : 'bg-slate-300'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                  billingCycle === 'yearly' ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
            <span className={`text-sm ${billingCycle === 'yearly' ? 'font-semibold text-slate-900' : 'text-slate-600'}`}>
              Ежегодно
              <Badge variant="secondary" className="ml-2">-17%</Badge>
            </span>
          </div>
        </div>
      </section>

      {/* Pricing Cards */}
      <section className="pb-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {customerType === 'individual' ? (
            // Individual Plans
            <div className="grid gap-8 lg:grid-cols-3">
              {PLANS.map((plan) => {
                const isRecommended = 'recommended' in plan && plan.recommended
                const price = billingCycle === 'yearly' ? plan.yearlyPrice : plan.price
                const displayPrice = billingCycle === 'yearly' ? Math.round(plan.yearlyPrice / 12) : plan.price

                return (
                  <Card
                    key={plan.id}
                    className={
                      isRecommended
                        ? "relative border-2 border-indigo-500 shadow-lg"
                        : "border-slate-200"
                    }
                  >
                    {isRecommended && (
                      <div className="absolute -top-4 left-1/2 -translate-x-1/2 rounded-full bg-indigo-500 px-4 py-1 text-sm font-medium text-white">
                        Рекомендуем
                      </div>
                    )}
                    <CardHeader>
                      <CardTitle className="text-2xl">{plan.name}</CardTitle>
                      <div className="mt-4">
                        <span className="text-5xl font-bold text-slate-900">
                          {formatCurrency(displayPrice)}
                        </span>
                        <span className="text-slate-500">/мес</span>
                      </div>
                      {billingCycle === 'yearly' && (
                        <p className="mt-2 text-sm text-slate-600">
                          {formatCurrency(price)} в год
                        </p>
                      )}
                    </CardHeader>
                    <CardContent className="space-y-6">
                      <div>
                        <h4 className="mb-3 text-sm font-semibold text-slate-900">Возможности:</h4>
                        <ul className="space-y-2">
                          {plan.features.map((feature) => (
                            <li key={feature} className="flex items-start gap-2">
                              <CheckCircle className="mt-0.5 h-5 w-5 shrink-0 text-emerald-500" />
                              <span className="text-sm text-slate-700">{feature}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                      {plan.limitations && plan.limitations.length > 0 && (
                        <div>
                          <h4 className="mb-3 text-sm font-semibold text-slate-900">Ограничения:</h4>
                          <ul className="space-y-2">
                            {plan.limitations.map((limitation) => (
                              <li key={limitation} className="flex items-start gap-2">
                                <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-slate-400" />
                                <span className="text-sm text-slate-500">{limitation}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                      <Button
                        className="w-full"
                        variant={isRecommended ? "default" : "outline"}
                        asChild
                      >
                        <Link to={ROUTES.REGISTER}>
                          Начать бесплатно
                          <ArrowRight className="ml-2 h-4 w-4" />
                        </Link>
                      </Button>
                    </CardContent>
                  </Card>
                )
              })}
            </div>
          ) : (
            // Business Plans
            <div className="grid gap-8 lg:grid-cols-3">
              {BUSINESS_PLANS.map((plan) => {
                const isRecommended = 'recommended' in plan && plan.recommended
                const pricePerSeat = billingCycle === 'yearly' ? plan.yearlyPricePerSeat : plan.pricePerSeat
                const displayPrice = billingCycle === 'yearly' ? Math.round(plan.yearlyPricePerSeat / 12) : plan.pricePerSeat

                return (
                  <Card
                    key={plan.id}
                    className={
                      isRecommended
                        ? "relative border-2 border-indigo-500 shadow-lg"
                        : "border-slate-200"
                    }
                  >
                    {isRecommended && (
                      <div className="absolute -top-4 left-1/2 -translate-x-1/2 rounded-full bg-indigo-500 px-4 py-1 text-sm font-medium text-white">
                        Рекомендуем
                      </div>
                    )}
                    <CardHeader>
                      <CardTitle className="text-2xl">{plan.name}</CardTitle>
                      <div className="mt-4">
                        <span className="text-5xl font-bold text-slate-900">
                          {formatCurrency(displayPrice)}
                        </span>
                        <span className="text-slate-500">/место/мес</span>
                      </div>
                      <div className="flex items-center gap-2 text-sm text-slate-600">
                        <Users className="h-4 w-4" />
                        <span>Минимум {plan.minSeats} мест</span>
                      </div>
                      {billingCycle === 'yearly' && (
                        <p className="mt-2 text-sm text-slate-600">
                          {formatCurrency(pricePerSeat)} за место в год
                        </p>
                      )}
                    </CardHeader>
                    <CardContent className="space-y-6">
                      <div className="rounded-lg bg-slate-50 p-3">
                        <p className="text-sm font-medium text-slate-900">
                          От {formatCurrency(displayPrice * plan.minSeats)}/мес
                        </p>
                        <p className="text-xs text-slate-600">
                          при минимальной команде {plan.minSeats} человек
                        </p>
                      </div>
                      <div>
                        <h4 className="mb-3 text-sm font-semibold text-slate-900">Возможности:</h4>
                        <ul className="space-y-2">
                          {plan.features.map((feature) => (
                            <li key={feature} className="flex items-start gap-2">
                              <CheckCircle className="mt-0.5 h-5 w-5 shrink-0 text-emerald-500" />
                              <span className="text-sm text-slate-700">{feature}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                      {plan.limitations && plan.limitations.length > 0 && (
                        <div>
                          <h4 className="mb-3 text-sm font-semibold text-slate-900">Ограничения:</h4>
                          <ul className="space-y-2">
                            {plan.limitations.map((limitation) => (
                              <li key={limitation} className="flex items-start gap-2">
                                <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-slate-400" />
                                <span className="text-sm text-slate-500">{limitation}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                      <Button
                        className="w-full"
                        variant={isRecommended ? "default" : "outline"}
                        asChild
                      >
                        <Link to={ROUTES.REGISTER}>
                          Связаться с нами
                          <ArrowRight className="ml-2 h-4 w-4" />
                        </Link>
                      </Button>
                    </CardContent>
                  </Card>
                )
              })}
            </div>
          )}
        </div>
      </section>

      {/* FAQ Section */}
      <section className="border-t border-slate-200 bg-slate-50 py-20">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <h2 className="text-center text-3xl font-bold tracking-tight text-slate-900">
            Часто задаваемые вопросы
          </h2>
          <div className="mt-12 space-y-8">
            <div>
              <h3 className="text-lg font-semibold text-slate-900">
                Как работает пробный период?
              </h3>
              <p className="mt-2 text-slate-600">
                Все новые пользователи получают 14 дней бесплатного доступа к любому тарифу.
                Привязка карты не требуется. После окончания пробного периода вы можете выбрать подходящий план.
              </p>
            </div>
            <div>
              <h3 className="text-lg font-semibold text-slate-900">
                Можно ли сменить тариф?
              </h3>
              <p className="mt-2 text-slate-600">
                Да, вы можете повысить или понизить тариф в любой момент. При повышении тарифа новые возможности
                становятся доступны сразу. При понижении изменения вступают в силу с начала следующего платёжного периода.
              </p>
            </div>
            <div>
              <h3 className="text-lg font-semibold text-slate-900">
                Что происходит при превышении лимита уроков?
              </h3>
              <p className="mt-2 text-slate-600">
                При достижении лимита уроков вы можете докупить дополнительные 30 записей за 990₽ или перейти
                на более высокий тариф. На тарифе Премиум лимит отсутствует.
              </p>
            </div>
            <div>
              <h3 className="text-lg font-semibold text-slate-900">
                Какие способы оплаты принимаются?
              </h3>
              <p className="mt-2 text-slate-600">
                Мы принимаем все основные банковские карты (Visa, MasterCard, МИР), а также оплату через ЮKassa.
                Для корпоративных клиентов доступна оплата по счёту.
              </p>
            </div>
            <div>
              <h3 className="text-lg font-semibold text-slate-900">
                Безопасны ли мои данные?
              </h3>
              <p className="mt-2 text-slate-600">
                Все данные хранятся в зашифрованном виде на серверах в РФ. Мы используем современные стандарты
                безопасности и регулярно проходим аудит безопасности. Ваши записи уроков видны только вам.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="border-t border-slate-200 bg-indigo-600 py-16">
        <div className="mx-auto max-w-6xl px-4 text-center sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
            Готовы начать экономить время?
          </h2>
          <p className="mt-4 text-lg text-indigo-100">
            Присоединяйтесь к сотням репетиторов и онлайн-школ, которые уже используют Nota
          </p>
          <Button size="lg" variant="secondary" className="mt-8" asChild>
            <Link to={ROUTES.REGISTER}>
              Начать бесплатно на 14 дней
              <ArrowRight className="ml-2 h-4 w-4" />
            </Link>
          </Button>
          <p className="mt-4 text-sm text-indigo-200">
            Без привязки карты • Отменить можно в любой момент
          </p>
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

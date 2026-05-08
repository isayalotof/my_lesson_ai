import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { Calendar, AlertCircle, Loader2 } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { PageHeader } from "@/components/layout"
import { LoadingSpinner } from "@/components/common"
import { api, getErrorMessage } from "@/lib/api"
import type { Subscription, UsageInfo, PlanInfo } from "@/types"

export function SettingsBilling() {
  const queryClient = useQueryClient()

  const { data: subscription, isLoading: isLoadingSubscription } = useQuery<Subscription>({
    queryKey: ['subscription'],
    queryFn: async () => {
      const response = await api.subscriptions.current()
      return response.data
    },
  })

  const { data: usage, isLoading: isLoadingUsage } = useQuery<UsageInfo>({
    queryKey: ['subscription', 'usage'],
    queryFn: async () => {
      const response = await api.subscriptions.usage()
      return response.data
    },
  })

  const { data: plans, isLoading: isLoadingPlans } = useQuery<PlanInfo[]>({
    queryKey: ['subscription', 'plans'],
    queryFn: async () => {
      const response = await api.subscriptions.plans()
      return response.data
    },
  })

  const upgradeMutation = useMutation({
    mutationFn: ({ plan, billing_cycle }: { plan: string; billing_cycle: 'monthly' | 'yearly' }) =>
      api.subscriptions.upgrade(plan, billing_cycle),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['subscription'] })
      toast.success("Тариф успешно изменён")
    },
    onError: (error) => {
      toast.error(getErrorMessage(error))
    },
  })

  if (isLoadingSubscription || isLoadingUsage || isLoadingPlans) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <LoadingSpinner size="lg" />
      </div>
    )
  }

  const currentPlan = plans?.find(p => p.name === subscription?.plan)
  const usagePercentage = usage ? (usage.lessons_used / usage.lessons_limit) * 100 : 0

  const handleUpgrade = (planName: string) => {
    if (confirm(`Изменить тариф на "${plans?.find(p => p.name === planName)?.display_name}"?`)) {
      upgradeMutation.mutate({ plan: planName, billing_cycle: 'monthly' })
    }
  }

  return (
    <div>
      <PageHeader
        title="Тариф и оплата"
        description="Управление подпиской и просмотр использования"
      />

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Current Plan */}
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Текущий тариф</CardTitle>
                  <CardDescription>
                    {currentPlan?.name || 'Не определен'}
                  </CardDescription>
                </div>
                <Badge variant={subscription?.status === 'active' ? 'default' : 'secondary'}>
                  {subscription?.status === 'active' ? 'Активна' : subscription?.status}
                </Badge>
              </div>
            </CardHeader>
            <CardContent>
              {currentPlan && (
                <div className="space-y-4">
                  <div className="flex items-baseline gap-2">
                    <span className="text-4xl font-bold">{currentPlan.price_monthly}</span>
                    <span className="text-slate-600">₽/месяц</span>
                  </div>
                  <ul className="space-y-2">
                    {currentPlan.features.map((feature, index) => (
                      <li key={index} className="flex items-start gap-2 text-sm">
                        <span className="text-green-600">✓</span>
                        <span>{feature}</span>
                      </li>
                    ))}
                  </ul>
                  {subscription?.current_period_end && (
                    <div className="flex items-center gap-2 text-sm text-slate-600 pt-4 border-t">
                      <Calendar className="h-4 w-4" />
                      <span>
                        Следующий платеж:{" "}
                        {new Date(subscription.current_period_end).toLocaleDateString('ru-RU')}
                      </span>
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Usage */}
          <Card>
            <CardHeader>
              <CardTitle>Использование</CardTitle>
              <CardDescription>Текущий расход в этом месяце</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium">Уроки</span>
                  <span className="text-sm text-slate-600">
                    {usage?.lessons_used || 0} из {usage?.lessons_limit || 0}
                  </span>
                </div>
                <Progress value={usagePercentage} className="h-2" />
                {usagePercentage > 80 && (
                  <Alert className="mt-4">
                    <AlertCircle className="h-4 w-4" />
                    <AlertDescription>
                      Вы использовали {Math.round(usagePercentage)}% лимита уроков.
                      Рассмотрите возможность обновления тарифа.
                    </AlertDescription>
                  </Alert>
                )}
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium">Хранилище</span>
                  <span className="text-sm text-slate-600">
                    {usage?.storage_used_mb || 0} МБ из {usage?.storage_limit_mb || 0} МБ
                  </span>
                </div>
                <Progress
                  value={usage ? (usage.storage_used_mb / usage.storage_limit_mb) * 100 : 0}
                  className="h-2"
                />
              </div>
            </CardContent>
          </Card>

          {/* Available Plans */}
          <Card>
            <CardHeader>
              <CardTitle>Доступные тарифы</CardTitle>
              <CardDescription>Выберите тариф, подходящий вам</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 sm:grid-cols-3">
                {plans?.map((plan) => (
                  <div
                    key={plan.name}
                    className={`rounded-lg border-2 p-4 ${
                      plan.name === subscription?.plan
                        ? 'border-indigo-600 bg-indigo-50'
                        : 'border-slate-200'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="font-semibold">{plan.display_name}</h3>
                      {plan.is_popular && (
                        <Badge variant="default" className="text-xs">Популярный</Badge>
                      )}
                    </div>
                    <p className="text-2xl font-bold mb-1">{plan.price_monthly} ₽</p>
                    <p className="text-xs text-slate-600 mb-4">в месяц</p>
                    <ul className="space-y-1 mb-4">
                      {plan.features.slice(0, 3).map((feature, index) => (
                        <li key={index} className="text-xs text-slate-600">
                          • {feature}
                        </li>
                      ))}
                    </ul>
                    <Button
                      variant={plan.name === subscription?.plan ? 'secondary' : 'default'}
                      className="w-full"
                      size="sm"
                      disabled={plan.name === subscription?.plan || upgradeMutation.isPending}
                      onClick={() => handleUpgrade(plan.name)}
                    >
                      {upgradeMutation.isPending ? (
                        <>
                          <Loader2 className="mr-2 h-3 w-3 animate-spin" />
                          Изменение...
                        </>
                      ) : plan.name === subscription?.plan ? (
                        'Текущий'
                      ) : (
                        'Выбрать'
                      )}
                    </Button>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Subscription Actions */}
        <div className="space-y-6">
          {subscription?.status === 'active' && subscription.plan !== 'free' && (
            <Card>
              <CardHeader>
                <CardTitle>Управление подпиской</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <p className="text-sm text-slate-600">
                  Вы можете отменить подписку в любое время.
                  Доступ сохранится до конца оплаченного периода.
                </p>
                <Button variant="outline" className="w-full" disabled>
                  Отменить подписку
                </Button>
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader>
              <CardTitle>Информация</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm text-slate-600">
              <p>
                • Изменить тариф можно в любое время
              </p>
              <p>
                • При повышении тарифа доступ открывается сразу
              </p>
              <p>
                • Неиспользованные уроки не переносятся на следующий месяц
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}

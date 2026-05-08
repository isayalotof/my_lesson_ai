import { useState } from "react"
import { Bell, Mail, MessageSquare } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Switch } from "@/components/ui/switch"
import { Label } from "@/components/ui/label"
import { PageHeader } from "@/components/layout"
import { toast } from "sonner"

export function SettingsNotifications() {
  const [settings, setSettings] = useState({
    emailNotifications: true,
    lessonReminders: true,
    weeklyReports: false,
    materialReady: true,
    studentUpdates: false,
    systemUpdates: true,
    marketingEmails: false,
  })

  const handleToggle = (key: keyof typeof settings) => {
    setSettings(prev => ({
      ...prev,
      [key]: !prev[key],
    }))
  }

  const handleSave = () => {
    toast.success("Настройки уведомлений сохранены")
  }

  return (
    <div>
      <PageHeader
        title="Уведомления"
        description="Настройте, как вы хотите получать уведомления"
      />

      <div className="grid gap-6 max-w-3xl">
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Mail className="h-5 w-5 text-indigo-600" />
              <CardTitle>Email уведомления</CardTitle>
            </div>
            <CardDescription>
              Получайте важные обновления на вашу электронную почту
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label htmlFor="emailNotifications">Email уведомления</Label>
                <p className="text-sm text-slate-500">
                  Получать все уведомления по email
                </p>
              </div>
              <Switch
                id="emailNotifications"
                checked={settings.emailNotifications}
                onCheckedChange={() => handleToggle('emailNotifications')}
              />
            </div>

            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label htmlFor="materialReady">Готовность материалов</Label>
                <p className="text-sm text-slate-500">
                  Уведомление когда материалы урока готовы
                </p>
              </div>
              <Switch
                id="materialReady"
                checked={settings.materialReady}
                onCheckedChange={() => handleToggle('materialReady')}
                disabled={!settings.emailNotifications}
              />
            </div>

            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label htmlFor="weeklyReports">Еженедельные отчеты</Label>
                <p className="text-sm text-slate-500">
                  Получать сводку о проведенных уроках
                </p>
              </div>
              <Switch
                id="weeklyReports"
                checked={settings.weeklyReports}
                onCheckedChange={() => handleToggle('weeklyReports')}
                disabled={!settings.emailNotifications}
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Bell className="h-5 w-5 text-indigo-600" />
              <CardTitle>Напоминания</CardTitle>
            </div>
            <CardDescription>
              Настройте напоминания о предстоящих событиях
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label htmlFor="lessonReminders">Напоминания об уроках</Label>
                <p className="text-sm text-slate-500">
                  Получать напоминания перед запланированными уроками
                </p>
              </div>
              <Switch
                id="lessonReminders"
                checked={settings.lessonReminders}
                onCheckedChange={() => handleToggle('lessonReminders')}
              />
            </div>

            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label htmlFor="studentUpdates">Обновления учеников</Label>
                <p className="text-sm text-slate-500">
                  Важные события и достижения учеников
                </p>
              </div>
              <Switch
                id="studentUpdates"
                checked={settings.studentUpdates}
                onCheckedChange={() => handleToggle('studentUpdates')}
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <MessageSquare className="h-5 w-5 text-indigo-600" />
              <CardTitle>Системные уведомления</CardTitle>
            </div>
            <CardDescription>
              Информация о системе и новых возможностях
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label htmlFor="systemUpdates">Системные обновления</Label>
                <p className="text-sm text-slate-500">
                  Информация о новых функциях и обновлениях
                </p>
              </div>
              <Switch
                id="systemUpdates"
                checked={settings.systemUpdates}
                onCheckedChange={() => handleToggle('systemUpdates')}
              />
            </div>

            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label htmlFor="marketingEmails">Маркетинговые письма</Label>
                <p className="text-sm text-slate-500">
                  Специальные предложения и новости продукта
                </p>
              </div>
              <Switch
                id="marketingEmails"
                checked={settings.marketingEmails}
                onCheckedChange={() => handleToggle('marketingEmails')}
              />
            </div>
          </CardContent>
        </Card>

        <div className="flex justify-end">
          <Button onClick={handleSave}>
            Сохранить настройки
          </Button>
        </div>
      </div>
    </div>
  )
}

import { useEffect } from "react"
import { BrowserRouter, Routes, Route, Navigate, Outlet } from "react-router-dom"
import { QueryClientProvider } from "@tanstack/react-query"
import { ReactQueryDevtools } from "@tanstack/react-query-devtools"
import { Toaster } from "@/components/ui/sonner"
import { TooltipProvider } from "@/components/ui/tooltip"
import { AppShell } from "@/components/layout"
import { LoadingSpinner } from "@/components/common"
import { queryClient } from "@/lib/query"
import { useAuthStore } from "@/stores/auth"

// Public pages
import { Landing } from "@/pages/public/Landing"
import { Login } from "@/pages/public/Login"
import { Register } from "@/pages/public/Register"
import { Pricing } from "@/pages/public/Pricing"

// App pages
import { Dashboard } from "@/pages/app/Dashboard"
import { StudentsList } from "@/pages/app/students/StudentsList"
import { StudentNew } from "@/pages/app/students/StudentNew"
import { StudentDetail } from "@/pages/app/students/StudentDetail"
import { StudentEdit } from "@/pages/app/students/StudentEdit"
import { LessonsList } from "@/pages/app/lessons/LessonsList"
import { LessonNew } from "@/pages/app/lessons/LessonNew"
import { TemplatesList } from "@/pages/app/templates/TemplatesList"
import { TemplateNew } from "@/pages/app/templates/TemplateNew"
import { SettingsProfile } from "@/pages/app/settings/SettingsProfile"
import { SettingsBilling } from "@/pages/app/settings/SettingsBilling"
import { SettingsNotifications } from "@/pages/app/settings/SettingsNotifications"

// Protected Route wrapper
function ProtectedRoute() {
  const { isAuthenticated, isLoading, user, subscription, logout, fetchUser, fetchSubscription } = useAuthStore()

  useEffect(() => {
    const token = localStorage.getItem('access_token')
    if (token && !user) {
      fetchUser()
      fetchSubscription()
    }
  }, [user, fetchUser, fetchSubscription])

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <LoadingSpinner size="lg" />
      </div>
    )
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />
  }

  return (
    <AppShell
      user={user ? {
        full_name: user.full_name,
        email: user.email,
        avatar_url: user.avatar_url,
      } : undefined}
      subscription={subscription ? {
        plan: subscription.plan,
        lessons_used: subscription.lessons_used,
        lessons_limit: subscription.lessons_limit,
      } : undefined}
      onLogout={logout}
    >
      <Outlet />
    </AppShell>
  )
}

// Public Route wrapper (redirect to app if authenticated)
function PublicRoute() {
  const { isAuthenticated } = useAuthStore()

  if (isAuthenticated) {
    return <Navigate to="/app" replace />
  }

  return <Outlet />
}

// App initialization
function AppInitializer({ children }: { children: React.ReactNode }) {
  const { fetchUser, fetchSubscription, setLoading } = useAuthStore()

  useEffect(() => {
    const token = localStorage.getItem('access_token')
    if (token) {
      Promise.all([fetchUser(), fetchSubscription()]).finally(() => {
        setLoading(false)
      })
    } else {
      setLoading(false)
    }
  }, [fetchUser, fetchSubscription, setLoading])

  return <>{children}</>
}

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <AppInitializer>
          <BrowserRouter>
            <Routes>
              {/* Public routes */}
              <Route path="/" element={<Landing />} />
              <Route path="/pricing" element={<Pricing />} />

              <Route element={<PublicRoute />}>
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />
              </Route>

              {/* Protected app routes */}
              <Route path="/app" element={<ProtectedRoute />}>
                <Route index element={<Dashboard />} />

                {/* Lessons */}
                <Route path="lessons" element={<LessonsList />} />
                <Route path="lessons/new" element={<LessonNew />} />
                <Route path="lessons/:id" element={<LessonsList />} />

                {/* Students */}
                <Route path="students" element={<StudentsList />} />
                <Route path="students/new" element={<StudentNew />} />
                <Route path="students/:id" element={<StudentDetail />} />
                <Route path="students/:id/edit" element={<StudentEdit />} />

                {/* Analytics */}
                <Route path="analytics" element={<Dashboard />} />

                {/* Templates */}
                <Route path="templates" element={<TemplatesList />} />
                <Route path="templates/new" element={<TemplateNew />} />

                {/* Settings */}
                <Route path="settings" element={<Navigate to="profile" replace />} />
                <Route path="settings/profile" element={<SettingsProfile />} />
                <Route path="settings/billing" element={<SettingsBilling />} />
                <Route path="settings/notifications" element={<SettingsNotifications />} />
              </Route>

              {/* Catch all - 404 */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
        </AppInitializer>
        <Toaster position="top-right" />
      </TooltipProvider>
      <ReactQueryDevtools initialIsOpen={false} />
    </QueryClientProvider>
  )
}

export default App

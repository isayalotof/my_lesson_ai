import { QueryClient } from '@tanstack/react-query'

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5, // 5 minutes
      gcTime: 1000 * 60 * 30, // 30 minutes (previously cacheTime)
      retry: 1,
      refetchOnWindowFocus: false,
    },
    mutations: {
      retry: 0,
    },
  },
})

// Query keys for type safety and consistency
export const queryKeys = {
  // Auth
  user: ['user'] as const,
  subscription: ['subscription'] as const,

  // Students
  students: {
    all: ['students'] as const,
    list: (filters?: Record<string, unknown>) => ['students', 'list', filters] as const,
    detail: (id: string) => ['students', 'detail', id] as const,
    stats: (id: string) => ['students', 'stats', id] as const,
  },

  // Lessons
  lessons: {
    all: ['lessons'] as const,
    list: (filters?: Record<string, unknown>) => ['lessons', 'list', filters] as const,
    detail: (id: string) => ['lessons', 'detail', id] as const,
    status: (id: string) => ['lessons', 'status', id] as const,
    materials: (lessonId: string, type: string) => ['lessons', 'materials', lessonId, type] as const,
  },

  // Analytics
  analytics: {
    dashboard: ['analytics', 'dashboard'] as const,
    student: (id: string) => ['analytics', 'student', id] as const,
  },

  // Templates
  templates: {
    all: ['templates'] as const,
    detail: (id: string) => ['templates', 'detail', id] as const,
  },

  // Billing
  billing: {
    subscription: ['billing', 'subscription'] as const,
    payments: ['billing', 'payments'] as const,
  },
} as const

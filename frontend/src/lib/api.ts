import axios, { type AxiosError, type AxiosInstance, type AxiosRequestConfig } from 'axios'
import type {
  ApiError,
  DashboardStats,
  Lesson,
  LessonFormData,
  LessonMaterial,
  LoginCredentials,
  PaginatedResponse,
  PlanInfo,
  RegisterData,
  Student,
  StudentFormData,
  Subscription,
  Template,
  TemplateFormData,
  TokenResponse,
  UsageInfo,
  User,
} from '@/types'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api/v1'

export const apiClient: AxiosInstance = axios.create({
  baseURL: API_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
})

// Request interceptor to add auth token
apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('access_token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => Promise.reject(error)
)

// Response interceptor for error handling and token refresh
apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError<ApiError>) => {
    const originalRequest = error.config as AxiosRequestConfig & { _retry?: boolean }

    // Handle 401 - try to refresh token
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true

      try {
        const refreshToken = localStorage.getItem('refresh_token')
        if (refreshToken) {
          const response = await axios.post<TokenResponse>(`${API_URL}/auth/refresh`, {
            refresh_token: refreshToken,
          })

          const { access_token, refresh_token } = response.data
          localStorage.setItem('access_token', access_token)
          localStorage.setItem('refresh_token', refresh_token)

          if (originalRequest.headers) {
            originalRequest.headers.Authorization = `Bearer ${access_token}`
          }

          return apiClient(originalRequest)
        }
      } catch {
        // Refresh failed - clear tokens and redirect to login
        localStorage.removeItem('access_token')
        localStorage.removeItem('refresh_token')
        window.location.href = '/login'
      }
    }

    return Promise.reject(error)
  }
)

// Helper function to handle API errors
export function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const apiError = error.response?.data as ApiError | undefined
    if (apiError?.message) {
      return apiError.message
    }
    if (error.message) {
      return error.message
    }
  }
  if (error instanceof Error) {
    return error.message
  }
  return 'Произошла неизвестная ошибка'
}

// API endpoints
export const api = {
  // Auth
  auth: {
    login: (data: LoginCredentials) =>
      apiClient.post<TokenResponse>('/auth/login', data),

    register: (data: RegisterData) =>
      apiClient.post<TokenResponse>('/auth/register', data),

    refresh: (refresh_token: string) =>
      apiClient.post<TokenResponse>('/auth/refresh', { refresh_token }),

    logout: () =>
      apiClient.post('/auth/logout'),

    me: () =>
      apiClient.get<User>('/auth/me'),

    changePassword: (data: { current_password: string; new_password: string }) =>
      apiClient.post('/auth/change-password', data),
  },

  // Users
  users: {
    getProfile: () =>
      apiClient.get<User>('/users/me'),

    updateProfile: (data: Partial<{
      full_name: string
      phone: string
      timezone: string
      avatar_url: string
    }>) =>
      apiClient.patch<User>('/users/me', data),

    uploadAvatar: (file: File) => {
      const formData = new FormData()
      formData.append('file', file)
      return apiClient.post<User>('/users/me/avatar', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
    },

    deleteAvatar: () =>
      apiClient.delete('/users/me/avatar'),
  },

  // Students
  students: {
    list: (params?: { page?: number; per_page?: number; search?: string; subject?: string }) =>
      apiClient.get<PaginatedResponse<Student>>('/students', { params }),

    get: (id: string) =>
      apiClient.get<Student>(`/students/${id}`),

    create: (data: StudentFormData) =>
      apiClient.post<Student>('/students', data),

    update: (id: string, data: Partial<StudentFormData>) =>
      apiClient.patch<Student>(`/students/${id}`, data),

    delete: (id: string) =>
      apiClient.delete(`/students/${id}`),
  },

  // Lessons
  lessons: {
    list: (params?: {
      page?: number
      per_page?: number
      student_id?: string
      status?: string
      subject?: string
      date_from?: string
      date_to?: string
    }) =>
      apiClient.get<PaginatedResponse<Lesson>>('/lessons', { params }),

    get: (id: string) =>
      apiClient.get<Lesson>(`/lessons/${id}`),

    create: (data: LessonFormData) =>
      apiClient.post<Lesson>('/lessons', data),

    update: (id: string, data: Partial<LessonFormData>) =>
      apiClient.patch<Lesson>(`/lessons/${id}`, data),

    delete: (id: string) =>
      apiClient.delete(`/lessons/${id}`),

    uploadFile: (id: string, file: File) => {
      const formData = new FormData()
      formData.append('file', file)
      return apiClient.post<Lesson>(`/lessons/${id}/upload`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        timeout: 600000, // 10 minutes for large files
      })
    },

    createWithFile: (data: LessonFormData, file: File) => {
      const formData = new FormData()
      formData.append('file', file)
      // Append lesson data as JSON
      Object.entries(data).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          formData.append(key, typeof value === 'object' ? JSON.stringify(value) : String(value))
        }
      })
      return apiClient.post<Lesson>('/lessons/with-file', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        timeout: 600000, // 10 minutes for large files
      })
    },

    generateMaterial: (id: string, materialType: string, regenerate = false) =>
      apiClient.post<LessonMaterial>(`/lessons/${id}/materials`, {
        material_type: materialType,
        regenerate,
      }),

    updateMaterial: (lessonId: string, materialId: string, content: string) =>
      apiClient.patch<LessonMaterial>(`/lessons/${lessonId}/materials/${materialId}`, {
        content,
      }),
  },

  // Templates
  templates: {
    list: (params?: { page?: number; per_page?: number; search?: string; subject?: string }) =>
      apiClient.get<PaginatedResponse<Template>>('/templates', { params }),

    get: (id: string) =>
      apiClient.get<Template>(`/templates/${id}`),

    create: (data: TemplateFormData) =>
      apiClient.post<Template>('/templates', data),

    update: (id: string, data: Partial<TemplateFormData>) =>
      apiClient.patch<Template>(`/templates/${id}`, data),

    delete: (id: string) =>
      apiClient.delete(`/templates/${id}`),

    use: (id: string) =>
      apiClient.post<Template>(`/templates/${id}/use`),
  },

  // Analytics
  analytics: {
    dashboard: () =>
      apiClient.get<DashboardStats>('/analytics/dashboard'),

    lessonsByPeriod: (period: 'day' | 'week' | 'month', count = 7) =>
      apiClient.get('/analytics/lessons-by-period', { params: { period, count } }),

    subjects: () =>
      apiClient.get('/analytics/subjects'),

    studentsProgress: (limit = 10) =>
      apiClient.get('/analytics/students-progress', { params: { limit } }),
  },

  // Subscriptions
  subscriptions: {
    current: () =>
      apiClient.get<Subscription>('/subscriptions/current'),

    usage: () =>
      apiClient.get<UsageInfo>('/subscriptions/usage'),

    plans: () =>
      apiClient.get<PlanInfo[]>('/subscriptions/plans'),

    upgrade: (plan: string, billing_cycle: 'monthly' | 'yearly' = 'monthly') =>
      apiClient.post<Subscription>('/subscriptions/upgrade', { plan, billing_cycle }),

    cancel: () =>
      apiClient.post('/subscriptions/cancel'),

    reactivate: () =>
      apiClient.post<Subscription>('/subscriptions/reactivate'),
  },
}

export default apiClient

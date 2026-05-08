// ═══════════════════════════════════════════════════════════════
// USER & AUTH TYPES
// ═══════════════════════════════════════════════════════════════

export interface User {
  id: string
  email: string
  full_name: string
  phone?: string
  timezone: string
  avatar_url?: string
  is_active: boolean
  is_verified: boolean
  created_at: string
  updated_at: string
  last_login_at?: string
}

export interface UserPreferences {
  language: string
  theme: string
  email_notifications: boolean
  lesson_reminders: boolean
  weekly_reports: boolean
  default_lesson_duration: number
}

export interface AuthState {
  user: User | null
  isAuthenticated: boolean
  isLoading: boolean
}

export interface LoginCredentials {
  email: string
  password: string
}

export interface RegisterData {
  email: string
  password: string
  full_name: string
  phone?: string
}

export interface TokenResponse {
  access_token: string
  refresh_token: string
  token_type: string
  expires_in: number
}

// ═══════════════════════════════════════════════════════════════
// SUBSCRIPTION TYPES
// ═══════════════════════════════════════════════════════════════

export type PlanType = 'free' | 'basic' | 'pro' | 'trial'
export type SubscriptionStatus = 'active' | 'canceled' | 'past_due' | 'trialing' | 'expired'

export interface Subscription {
  id: string
  user_id: string
  plan: PlanType
  status: SubscriptionStatus
  price_monthly: number
  currency: string
  current_period_start?: string
  current_period_end?: string
  trial_end?: string
  canceled_at?: string
  lessons_limit: number
  lessons_used: number
  storage_limit_mb: number
  storage_used_mb: number
  created_at: string
  updated_at: string
}

export interface UsageInfo {
  lessons_used: number
  lessons_limit: number
  lessons_remaining: number
  storage_used_mb: number
  storage_limit_mb: number
  storage_remaining_mb: number
  usage_percentage: number
  current_period_start?: string
  current_period_end?: string
}

export interface PlanInfo {
  name: string
  display_name: string
  price_monthly: number
  price_yearly: number
  currency: string
  lessons_limit: number
  storage_limit_mb: number
  features: string[]
  is_popular: boolean
}

// ═══════════════════════════════════════════════════════════════
// STUDENT TYPES
// ═══════════════════════════════════════════════════════════════

export type GradeLevel =
  | 'preschool'
  | 'grade_1' | 'grade_2' | 'grade_3' | 'grade_4' | 'grade_5'
  | 'grade_6' | 'grade_7' | 'grade_8' | 'grade_9' | 'grade_10' | 'grade_11'
  | 'university'
  | 'adult'

export interface Student {
  id: string
  user_id: string
  full_name: string
  avatar_url?: string
  grade_level?: GradeLevel
  email?: string
  phone?: string
  parent_name?: string
  parent_email?: string
  parent_phone?: string
  subjects?: string[]
  notes?: string
  total_lessons: number
  created_at: string
  updated_at: string
}

export interface StudentFormData {
  full_name: string
  grade_level?: GradeLevel
  email?: string
  phone?: string
  parent_name?: string
  parent_email?: string
  parent_phone?: string
  subjects?: string[]
  notes?: string
}

export const SUBJECTS = [
  'Математика',
  'Русский язык',
  'Английский язык',
  'Физика',
  'Химия',
  'Биология',
  'История',
  'Обществознание',
  'Информатика',
  'Литература',
  'География',
  'Другое',
] as const

export const GRADE_LEVELS: { value: GradeLevel; label: string }[] = [
  { value: 'preschool', label: 'Дошкольник' },
  { value: 'grade_1', label: '1 класс' },
  { value: 'grade_2', label: '2 класс' },
  { value: 'grade_3', label: '3 класс' },
  { value: 'grade_4', label: '4 класс' },
  { value: 'grade_5', label: '5 класс' },
  { value: 'grade_6', label: '6 класс' },
  { value: 'grade_7', label: '7 класс' },
  { value: 'grade_8', label: '8 класс' },
  { value: 'grade_9', label: '9 класс' },
  { value: 'grade_10', label: '10 класс' },
  { value: 'grade_11', label: '11 класс' },
  { value: 'university', label: 'Студент' },
  { value: 'adult', label: 'Взрослый' },
]

// ═══════════════════════════════════════════════════════════════
// LESSON TYPES
// ═══════════════════════════════════════════════════════════════

export type ProcessingStatus = 'pending' | 'processing' | 'completed' | 'failed'
export type InputType = 'text' | 'audio' | 'video'
export type MaterialType = 'lesson_notes' | 'homework' | 'parent_report' | 'summary'

export interface Lesson {
  id: string
  user_id: string
  student_id: string
  title: string
  subject: string
  topic?: string
  lesson_date: string
  duration_minutes?: number
  input_type: InputType
  input_text?: string
  input_file_url?: string
  input_file_name?: string
  transcription?: string
  status: ProcessingStatus
  processing_started_at?: string
  processing_completed_at?: string
  processing_error?: string
  created_at: string
  updated_at: string
  materials: LessonMaterial[]
  student_name?: string
}

export interface LessonMaterial {
  id: string
  lesson_id: string
  material_type: MaterialType
  title: string
  content: string
  word_count?: number
  ai_model?: string
  generation_time_ms?: number
  created_at: string
  updated_at: string
}

export interface LessonFormData {
  student_id: string
  title: string
  subject: string
  topic?: string
  lesson_date: string
  duration_minutes?: number
  input_type: InputType
  input_text?: string
  generate_notes: boolean
  generate_homework: boolean
  generate_parent_report: boolean
}

// ═══════════════════════════════════════════════════════════════
// TEMPLATE TYPES
// ═══════════════════════════════════════════════════════════════

export interface Template {
  id: string
  user_id: string
  name: string
  description?: string
  subject: string
  default_topic?: string
  default_duration_minutes?: number
  notes_template?: string
  homework_template?: string
  tags?: string[]
  use_count: number
  last_used_at?: string
  created_at: string
  updated_at: string
}

export interface TemplateFormData {
  name: string
  description?: string
  subject: string
  default_topic?: string
  default_duration_minutes?: number
  notes_template?: string
  homework_template?: string
  tags?: string[]
}

// ═══════════════════════════════════════════════════════════════
// API TYPES
// ═══════════════════════════════════════════════════════════════

export interface ApiError {
  error: string
  message: string
  details?: Record<string, unknown>
  status_code?: number
}

export interface PaginatedResponse<T> {
  items: T[]
  total: number
  page: number
  per_page: number
  pages: number
}

export interface MessageResponse {
  message: string
  success: boolean
  data?: Record<string, unknown>
}

// ═══════════════════════════════════════════════════════════════
// ANALYTICS TYPES
// ═══════════════════════════════════════════════════════════════

export interface DashboardStats {
  total_students: number
  total_lessons: number
  lessons_this_month: number
  lessons_this_week: number
  processing_lessons: number
  completed_lessons: number
  failed_lessons: number
  subjects: { subject: string; count: number }[]
  recent_activity: {
    id: string
    title: string
    subject: string
    status: ProcessingStatus
    created_at: string
  }[]
}

export interface LessonsByPeriod {
  period: string
  count: number
}

export interface SubjectStats {
  subject: string
  lesson_count: number
  student_count: number
}

export interface StudentProgress {
  student_id: string
  student_name: string
  total_lessons: number
  subjects: string[]
  last_lesson_date?: string
}

// ═══════════════════════════════════════════════════════════════
// NOTIFICATION TYPES
// ═══════════════════════════════════════════════════════════════

export type NotificationType = 'success' | 'error' | 'warning' | 'info'

export interface Notification {
  id: string
  type: NotificationType
  title: string
  message?: string
  duration?: number
}

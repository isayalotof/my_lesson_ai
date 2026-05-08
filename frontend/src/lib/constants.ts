// ═══════════════════════════════════════════════════════════════
// APPLICATION CONSTANTS
// ═══════════════════════════════════════════════════════════════

export const APP_NAME = 'Nota'
export const APP_DESCRIPTION = 'AI-методист в твоём кармане'
export const APP_TAGLINE = 'Урок провёл — материалы готовы'

// ═══════════════════════════════════════════════════════════════
// ROUTES
// ═══════════════════════════════════════════════════════════════

export const ROUTES = {
  // Public
  HOME: '/',
  LOGIN: '/login',
  REGISTER: '/register',
  RESET_PASSWORD: '/reset-password',
  PRICING: '/pricing',
  FEATURES: '/features',

  // App
  DASHBOARD: '/app',
  LESSONS: '/app/lessons',
  LESSON_NEW: '/app/lessons/new',
  LESSON: (id: string) => `/app/lessons/${id}`,
  LESSON_EDIT: (id: string) => `/app/lessons/${id}/edit`,

  STUDENTS: '/app/students',
  STUDENT_NEW: '/app/students/new',
  STUDENT: (id: string) => `/app/students/${id}`,
  STUDENT_EDIT: (id: string) => `/app/students/${id}/edit`,

  ANALYTICS: '/app/analytics',
  ANALYTICS_STUDENT: (id: string) => `/app/analytics/student/${id}`,

  TEMPLATES: '/app/templates',
  TEMPLATE_NEW: '/app/templates/new',
  TEMPLATE: (id: string) => `/app/templates/${id}`,

  SETTINGS: '/app/settings',
  SETTINGS_PROFILE: '/app/settings/profile',
  SETTINGS_BILLING: '/app/settings/billing',
  SETTINGS_NOTIFICATIONS: '/app/settings/notifications',
  SETTINGS_INTEGRATIONS: '/app/settings/integrations',
  SETTINGS_API: '/app/settings/api',
} as const

// ═══════════════════════════════════════════════════════════════
// NAVIGATION
// ═══════════════════════════════════════════════════════════════

export const MAIN_NAV_ITEMS = [
  { label: 'Главная', href: ROUTES.DASHBOARD, icon: 'LayoutDashboard' },
  { label: 'Уроки', href: ROUTES.LESSONS, icon: 'BookOpen' },
  { label: 'Ученики', href: ROUTES.STUDENTS, icon: 'Users' },
  { label: 'Аналитика', href: ROUTES.ANALYTICS, icon: 'BarChart3' },
  { label: 'Шаблоны', href: ROUTES.TEMPLATES, icon: 'FileText' },
] as const

export const SETTINGS_NAV_ITEMS = [
  { label: 'Профиль', href: ROUTES.SETTINGS_PROFILE, icon: 'User' },
  { label: 'Тариф и оплата', href: ROUTES.SETTINGS_BILLING, icon: 'CreditCard' },
  { label: 'Уведомления', href: ROUTES.SETTINGS_NOTIFICATIONS, icon: 'Bell' },
  { label: 'Интеграции', href: ROUTES.SETTINGS_INTEGRATIONS, icon: 'Plug', premium: true },
  { label: 'API', href: ROUTES.SETTINGS_API, icon: 'Code', premium: true },
] as const

// ═══════════════════════════════════════════════════════════════
// PRICING
// ═══════════════════════════════════════════════════════════════

// Тарифы для физических лиц (репетиторы)
export const PLANS = [
  {
    id: 'basic',
    name: 'Базовый',
    price: 990,
    yearlyPrice: 9900, // Со скидкой 17%: 990 * 12 * 0.83 = 9900
    features: [
      '60 уроков в месяц',
      'Загрузка текстовых заметок + код',
      'AI генерирует конспект, ДЗ, отчёт',
      'Email поддержка',
      'История 3 месяца',
    ],
    limitations: [
      'Без видео/аудио',
      'Без анализа вовлечённости',
      'Без интеграций',
    ],
  },
  {
    id: 'advanced',
    name: 'Продвинутый',
    price: 1990,
    yearlyPrice: 19900, // Со скидкой 17%: 1990 * 12 * 0.83 = 19900
    recommended: true,
    features: [
      '60 уроков в месяц',
      'Загрузка видео/аудио записи',
      'Подробный конспект с таймкодами',
      'Анализ вовлечённости учеников',
      'Приоритетная обработка',
      'Email + Chat поддержка',
      'История 6 месяцев',
    ],
    limitations: [
      'Без автоматических интеграций Zoom/Meet',
      'Без API доступа',
      'Без белого лейбла',
    ],
  },
  {
    id: 'premium',
    name: 'Премиум',
    price: 3990,
    yearlyPrice: 39900, // Со скидкой 17%: 3990 * 12 * 0.83 = 39900
    features: [
      'Безлимитные уроки',
      'Автоматическая интеграция Zoom/Meet API',
      'White label (белый лейбл)',
      'Приоритетная обработка ×3',
      'API доступ для интеграций',
      'Telegram поддержка 24/7',
      'История 12 месяцев',
      'Персональный менеджер',
    ],
    limitations: [],
  },
] as const

// Тарифы для юридических лиц (онлайн-школы)
export const BUSINESS_PLANS = [
  {
    id: 'team',
    name: 'Командный',
    pricePerSeat: 690,
    yearlyPricePerSeat: 5796, // Со скидкой 17%: 690 * 12 * 0.83
    minSeats: 5,
    features: [
      'Базовый функционал для каждого преподавателя',
      'Админ-панель школы',
      'Управление командой',
      'Общая статистика',
      'Email поддержка',
    ],
    limitations: [
      'Без видео/аудио',
      'Без LMS интеграций',
      'Без выделенного сервера',
    ],
  },
  {
    id: 'professional',
    name: 'Профессиональный',
    pricePerSeat: 1690,
    yearlyPricePerSeat: 14196, // Со скидкой 17%: 1690 * 12 * 0.83
    minSeats: 10,
    recommended: true,
    features: [
      'Продвинутый функционал для каждого преподавателя',
      'Интеграции с LMS',
      'Расширенная аналитика школы',
      'Брендирование',
      'Priority поддержка',
    ],
    limitations: [
      'Без выделенного сервера',
      'Без SLA гарантии',
    ],
  },
  {
    id: 'enterprise',
    name: 'Корпоративный',
    pricePerSeat: 1990,
    yearlyPricePerSeat: 16716, // Со скидкой 17%: 1990 * 12 * 0.83
    minSeats: 25,
    features: [
      'Премиум функционал для каждого преподавателя',
      'Выделенный сервер',
      'SLA 99.9% uptime',
      'Полная кастомизация',
      'Dedicated support менеджер',
      'Приоритетная разработка фич',
    ],
    limitations: [],
  },
] as const

// ═══════════════════════════════════════════════════════════════
// PROCESSING STATUSES
// ═══════════════════════════════════════════════════════════════

export const PROCESSING_STATUS_LABELS = {
  pending: 'В очереди',
  uploading: 'Загрузка',
  transcribing: 'Распознавание речи',
  analyzing: 'Анализ содержания',
  generating: 'Генерация материалов',
  completed: 'Готово',
  failed: 'Ошибка',
} as const

export const PROCESSING_STATUS_COLORS = {
  pending: 'slate',
  uploading: 'blue',
  transcribing: 'blue',
  analyzing: 'amber',
  generating: 'indigo',
  completed: 'emerald',
  failed: 'red',
} as const

// ═══════════════════════════════════════════════════════════════
// SUBJECTS
// ═══════════════════════════════════════════════════════════════

export const SUBJECTS = [
  'Программирование',
  'Математика',
  'Физика',
  'Английский язык',
  'Другое',
] as const

// ═══════════════════════════════════════════════════════════════
// FILE CONSTRAINTS
// ═══════════════════════════════════════════════════════════════

export const FILE_CONSTRAINTS = {
  video: {
    maxSize: 2 * 1024 * 1024 * 1024, // 2 GB
    maxSizeLabel: '2 GB',
    acceptedTypes: ['video/mp4', 'video/webm', 'video/quicktime', 'video/x-msvideo'],
    acceptedExtensions: ['.mp4', '.webm', '.mov', '.avi'],
  },
  audio: {
    maxSize: 500 * 1024 * 1024, // 500 MB
    maxSizeLabel: '500 MB',
    acceptedTypes: ['audio/mpeg', 'audio/wav', 'audio/mp4'],
    acceptedExtensions: ['.mp3', '.wav', '.m4a'],
  },
  image: {
    maxSize: 10 * 1024 * 1024, // 10 MB
    maxSizeLabel: '10 MB',
    acceptedTypes: ['image/jpeg', 'image/png', 'image/webp'],
    acceptedExtensions: ['.jpg', '.jpeg', '.png', '.webp'],
  },
  code: {
    maxSize: 1 * 1024 * 1024, // 1 MB
    maxSizeLabel: '1 MB',
    acceptedExtensions: ['.py', '.js', '.ts', '.java', '.cpp', '.c', '.go', '.rs', '.rb', '.php'],
  },
} as const

// ═══════════════════════════════════════════════════════════════
// MATERIAL TYPES
// ═══════════════════════════════════════════════════════════════

export const MATERIAL_TYPE_LABELS = {
  notes: 'Конспект',
  homework: 'Домашнее задание',
  parent_report: 'Отчёт для родителя',
} as const

export const MATERIAL_TYPE_ICONS = {
  notes: 'FileText',
  homework: 'ClipboardList',
  parent_report: 'FileCheck',
} as const

// ═══════════════════════════════════════════════════════════════
// VALIDATION
// ═══════════════════════════════════════════════════════════════

export const VALIDATION = {
  password: {
    minLength: 8,
    pattern: /^(?=.*[A-Za-z])(?=.*\d)[A-Za-z\d@$!%*#?&]{8,}$/,
  },
  name: {
    minLength: 2,
    maxLength: 50,
  },
  topic: {
    minLength: 3,
    maxLength: 200,
  },
  notes: {
    maxLength: 50000,
  },
} as const

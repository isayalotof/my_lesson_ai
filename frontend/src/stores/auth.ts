import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { User, Subscription } from '@/types'
import { api } from '@/lib/api'

interface AuthState {
  user: User | null
  subscription: Subscription | null
  isAuthenticated: boolean
  isLoading: boolean
  setUser: (user: User | null) => void
  setSubscription: (subscription: Subscription | null) => void
  setLoading: (loading: boolean) => void
  login: (email: string, password: string) => Promise<void>
  register: (email: string, password: string, full_name: string) => Promise<void>
  logout: () => void
  fetchUser: () => Promise<void>
  fetchSubscription: () => Promise<void>
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      subscription: null,
      isAuthenticated: false,
      isLoading: true,

      setUser: (user) =>
        set({
          user,
          isAuthenticated: !!user,
          isLoading: false,
        }),

      setSubscription: (subscription) => set({ subscription }),

      setLoading: (isLoading) => set({ isLoading }),

      login: async (email: string, password: string) => {
        const response = await api.auth.login({ email, password })
        const { access_token, refresh_token } = response.data

        localStorage.setItem('access_token', access_token)
        localStorage.setItem('refresh_token', refresh_token)

        // Fetch user profile
        await get().fetchUser()
        await get().fetchSubscription()
      },

      register: async (email: string, password: string, full_name: string) => {
        const response = await api.auth.register({ email, password, full_name })
        const { access_token, refresh_token } = response.data

        localStorage.setItem('access_token', access_token)
        localStorage.setItem('refresh_token', refresh_token)

        // Fetch user profile
        await get().fetchUser()
        await get().fetchSubscription()
      },

      logout: () => {
        localStorage.removeItem('access_token')
        localStorage.removeItem('refresh_token')
        set({
          user: null,
          subscription: null,
          isAuthenticated: false,
          isLoading: false,
        })
      },

      fetchUser: async () => {
        try {
          const response = await api.auth.me()
          set({
            user: response.data,
            isAuthenticated: true,
            isLoading: false,
          })
        } catch {
          set({
            user: null,
            isAuthenticated: false,
            isLoading: false,
          })
        }
      },

      fetchSubscription: async () => {
        try {
          const response = await api.subscriptions.current()
          set({ subscription: response.data })
        } catch {
          set({ subscription: null })
        }
      },
    }),
    {
      name: 'nota-auth',
      partialize: (state) => ({
        user: state.user,
        subscription: state.subscription,
        isAuthenticated: state.isAuthenticated,
      }),
    }
  )
)

import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import * as authApi from '../services/authApi'

export const useAuthStore = create(
  persist(
    (set, get) => ({
      user: null,
      token: null,
      isAuthenticated: false,
      isLoading: false,
      error: null,

      // Sign up
      signup: async (userData) => {
        set({ isLoading: true, error: null })
        try {
          const data = await authApi.signup(userData)
          set({
            user: data.user,
            token: data.token,
            isAuthenticated: true,
            isLoading: false,
            error: null
          })
          return { success: true }
        } catch (err) {
          set({ error: err.message, isLoading: false })
          return { success: false, error: err.message }
        }
      },

      // Sign in
      signin: async (credentials) => {
        set({ isLoading: true, error: null })
        try {
          const data = await authApi.signin(credentials)
          set({
            user: data.user,
            token: data.token,
            isAuthenticated: true,
            isLoading: false,
            error: null
          })
          return { success: true }
        } catch (err) {
          set({ error: err.message, isLoading: false })
          return { success: false, error: err.message }
        }
      },

      // Sign out
      signout: () => {
        set({
          user: null,
          token: null,
          isAuthenticated: false,
          isLoading: false,
          error: null
        })
      },

      // Fetch current user (for token validation)
      fetchCurrentUser: async () => {
        const token = get().token
        if (!token) {
          set({ user: null, isAuthenticated: false })
          return
        }

        set({ isLoading: true, error: null })
        try {
          const user = await authApi.getCurrentUser(token)
          set({
            user,
            isAuthenticated: true,
            isLoading: false
          })
        } catch (err) {
          // Token is invalid or expired
          set({
            user: null,
            token: null,
            isAuthenticated: false,
            isLoading: false,
            error: null
          })
        }
      },

      // Update profile
      updateProfile: async (profileData) => {
        const token = get().token
        if (!token) return { success: false, error: 'Not authenticated' }

        set({ isLoading: true, error: null })
        try {
          const user = await authApi.updateProfile(token, profileData)
          set({ user, isLoading: false })
          return { success: true }
        } catch (err) {
          set({ error: err.message, isLoading: false })
          return { success: false, error: err.message }
        }
      },

      // Change password
      changePassword: async (passwords) => {
        const token = get().token
        if (!token) return { success: false, error: 'Not authenticated' }

        set({ isLoading: true, error: null })
        try {
          await authApi.changePassword(token, passwords)
          set({ isLoading: false })
          return { success: true }
        } catch (err) {
          set({ error: err.message, isLoading: false })
          return { success: false, error: err.message }
        }
      },

      // Get token (for API calls)
      getToken: () => get().token,

      // Clear error
      clearError: () => set({ error: null })
    }),
    {
      name: 'auth-storage',
      version: 1,
      partialize: (state) => ({
        user: state.user,
        token: state.token,
        isAuthenticated: state.isAuthenticated
      }),
      // Handle storage errors and migrations
      onRehydrateStorage: () => (state, error) => {
        if (error) {
          console.error('Failed to rehydrate auth store:', error)
          // Clear corrupted storage
          localStorage.removeItem('auth-storage')
        }
      },
      // Migrate from older versions or corrupted data
      migrate: (persistedState, version) => {
        if (version === 0 || !persistedState) {
          // Reset to clean state if old version or corrupted
          return {
            user: null,
            token: null,
            isAuthenticated: false
          }
        }
        return persistedState
      }
    }
  )
)

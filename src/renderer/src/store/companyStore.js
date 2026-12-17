import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { getApiBaseUrl } from '../utils/apiBaseUrl'
import { useAuthStore } from './authStore'

const BASE_URL = getApiBaseUrl()

export const useCompanyStore = create(
  persist(
    (set, get) => ({
      currentCompany: null,
      isLoading: false,
      error: null,

      setCurrentCompany: (company) =>
        set({ currentCompany: company, error: null }),

      fetchCurrentCompany: async () => {
        const token = useAuthStore.getState().token
        if (!token) {
          set({ currentCompany: null, isLoading: false })
          return
        }

        set({ isLoading: true, error: null })
        try {
          const res = await fetch(`${BASE_URL}/companies/current`, {
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${token}`
            }
          })
          const data = await res.json()
          if (data.success && data.data) {
            set({ currentCompany: data.data, isLoading: false })
          } else {
            set({ currentCompany: null, isLoading: false })
          }
        } catch (err) {
          set({ error: err.message, isLoading: false, currentCompany: null })
        }
      },

        clearCompany: () =>
        set({ currentCompany: null, isLoading: false, error: null }),

      getCurrentCompanyId: () => {
        const state = get()
        return state.currentCompany?.id || null
      }
    }),
    {
      name: 'company-storage',
      partialize: (state) => ({ currentCompany: state.currentCompany })
    }
  )
)

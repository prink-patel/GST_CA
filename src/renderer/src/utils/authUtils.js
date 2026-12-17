import { useAuthStore } from '../store/authStore'

/**
 * Get the auth token from the auth store
 * @returns {string|null} The auth token or null
 */
export const getAuthToken = () => {
  return useAuthStore.getState().token
}

/**
 * Get headers with auth token
 * @returns {Object} Headers object with Authorization
 */
export const getAuthHeaders = () => {
  const token = getAuthToken()
  return {
    'Content-Type': 'application/json',
    ...(token ? { 'Authorization': `Bearer ${token}` } : {})
  }
}

/**
 * Handle unauthorized responses by signing out
 * @param {Response} response - Fetch response
 */
export const handleUnauthorized = (response) => {
  if (response.status === 401) {
    useAuthStore.getState().signout()
    window.location.hash = '#/auth'
  }
}

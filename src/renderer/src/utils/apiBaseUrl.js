const DESKTOP_API_BASE_URL = 'http://localhost:3001/api'
const WEB_API_BASE_URL = '/api'

const trimTrailingSlash = (value) => value.replace(/\/+$/, '')

export const getApiBaseUrl = () => {
  const configuredBaseUrl = import.meta.env.VITE_API_BASE_URL?.trim()
  if (configuredBaseUrl) {
    return trimTrailingSlash(configuredBaseUrl)
  }

  if (typeof window !== 'undefined' && (window.api || window.electron)) {
    return DESKTOP_API_BASE_URL
  }

  if (import.meta.env.DEV) {
    return DESKTOP_API_BASE_URL
  }

  return WEB_API_BASE_URL
}

export default getApiBaseUrl

import { getApiBaseUrl } from '../utils/apiBaseUrl'
import { getAuthHeaders, handleUnauthorized } from '../utils/authUtils'

/**
 * Authenticated fetch wrapper with standard error handling
 */
export const authFetch = async (url, options = {}) => {
  const baseUrl = getApiBaseUrl()
  const response = await fetch(`${baseUrl}${url}`, {
    ...options,
    headers: {
      ...getAuthHeaders(),
      ...options.headers
    }
  })
  return response
}

/**
 * Standard response handler with auth check
 */
export const handleAuthResponse = async (res) => {
  handleUnauthorized(res)

  let data
  const contentType = res.headers.get('content-type') || ''
  if (contentType.includes('application/json')) {
    try {
      data = await res.json()
    } catch {
      throw new Error('Server returned an invalid JSON response.')
    }
  } else {
    const text = await res.text()
    throw new Error(text || `Server error (${res.status})`)
  }

  if (!res.ok || !data.success) {
    throw new Error(data.error || 'Something went wrong.')
  }
  return data.data !== undefined ? data.data : data
}

/**
 * GET request with authentication
 */
export const authGet = async (url) => {
  const res = await authFetch(url)
  return handleAuthResponse(res)
}

/**
 * POST request with authentication
 */
export const authPost = async (url, data) => {
  const res = await authFetch(url, {
    method: 'POST',
    body: JSON.stringify(data)
  })
  return handleAuthResponse(res)
}

/**
 * PUT request with authentication
 */
export const authPut = async (url, data) => {
  const res = await authFetch(url, {
    method: 'PUT',
    body: JSON.stringify(data)
  })
  return handleAuthResponse(res)
}

/**
 * PATCH request with authentication
 */
export const authPatch = async (url, data) => {
  const res = await authFetch(url, {
    method: 'PATCH',
    body: JSON.stringify(data)
  })
  return handleAuthResponse(res)
}

/**
 * DELETE request with authentication
 */
export const authDelete = async (url, data = null) => {
  const options = { method: 'DELETE' }
  if (data) {
    options.body = JSON.stringify(data)
  }
  const res = await authFetch(url, options)
  return handleAuthResponse(res)
}

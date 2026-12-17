import { getApiBaseUrl } from '../utils/apiBaseUrl'

const handleResponse = async (res) => {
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
  return data.data
}

export const signup = async ({ username, firstName, lastName, email, phoneNumber, password }) => {
  const baseUrl = getApiBaseUrl()
  const res = await fetch(`${baseUrl}/auth/signup`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, firstName, lastName, email, phoneNumber, password })
  })
  return handleResponse(res)
}

export const signin = async ({ email, password }) => {
  const baseUrl = getApiBaseUrl()
  const res = await fetch(`${baseUrl}/auth/signin`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password })
  })
  return handleResponse(res)
}

export const getCurrentUser = async (token) => {
  const baseUrl = getApiBaseUrl()
  const res = await fetch(`${baseUrl}/auth/me`, {
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    }
  })
  return handleResponse(res)
}

export const updateProfile = async (token, data) => {
  const baseUrl = getApiBaseUrl()
  const res = await fetch(`${baseUrl}/auth/profile`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify(data)
  })
  return handleResponse(res)
}

export const changePassword = async (token, { currentPassword, newPassword }) => {
  const baseUrl = getApiBaseUrl()
  const res = await fetch(`${baseUrl}/auth/change-password`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify({ currentPassword, newPassword })
  })
  return handleResponse(res)
}

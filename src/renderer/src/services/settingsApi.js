// src/renderer/src/services/settingsApi.js

import { getApiBaseUrl } from '../utils/apiBaseUrl'
import { getAuthHeaders, handleUnauthorized } from '../utils/authUtils'

const BASE_URL = getApiBaseUrl()

const handleResponse = async (res) => {
  handleUnauthorized(res)
  const data = await res.json()
  if (!res.ok || !data.success) {
    throw new Error(data.error || 'Something went wrong.')
  }
  return data.data
}

export const getSettings = async (companyId) => {
  const params = new URLSearchParams()
  params.append('companyId', companyId)
  const res = await fetch(`${BASE_URL}/settings?${params.toString()}`, {
    headers: getAuthHeaders()
  })
  return handleResponse(res)
}

export const saveSettings = async (companyId, settings) => {
  const res = await fetch(`${BASE_URL}/settings`, {
    method: 'PUT',
    headers: getAuthHeaders(),
    body: JSON.stringify({ companyId, settings }),
  })
  return handleResponse(res)
}

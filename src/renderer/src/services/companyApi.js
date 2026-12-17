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

export const getCompanies = async ({
  showDeleted = false,
  name = '',
  regType = '',
  gstin = '',
  pan = '',
  status = '',
  sortKey = null,
  sortDir = 'asc'
} = {}) => {
  const params = new URLSearchParams()
  if (showDeleted) params.append('showDeleted', 'true')
  if (name) params.append('name', name)
  if (regType) params.append('regType', regType)
  if (gstin) params.append('gstin', gstin)
  if (pan) params.append('pan', pan)
  if (status) params.append('status', status)
  if (sortKey) params.append('sortKey', sortKey)
  if (sortDir) params.append('sortDir', sortDir)

  const res = await fetch(`${BASE_URL}/companies?${params.toString()}`, {
    headers: getAuthHeaders()
  })
  return handleResponse(res)
}

export const getCompany = async (id) => {
  const res = await fetch(`${BASE_URL}/companies/${id}`, {
    headers: getAuthHeaders()
  })
  return handleResponse(res)
}

export const createCompany = async (data) => {
  const res = await fetch(`${BASE_URL}/companies`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify(data)
  })
  return handleResponse(res)
}

export const updateCompany = async (id, data) => {
  const res = await fetch(`${BASE_URL}/companies/${id}`, {
    method: 'PUT',
    headers: getAuthHeaders(),
    body: JSON.stringify(data)
  })
  return handleResponse(res)
}

export const toggleCompanyStatus = async (id, status) => {
  const res = await fetch(`${BASE_URL}/companies/${id}/status`, {
    method: 'PATCH',
    headers: getAuthHeaders(),
    body: JSON.stringify({ status })
  })
  return handleResponse(res)
}

export const openCompanyAPI = async (id) => {
  const res = await fetch(`${BASE_URL}/companies/${id}/open`, {
    method: 'PATCH',
    headers: getAuthHeaders()
  })
  return handleResponse(res)
}

export const deleteCompany = async (id, deletedBy = 'Admin') => {
  const res = await fetch(`${BASE_URL}/companies/${id}`, {
    method: 'DELETE',
    headers: getAuthHeaders(),
    body: JSON.stringify({ deletedBy })
  })
  return handleResponse(res)
}

export const permanentDeleteCompany = async (id) => {
  const res = await fetch(`${BASE_URL}/companies/${id}/permanent`, {
    method: 'DELETE',
    headers: getAuthHeaders()
  })
  return handleResponse(res)
}

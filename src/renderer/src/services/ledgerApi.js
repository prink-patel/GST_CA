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

export const getLedgers = async (
  companyId,
  { showDeleted = false, sortKey = null, sortDir = 'asc' } = {}
) => {
  const params = new URLSearchParams()
  params.append('companyId', companyId)
  if (showDeleted) params.append('showDeleted', 'true')
  if (sortKey) params.append('sortKey', sortKey)
  if (sortDir) params.append('sortDir', sortDir)

  const res = await fetch(`${BASE_URL}/ledgers?${params.toString()}`, {
    headers: getAuthHeaders()
  })
  return handleResponse(res)
}

export const getLedger = async (id) => {
  const res = await fetch(`${BASE_URL}/ledgers/${id}`, {
    headers: getAuthHeaders()
  })
  return handleResponse(res)
}

export const createLedger = async (data) => {
  const res = await fetch(`${BASE_URL}/ledgers`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify(data)
  })
  return handleResponse(res)
}

export const updateLedger = async (id, data) => {
  const res = await fetch(`${BASE_URL}/ledgers/${id}`, {
    method: 'PUT',
    headers: getAuthHeaders(),
    body: JSON.stringify(data)
  })
  return handleResponse(res)
}

export const deleteLedger = async (id, deletedBy = 'Admin') => {
  const res = await fetch(`${BASE_URL}/ledgers/${id}`, {
    method: 'DELETE',
    headers: getAuthHeaders(),
    body: JSON.stringify({ deletedBy })
  })
  return handleResponse(res)
}

export const permanentDeleteLedger = async (id) => {
  const res = await fetch(`${BASE_URL}/ledgers/${id}/permanent`, {
    method: 'DELETE',
    headers: getAuthHeaders()
  })
  return handleResponse(res)
}

export const getLedgerStatement = async (id, { companyId, from = '', to = '' } = {}) => {
  const params = new URLSearchParams()
  if (companyId) params.append('companyId', companyId)
  if (from) params.append('from', from)
  if (to) params.append('to', to)
  const res = await fetch(`${BASE_URL}/ledgers/${id}/statement?${params.toString()}`, {
    headers: getAuthHeaders()
  })
  return handleResponse(res)
}

export const scanPartyDocument = async (payload) => {
  const res = await fetch(`${BASE_URL}/ledgers/scan-party`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify(payload)
  })
  return handleResponse(res)
}

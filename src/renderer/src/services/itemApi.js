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

export const getItems = async (companyId, { showDeleted = false, sortKey = null, sortDir = 'asc' } = {}) => {
  const params = new URLSearchParams()
  params.append('companyId', companyId)
  if (showDeleted) params.append('showDeleted', 'true')
  if (sortKey) params.append('sortKey', sortKey)
  if (sortDir) params.append('sortDir', sortDir)

  const res = await fetch(`${BASE_URL}/items?${params.toString()}`, {
    headers: getAuthHeaders()
  })
  return handleResponse(res)
}

export const getItem = async (id) => {
  const res = await fetch(`${BASE_URL}/items/${id}`, {
    headers: getAuthHeaders()
  })
  return handleResponse(res)
}

export const createItem = async (data) => {
  const res = await fetch(`${BASE_URL}/items`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify(data)
  })
  return handleResponse(res)
}

export const updateItem = async (id, data) => {
  const res = await fetch(`${BASE_URL}/items/${id}`, {
    method: 'PUT',
    headers: getAuthHeaders(),
    body: JSON.stringify(data)
  })
  return handleResponse(res)
}

export const deleteItem = async (id, deletedBy = 'Admin') => {
  const res = await fetch(`${BASE_URL}/items/${id}`, {
    method: 'DELETE',
    headers: getAuthHeaders(),
    body: JSON.stringify({ deletedBy })
  })
  return handleResponse(res)
}

export const permanentDeleteItem = async (id) => {
  const res = await fetch(`${BASE_URL}/items/${id}/permanent`, {
    method: 'DELETE',
    headers: getAuthHeaders()
  })
  return handleResponse(res)
}

export const auditStockCatalog = async (payload) => {
  const res = await fetch(`${BASE_URL}/items/audit-catalog`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify(payload)
  })
  return handleResponse(res)
}

export const bulkImportItems = async (payload) => {
  const res = await fetch(`${BASE_URL}/items/bulk-import`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify(payload)
  })
  return handleResponse(res)
}

export const getVariantOptions = async (companyId) => {
  const res = await fetch(`${BASE_URL}/items/variant-options?companyId=${companyId}`, {
    headers: getAuthHeaders()
  })
  return handleResponse(res)
}

export const createVariantOption = async (companyId, name) => {
  const res = await fetch(`${BASE_URL}/items/variant-options`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify({ companyId, name })
  })
  return handleResponse(res)
}

export const renameVariantOption = async (id, name) => {
  const res = await fetch(`${BASE_URL}/items/variant-options/${id}`, {
    method: 'PUT',
    headers: getAuthHeaders(),
    body: JSON.stringify({ name })
  })
  return handleResponse(res)
}

export const deleteVariantOption = async (id) => {
  const res = await fetch(`${BASE_URL}/items/variant-options/${id}`, {
    method: 'DELETE',
    headers: getAuthHeaders()
  })
  return handleResponse(res)
}

export const reorderVariantOptions = async (orderedIds) => {
  const res = await fetch(`${BASE_URL}/items/variant-options/reorder`, {
    method: 'PUT',
    headers: getAuthHeaders(),
    body: JSON.stringify({ orderedIds })
  })
  return handleResponse(res)
}

export const getOllamaModels = async () => {
  const res = await fetch(`${BASE_URL}/items/ollama-models`, {
    headers: getAuthHeaders()
  })
  return handleResponse(res)
}

export const getImportHistory = async (companyId) => {
  const res = await fetch(`${BASE_URL}/items/import-history?companyId=${companyId}`, {
    headers: getAuthHeaders()
  })
  return handleResponse(res)
}

// import { getApiBaseUrl } from '../utils/apiBaseUrl'

// const BASE_URL = getApiBaseUrl()

// const handleResponse = async (res) => {
//   const data = await res.json()
//   if (!res.ok || !data.success) {
//     throw new Error(data.error || 'Something went wrong.')
//   }
//   return data.data
// }

// export const getPurchases = async (
//   companyId,
//   { showDeleted = false, sortKey = null, sortDir = 'asc', transType = 'Purchase' } = {}
// ) => {
//   const params = new URLSearchParams()
//   params.append('companyId', companyId)
//   params.append('transType', transType)
//   if (showDeleted) params.append('showDeleted', 'true')
//   if (sortKey) params.append('sortKey', sortKey)
//   if (sortDir) params.append('sortDir', sortDir)
//   const res = await fetch(`${BASE_URL}/purchases?${params.toString()}`)
//   return handleResponse(res)
// }

// export const getPurchaseById = async (id) => {
//   const res = await fetch(`${BASE_URL}/purchases/${id}`)
//   return handleResponse(res)
// }

// export const createPurchase = async (payload) => {
//   const res = await fetch(`${BASE_URL}/purchases`, {
//     method: 'POST',
//     headers: { 'Content-Type': 'application/json' },
//     body: JSON.stringify(payload),
//   })
//   return handleResponse(res)
// }

// export const updatePurchase = async (id, payload) => {
//   const res = await fetch(`${BASE_URL}/purchases/${id}`, {
//     method: 'PUT',
//     headers: { 'Content-Type': 'application/json' },
//     body: JSON.stringify(payload),
//   })
//   return handleResponse(res)
// }

// export const softDeletePurchase = async (id, deletedBy = 'Admin') => {
//   const res = await fetch(`${BASE_URL}/purchases/${id}`, {
//     method: 'DELETE',
//     headers: { 'Content-Type': 'application/json' },
//     body: JSON.stringify({ deletedBy }),
//   })
//   return handleResponse(res)
// }

// export const permanentDeletePurchase = async (id) => {
//   const res = await fetch(`${BASE_URL}/purchases/${id}/permanent`, {
//     method: 'DELETE',
//   })
//   return handleResponse(res)
// }

// // ── Inward No helpers ─────────────────────────────────────────────────────────

// export const getNextInwardNo = async (companyId, prefix = 'P-') => {
//   const params = new URLSearchParams()
//   params.append('companyId', companyId)
//   params.append('prefix', prefix)
//   const res = await fetch(`${BASE_URL}/purchases/next-inward?${params.toString()}`)
//   return handleResponse(res)
// }

// export const checkInwardNoExists = async (companyId, inwardNo) => {
//   const params = new URLSearchParams()
//   params.append('companyId', companyId)
//   params.append('inwardNo', inwardNo)
//   const res = await fetch(`${BASE_URL}/purchases/check-inward?${params.toString()}`)
//   const data = await res.json()
//   return data.exists === true
// }

// export const getMaxInwardSeq = async (companyId, prefix = 'P-') => {
//   const params = new URLSearchParams()
//   params.append('companyId', companyId)
//   params.append('prefix', prefix)
//   const res = await fetch(`${BASE_URL}/purchases/max-inward?${params.toString()}`)
//   return handleResponse(res)
// }

// // ── Purchase Return variants ──────────────────────────────────────────────────

// export const getPurchaseReturns = async (
//   companyId,
//   { showDeleted = false, sortKey = null, sortDir = 'asc' } = {}
// ) => getPurchases(companyId, { showDeleted, sortKey, sortDir, transType: 'PurchaseReturn' })

// export const createPurchaseReturn = async (payload) =>
//   createPurchase({ ...payload, transType: 'PurchaseReturn' })

// export const updatePurchaseReturn = async (id, payload) => updatePurchase(id, payload)

// export const softDeletePurchaseReturn = async (id, deletedBy = 'Admin') =>
//   softDeletePurchase(id, deletedBy)

// export const permanentDeletePurchaseReturn = async (id) => permanentDeletePurchase(id)


// src/renderer/src/services/purchaseApi.js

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

export const getPurchases = async (
  companyId,
  { showDeleted = false, sortKey = null, sortDir = 'asc', transType = 'Purchase' } = {}
) => {
  const params = new URLSearchParams()
  params.append('companyId', companyId)
  params.append('transType', transType)
  if (showDeleted) params.append('showDeleted', 'true')
  if (sortKey) params.append('sortKey', sortKey)
  if (sortDir) params.append('sortDir', sortDir)
  const res = await fetch(`${BASE_URL}/purchases?${params.toString()}`, {
    headers: getAuthHeaders()
  })
  return handleResponse(res)
}

export const getPurchaseById = async (id) => {
  const res = await fetch(`${BASE_URL}/purchases/${id}`, {
    headers: getAuthHeaders()
  })
  return handleResponse(res)
}

export const createPurchase = async (payload) => {
  const res = await fetch(`${BASE_URL}/purchases`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify(payload),
  })
  return handleResponse(res)
}

export const updatePurchase = async (id, payload) => {
  const res = await fetch(`${BASE_URL}/purchases/${id}`, {
    method: 'PUT',
    headers: getAuthHeaders(),
    body: JSON.stringify(payload),
  })
  return handleResponse(res)
}

export const softDeletePurchase = async (id, deletedBy = 'Admin') => {
  const res = await fetch(`${BASE_URL}/purchases/${id}`, {
    method: 'DELETE',
    headers: getAuthHeaders(),
    body: JSON.stringify({ deletedBy }),
  })
  return handleResponse(res)
}

export const permanentDeletePurchase = async (id) => {
  const res = await fetch(`${BASE_URL}/purchases/${id}/permanent`, {
    method: 'DELETE',
    headers: getAuthHeaders()
  })
  return handleResponse(res)
}

// ── Inward No helpers ─────────────────────────────────────────────────────────

export const getNextInwardNo = async (companyId, prefix = 'P-', startSeq = '1001') => {
  const params = new URLSearchParams()
  params.append('companyId', companyId)
  params.append('prefix', prefix)
  params.append('startSeq', startSeq)
  const res = await fetch(`${BASE_URL}/purchases/next-inward?${params.toString()}`, {
    headers: getAuthHeaders()
  })
  return handleResponse(res)
}

export const checkInwardNoExists = async (companyId, inwardNo) => {
  const params = new URLSearchParams()
  params.append('companyId', companyId)
  params.append('inwardNo', inwardNo)
  const res = await fetch(`${BASE_URL}/purchases/check-inward?${params.toString()}`, {
    headers: getAuthHeaders()
  })
  handleUnauthorized(res)
  const data = await res.json()
  return data.exists === true
}

export const getMaxInwardSeq = async (companyId, prefix = 'P-') => {
  const params = new URLSearchParams()
  params.append('companyId', companyId)
  params.append('prefix', prefix)
  const res = await fetch(`${BASE_URL}/purchases/max-inward?${params.toString()}`, {
    headers: getAuthHeaders()
  })
  return handleResponse(res)
}

// ── Purchase Return variants ──────────────────────────────────────────────────

export const getPurchaseReturns = async (
  companyId,
  { showDeleted = false, sortKey = null, sortDir = 'asc' } = {}
) => getPurchases(companyId, { showDeleted, sortKey, sortDir, transType: 'PurchaseReturn' })

export const createPurchaseReturn = async (payload) =>
  createPurchase({ ...payload, transType: 'PurchaseReturn' })

export const updatePurchaseReturn = async (id, payload) => updatePurchase(id, payload)

export const softDeletePurchaseReturn = async (id, deletedBy = 'Admin') =>
  softDeletePurchase(id, deletedBy)

export const permanentDeletePurchaseReturn = async (id) => permanentDeletePurchase(id)

export const scanPurchaseBill = async (payload) => {
  const res = await fetch(`${BASE_URL}/purchases/scan-bill`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify(payload),
  })
  return handleResponse(res)
}

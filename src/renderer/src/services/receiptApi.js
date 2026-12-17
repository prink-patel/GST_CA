// // src/renderer/src/services/receiptApi.js

// import { getApiBaseUrl } from '../utils/apiBaseUrl'

// const BASE_URL = getApiBaseUrl()

// const handleResponse = async (res) => {
//   const data = await res.json()
//   if (!res.ok || !data.success) {
//     throw new Error(data.error || 'Something went wrong.')
//   }
//   return data.data !== undefined ? data.data : data
// }

// // ── Voucher Number Helpers ───────────────────────────────────────────────────

// export const getNextReceiptVoucherNo = async (companyId, prefix = 'RCT-', startSeq = '26001') => {
//   const params = new URLSearchParams()
//   params.append('companyId', companyId)
//   params.append('prefix', prefix)
//   params.append('startSeq', startSeq)
//   const res = await fetch(`${BASE_URL}/receipts/next-voucher?${params.toString()}`)
//   return handleResponse(res)
// }

// export const checkReceiptVoucherNoExists = async (companyId, voucherNo, excludeId = null) => {
//   const params = new URLSearchParams()
//   params.append('companyId', companyId)
//   params.append('voucherNo', voucherNo)
//   if (excludeId) params.append('excludeId', excludeId)
//   const res = await fetch(`${BASE_URL}/receipts/check-voucher?${params.toString()}`)
//   const data = await res.json()
//   return data.exists === true
// }

// // ── Pending Invoices for Allocation ──────────────────────────────────────────

// export const getReceiptPendingInvoices = async (companyId, { partyLedgerId, invoiceType } = {}) => {
//   const params = new URLSearchParams()
//   params.append('companyId', companyId)
//   if (partyLedgerId) params.append('partyLedgerId', partyLedgerId)
//   if (invoiceType) params.append('invoiceType', invoiceType)
//   const res = await fetch(`${BASE_URL}/receipts/pending-invoices?${params.toString()}`)
//   return handleResponse(res)
// }

// // ── Summary ──────────────────────────────────────────────────────────────────

// export const getReceiptSummary = async (companyId) => {
//   const params = new URLSearchParams()
//   params.append('companyId', companyId)
//   const res = await fetch(`${BASE_URL}/receipts/summary?${params.toString()}`)
//   return handleResponse(res)
// }

// // ── CRUD ─────────────────────────────────────────────────────────────────────

// export const getReceipts = async (
//   companyId,
//   { showDeleted = false, sortKey = null, sortDir = 'asc' } = {}
// ) => {
//   const params = new URLSearchParams()
//   params.append('companyId', companyId)
//   if (showDeleted) params.append('showDeleted', 'true')
//   if (sortKey) params.append('sortKey', sortKey)
//   if (sortDir) params.append('sortDir', sortDir)
//   const res = await fetch(`${BASE_URL}/receipts?${params.toString()}`)
//   return handleResponse(res)
// }

// export const getReceiptById = async (id) => {
//   const res = await fetch(`${BASE_URL}/receipts/${id}`)
//   return handleResponse(res)
// }

// export const createReceipt = async (payload) => {
//   const res = await fetch(`${BASE_URL}/receipts`, {
//     method: 'POST',
//     headers: { 'Content-Type': 'application/json' },
//     body: JSON.stringify(payload),
//   })
//   return handleResponse(res)
// }

// export const updateReceipt = async (id, payload) => {
//   const res = await fetch(`${BASE_URL}/receipts/${id}`, {
//     method: 'PUT',
//     headers: { 'Content-Type': 'application/json' },
//     body: JSON.stringify(payload),
//   })
//   return handleResponse(res)
// }

// export const softDeleteReceipt = async (id, deletedBy = 'Admin') => {
//   const res = await fetch(`${BASE_URL}/receipts/${id}`, {
//     method: 'DELETE',
//     headers: { 'Content-Type': 'application/json' },
//     body: JSON.stringify({ deletedBy }),
//   })
//   return handleResponse(res)
// }

// export const permanentDeleteReceipt = async (id) => {
//   const res = await fetch(`${BASE_URL}/receipts/${id}/permanent`, {
//     method: 'DELETE',
//   })
//   return handleResponse(res)
// }


// src/renderer/src/services/receiptApi.js

import { getApiBaseUrl } from '../utils/apiBaseUrl'
import { getAuthHeaders, handleUnauthorized } from '../utils/authUtils'

const BASE_URL = getApiBaseUrl()

// ── Shared response handler (same pattern as ledgerApi.js) ───────────────────
const handleResponse = async (res) => {
  handleUnauthorized(res)
  const data = await res.json()
  if (!res.ok || !data.success) {
    throw new Error(data.error || 'Something went wrong.')
  }
  return data.data
}

// ── Get all receipts ─────────────────────────────────────────────────────────
export const getReceipts = async (companyId, { showDeleted = false, sortKey = null, sortDir = 'desc' } = {}) => {
  const params = new URLSearchParams()
  params.append('companyId', companyId)
  if (showDeleted) params.append('showDeleted', 'true')
  if (sortKey) params.append('sortKey', sortKey)
  if (sortDir) params.append('sortDir', sortDir)

  const res = await fetch(`${BASE_URL}/receipts?${params.toString()}`, {
    headers: getAuthHeaders()
  })
  return handleResponse(res)
}

// ── Get single receipt ───────────────────────────────────────────────────────
export const getReceipt = async (id) => {
  const res = await fetch(`${BASE_URL}/receipts/${id}`, {
    headers: getAuthHeaders()
  })
  return handleResponse(res)
}

// ── Create receipt ───────────────────────────────────────────────────────────
export const createReceipt = async (data) => {
  const res = await fetch(`${BASE_URL}/receipts`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify(data),
  })
  return handleResponse(res)
}

// ── Update receipt ───────────────────────────────────────────────────────────
export const updateReceipt = async (id, data) => {
  const res = await fetch(`${BASE_URL}/receipts/${id}`, {
    method: 'PUT',
    headers: getAuthHeaders(),
    body: JSON.stringify(data),
  })
  return handleResponse(res)
}

// ── Soft delete receipt ──────────────────────────────────────────────────────
export const softDeleteReceipt = async (id, deletedBy = 'Admin') => {
  const res = await fetch(`${BASE_URL}/receipts/${id}`, {
    method: 'DELETE',
    headers: getAuthHeaders(),
    body: JSON.stringify({ deletedBy }),
  })
  return handleResponse(res)
}

// ── Permanent delete receipt ─────────────────────────────────────────────────
export const permanentDeleteReceipt = async (id) => {
  const res = await fetch(`${BASE_URL}/receipts/${id}/permanent`, {
    method: 'DELETE',
    headers: getAuthHeaders()
  })
  return handleResponse(res)
}

// ── Get receipt summary (dashboard cards) ────────────────────────────────────
export const getReceiptSummary = async (companyId) => {
  const params = new URLSearchParams()
  params.append('companyId', companyId)

  const res = await fetch(`${BASE_URL}/receipts/summary?${params.toString()}`, {
    headers: getAuthHeaders()
  })
  return handleResponse(res)
}

// ── Get next voucher number ──────────────────────────────────────────────────
export const getNextReceiptVoucherNo = async (companyId, prefix, startSeq) => {
  const params = new URLSearchParams()
  params.append('companyId', companyId)
  if (prefix) params.append('prefix', prefix)
  if (startSeq) params.append('startSeq', startSeq)

  const res = await fetch(`${BASE_URL}/receipts/next-voucher?${params.toString()}`, {
    headers: getAuthHeaders()
  })
  return handleResponse(res)
}

// ── Check voucher number exists ──────────────────────────────────────────────
export const checkReceiptVoucherNoExists = async (companyId, voucherNo, excludeId) => {
  const params = new URLSearchParams()
  params.append('companyId', companyId)
  params.append('voucherNo', voucherNo)
  if (excludeId) params.append('excludeId', excludeId)

  const res = await fetch(`${BASE_URL}/receipts/check-voucher?${params.toString()}`, {
    headers: getAuthHeaders()
  })
  handleUnauthorized(res)
  const data = await res.json()
  if (!res.ok || !data.success) {
    throw new Error(data.error || 'Something went wrong.')
  }
  return data.exists
}

// ── Get pending invoices for allocation ──────────────────────────────────────
export const getReceiptPendingInvoices = async (companyId, { partyLedgerId, invoiceType } = {}) => {
  const params = new URLSearchParams()
  params.append('companyId', companyId)
  if (partyLedgerId) params.append('partyLedgerId', partyLedgerId)
  if (invoiceType) params.append('invoiceType', invoiceType)

  const res = await fetch(`${BASE_URL}/receipts/pending-invoices?${params.toString()}`, {
    headers: getAuthHeaders()
  })
  return handleResponse(res)
}

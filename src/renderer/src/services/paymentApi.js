// import { getApiBaseUrl } from '../utils/apiBaseUrl'

// const BASE_URL = getApiBaseUrl()

// const handleResponse = async (res) => {
//   const data = await res.json()
//   if (!res.ok || !data.success) {
//     throw new Error(data.error || 'Something went wrong.')
//   }
//   return data.data
// }

// export const getPayments = async (
//   companyId,
//   { showDeleted = false, sortKey = null, sortDir = 'asc' } = {}
// ) => {
//   const params = new URLSearchParams()
//   params.append('companyId', companyId)
//   if (showDeleted) params.append('showDeleted', 'true')
//   if (sortKey) params.append('sortKey', sortKey)
//   if (sortDir) params.append('sortDir', sortDir)
//   const res = await fetch(`${BASE_URL}/payments?${params.toString()}`)
//   return handleResponse(res)
// }

// export const getPaymentById = async (id) => {
//   const res = await fetch(`${BASE_URL}/payments/${id}`)
//   return handleResponse(res)
// }

// export const createPayment = async (payload) => {
//   const res = await fetch(`${BASE_URL}/payments`, {
//     method: 'POST',
//     headers: { 'Content-Type': 'application/json' },
//     body: JSON.stringify(payload),
//   })
//   return handleResponse(res)
// }

// export const updatePayment = async (id, payload) => {
//   const res = await fetch(`${BASE_URL}/payments/${id}`, {
//     method: 'PUT',
//     headers: { 'Content-Type': 'application/json' },
//     body: JSON.stringify(payload),
//   })
//   return handleResponse(res)
// }

// export const softDeletePayment = async (id, deletedBy = 'Admin') => {
//   const res = await fetch(`${BASE_URL}/payments/${id}`, {
//     method: 'DELETE',
//     headers: { 'Content-Type': 'application/json' },
//     body: JSON.stringify({ deletedBy }),
//   })
//   return handleResponse(res)
// }

// export const permanentDeletePayment = async (id) => {
//   const res = await fetch(`${BASE_URL}/payments/${id}/permanent`, {
//     method: 'DELETE',
//   })
//   return handleResponse(res)
// }

// export const getNextVoucherNo = async (companyId, prefix = 'PMT-', startSeq = '26001') => {
//   const params = new URLSearchParams()
//   params.append('companyId', companyId)
//   params.append('prefix', prefix)
//   params.append('startSeq', startSeq)
//   const res = await fetch(`${BASE_URL}/payments/next-voucher?${params.toString()}`)
//   return handleResponse(res)
// }

// export const checkVoucherNoExists = async (companyId, voucherNo) => {
//   const params = new URLSearchParams()
//   params.append('companyId', companyId)
//   params.append('voucherNo', voucherNo)
//   const res = await fetch(`${BASE_URL}/payments/check-voucher?${params.toString()}`)
//   const data = await res.json()
//   return data.exists === true
// }




// src/renderer/src/services/paymentApi.js

import { getApiBaseUrl } from '../utils/apiBaseUrl'
import { getAuthHeaders, handleUnauthorized } from '../utils/authUtils'

const BASE_URL = getApiBaseUrl()

const handleResponse = async (res) => {
  handleUnauthorized(res)
  const data = await res.json()
  if (!res.ok || !data.success) {
    throw new Error(data.error || 'Something went wrong.')
  }
  return data.data !== undefined ? data.data : data
}

// ── Voucher Number Helpers ───────────────────────────────────────────────────

export const getNextVoucherNo = async (companyId, prefix = 'PMT-', startSeq = '26001', transType = 'Payment') => {
  const params = new URLSearchParams()
  params.append('companyId', companyId)
  params.append('prefix', prefix)
  params.append('startSeq', startSeq)
  params.append('transType', transType)
  const res = await fetch(`${BASE_URL}/payments/next-voucher?${params.toString()}`, {
    headers: getAuthHeaders()
  })
  return handleResponse(res)
}

export const checkVoucherNoExists = async (companyId, voucherNo, transType = 'Payment', excludeId = null) => {
  const params = new URLSearchParams()
  params.append('companyId', companyId)
  params.append('voucherNo', voucherNo)
  params.append('transType', transType)
  if (excludeId) params.append('excludeId', excludeId)
  const res = await fetch(`${BASE_URL}/payments/check-voucher?${params.toString()}`, {
    headers: getAuthHeaders()
  })
  handleUnauthorized(res)
  const data = await res.json()
  return data.exists === true
}

// ── Pending Invoices for Allocation ──────────────────────────────────────────

export const getPendingInvoices = async (companyId, { partyLedgerId, invoiceType } = {}) => {
  const params = new URLSearchParams()
  params.append('companyId', companyId)
  if (partyLedgerId) params.append('partyLedgerId', partyLedgerId)
  if (invoiceType) params.append('invoiceType', invoiceType)
  const res = await fetch(`${BASE_URL}/payments/pending-invoices?${params.toString()}`, {
    headers: getAuthHeaders()
  })
  return handleResponse(res)
}

// ── Summary ──────────────────────────────────────────────────────────────────

export const getPaymentSummary = async (companyId, transType = 'Payment') => {
  const params = new URLSearchParams()
  params.append('companyId', companyId)
  params.append('transType', transType)
  const res = await fetch(`${BASE_URL}/payments/summary?${params.toString()}`, {
    headers: getAuthHeaders()
  })
  return handleResponse(res)
}

// ── CRUD — Payment ──────────────────────────────────────────────────────────

export const getPayments = async (
  companyId,
  { showDeleted = false, sortKey = null, sortDir = 'asc', transType = 'Payment' } = {}
) => {
  const params = new URLSearchParams()
  params.append('companyId', companyId)
  params.append('transType', transType)
  if (showDeleted) params.append('showDeleted', 'true')
  if (sortKey) params.append('sortKey', sortKey)
  if (sortDir) params.append('sortDir', sortDir)
  const res = await fetch(`${BASE_URL}/payments?${params.toString()}`, {
    headers: getAuthHeaders()
  })
  return handleResponse(res)
}

export const getPaymentById = async (id) => {
  const res = await fetch(`${BASE_URL}/payments/${id}`, {
    headers: getAuthHeaders()
  })
  return handleResponse(res)
}

export const createPayment = async (payload) => {
  const res = await fetch(`${BASE_URL}/payments`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify(payload),
  })
  return handleResponse(res)
}

export const updatePayment = async (id, payload) => {
  const res = await fetch(`${BASE_URL}/payments/${id}`, {
    method: 'PUT',
    headers: getAuthHeaders(),
    body: JSON.stringify(payload),
  })
  return handleResponse(res)
}

export const softDeletePayment = async (id, deletedBy = 'Admin') => {
  const res = await fetch(`${BASE_URL}/payments/${id}`, {
    method: 'DELETE',
    headers: getAuthHeaders(),
    body: JSON.stringify({ deletedBy }),
  })
  return handleResponse(res)
}

export const permanentDeletePayment = async (id) => {
  const res = await fetch(`${BASE_URL}/payments/${id}/permanent`, {
    method: 'DELETE',
    headers: getAuthHeaders()
  })
  return handleResponse(res)
}

// ── CRUD — Receipt (mirrors Payment with different transType) ────────────────

export const getReceipts = async (companyId, opts = {}) =>
  getPayments(companyId, { ...opts, transType: 'Receipt' })

export const createReceipt = async (payload) =>
  createPayment({ ...payload, transType: 'Receipt' })

export const updateReceipt = async (id, payload) =>
  updatePayment(id, payload)

export const softDeleteReceipt = async (id, deletedBy = 'Admin') =>
  softDeletePayment(id, deletedBy)

export const permanentDeleteReceipt = async (id) =>
  permanentDeletePayment(id)

export const getNextReceiptVoucherNo = async (companyId, prefix = 'RCT-', startSeq = '26001') =>
  getNextVoucherNo(companyId, prefix, startSeq, 'Receipt')

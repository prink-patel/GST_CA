

// import { getApiBaseUrl } from '../utils/apiBaseUrl'
// import { getAuthHeaders, handleUnauthorized } from '../utils/authUtils'

// const BASE_URL = getApiBaseUrl()

// const handleResponse = async (res) => {
//   handleUnauthorized(res)
//   const data = await res.json()
//   if (!res.ok || !data.success) {
//     throw new Error(data.error || 'Something went wrong.')
//   }
//   return data.data
// }

// //  UPDATED: Added excludeReturned parameter
// export const getSales = async (
//   companyId,
//   { showDeleted = false, sortKey = null, sortDir = 'asc', excludeReturned = false } = {}
// ) => {
//   const params = new URLSearchParams()
//   params.append('companyId', companyId)
//   if (showDeleted) params.append('showDeleted', 'true')
//   if (sortKey)     params.append('sortKey', sortKey)
//   if (sortDir)     params.append('sortDir', sortDir)
//   if (excludeReturned) params.append('excludeReturned', 'true') //  NEW
//   const res = await fetch(`${BASE_URL}/sales?${params.toString()}`, {
//     headers: getAuthHeaders()
//   })
//   return handleResponse(res)
// }

// export const getSaleById = async (id) => {
//   const res = await fetch(`${BASE_URL}/sales/${id}`, {
//     headers: getAuthHeaders()
//   })
//   return handleResponse(res)
// }

// export const createSale = async (payload) => {
//   const res = await fetch(`${BASE_URL}/sales`, {
//     method:  'POST',
//     headers: getAuthHeaders(),
//     body:    JSON.stringify(payload),
//   })
//   return handleResponse(res)
// }

// export const updateSale = async (id, payload) => {
//   const res = await fetch(`${BASE_URL}/sales/${id}`, {
//     method:  'PUT',
//     headers: getAuthHeaders(),
//     body:    JSON.stringify(payload),
//   })
//   return handleResponse(res)
// }

// export const softDeleteSale = async (id, deletedBy = 'Admin') => {
//   const res = await fetch(`${BASE_URL}/sales/${id}`, {
//     method:  'DELETE',
//     headers: getAuthHeaders(),
//     body:    JSON.stringify({ deletedBy }),
//   })
//   return handleResponse(res)
// }

// export const permanentDeleteSale = async (id) => {
//   const res = await fetch(`${BASE_URL}/sales/${id}/permanent`, {
//     method: 'DELETE',
//     headers: getAuthHeaders()
//   })
//   return handleResponse(res)
// }

// export const getNextInvoiceNo = async (companyId, prefix = 'SAL-', startSeq = '10001') => {
//   const params = new URLSearchParams()
//   params.append('companyId', companyId)
//   params.append('prefix',    prefix)
//   params.append('startSeq',  startSeq)
//   const res = await fetch(`${BASE_URL}/sales/next-invoice?${params.toString()}`, {
//     headers: getAuthHeaders()
//   })
//   return handleResponse(res)
// }

// export const checkInvoiceNoExists = async (companyId, invoiceNo) => {
//   const params = new URLSearchParams()
//   params.append('companyId', companyId)
//   params.append('invoiceNo', invoiceNo)
//   const res  = await fetch(`${BASE_URL}/sales/check-invoice?${params.toString()}`, {
//     headers: getAuthHeaders()
//   })
//   handleUnauthorized(res)
//   const data = await res.json()
//   return data.exists === true
// }

// // ── Sales Return APIs ─────────────────────────────────────────────────────────

// export const getSalesReturns = async (
//   companyId,
//   { showDeleted = false, sortKey = null, sortDir = 'asc' } = {}
// ) => {
//   const params = new URLSearchParams()
//   params.append('companyId', companyId)
//   params.append('transType', 'SalesReturn')
//   if (showDeleted) params.append('showDeleted', 'true')
//   if (sortKey)     params.append('sortKey', sortKey)
//   if (sortDir)     params.append('sortDir', sortDir)
//   const res = await fetch(`${BASE_URL}/sales?${params.toString()}`, {
//     headers: getAuthHeaders()
//   })
//   return handleResponse(res)
// }

// //  UPDATED: createSalesReturn now accepts refTransId
// export const createSalesReturn = async (payload) => {
//   const res = await fetch(`${BASE_URL}/sales`, {
//     method:  'POST',
//     headers: getAuthHeaders(),
//     body:    JSON.stringify({ ...payload, transType: 'SalesReturn' }),
//   })
//   return handleResponse(res)
// }

// export const updateSalesReturn = async (id, payload) => {
//   const res = await fetch(`${BASE_URL}/sales/${id}`, {
//     method:  'PUT',
//     headers: getAuthHeaders(),
//     body:    JSON.stringify(payload),
//   })
//   return handleResponse(res)
// }

// export const softDeleteSalesReturn = async (id, deletedBy = 'Admin') =>
//   softDeleteSale(id, deletedBy)

// export const permanentDeleteSalesReturn = async (id) =>
//   permanentDeleteSale(id)

// export const getNextCreditNoteNo = async (companyId, prefix = 'CN-', startSeq = '1001') => {
//   const params = new URLSearchParams()
//   params.append('companyId', companyId)
//   params.append('prefix',    prefix)
//   params.append('startSeq',  startSeq)
//   params.append('transType', 'SalesReturn')
//   const res = await fetch(`${BASE_URL}/sales/next-credit-note?${params.toString()}`, {
//     headers: getAuthHeaders()
//   })
//   return handleResponse(res)
// }

// export const checkCreditNoteNoExists = async (companyId, cnNo) => {
//   const params = new URLSearchParams()
//   params.append('companyId', companyId)
//   params.append('cnNo',      cnNo)
//   const res  = await fetch(`${BASE_URL}/sales/check-credit-note?${params.toString()}`, {
//     headers: getAuthHeaders()
//   })
//   handleUnauthorized(res)
//   const data = await res.json()
//   return data.exists === true
// }

// //  NEW: Get sales available for return (exclude already returned)
// export const getAvailableSalesForReturn = async (companyId) => {
//   return getSales(companyId, { excludeReturned: true })
// }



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

export const getSales = async (
  companyId,
  { showDeleted = false, sortKey = null, sortDir = 'asc', excludeReturned = false } = {}
) => {
  const params = new URLSearchParams()
  params.append('companyId', companyId)
  if (showDeleted) params.append('showDeleted', 'true')
  if (sortKey)     params.append('sortKey', sortKey)
  if (sortDir)     params.append('sortDir', sortDir)
  if (excludeReturned) params.append('excludeReturned', 'true')
  const res = await fetch(`${BASE_URL}/sales?${params.toString()}`, {
    headers: getAuthHeaders()
  })
  return handleResponse(res)
}

export const getSaleById = async (id) => {
  const res = await fetch(`${BASE_URL}/sales/${id}`, {
    headers: getAuthHeaders()
  })
  return handleResponse(res)
}

export const createSale = async (payload) => {
  const res = await fetch(`${BASE_URL}/sales`, {
    method:  'POST',
    headers: getAuthHeaders(),
    body:    JSON.stringify(payload),
  })
  return handleResponse(res)
}

export const updateSale = async (id, payload) => {
  const res = await fetch(`${BASE_URL}/sales/${id}`, {
    method:  'PUT',
    headers: getAuthHeaders(),
    body:    JSON.stringify(payload),
  })
  return handleResponse(res)
}

export const softDeleteSale = async (id, deletedBy = 'Admin') => {
  const res = await fetch(`${BASE_URL}/sales/${id}`, {
    method:  'DELETE',
    headers: getAuthHeaders(),
    body:    JSON.stringify({ deletedBy }),
  })
  return handleResponse(res)
}

export const permanentDeleteSale = async (id) => {
  const res = await fetch(`${BASE_URL}/sales/${id}/permanent`, {
    method: 'DELETE',
    headers: getAuthHeaders()
  })
  return handleResponse(res)
}

export const getNextInvoiceNo = async (companyId, prefix = 'SAL-', startSeq = '10001') => {
  const params = new URLSearchParams()
  params.append('companyId', companyId)
  params.append('prefix',    prefix)
  params.append('startSeq',  startSeq)
  const res = await fetch(`${BASE_URL}/sales/next-invoice?${params.toString()}`, {
    headers: getAuthHeaders()
  })
  return handleResponse(res)
}

export const checkInvoiceNoExists = async (companyId, invoiceNo) => {
  const params = new URLSearchParams()
  params.append('companyId', companyId)
  params.append('invoiceNo', invoiceNo)
  const res  = await fetch(`${BASE_URL}/sales/check-invoice?${params.toString()}`, {
    headers: getAuthHeaders()
  })
  handleUnauthorized(res)
  const data = await res.json()
  return data.exists === true
}

// ── Sales Return APIs ─────────────────────────────────────────────────────────

export const getSalesReturns = async (
  companyId,
  { showDeleted = false, sortKey = null, sortDir = 'asc' } = {}
) => {
  const params = new URLSearchParams()
  params.append('companyId', companyId)
  params.append('transType', 'SalesReturn')
  if (showDeleted) params.append('showDeleted', 'true')
  if (sortKey)     params.append('sortKey', sortKey)
  if (sortDir)     params.append('sortDir', sortDir)
  const res = await fetch(`${BASE_URL}/sales?${params.toString()}`, {
    headers: getAuthHeaders()
  })
  return handleResponse(res)
}

// ── NEW: Get sales available for return (excludes already returned) ────────────
export const getAvailableSalesForReturn = async (companyId) => {
  const params = new URLSearchParams()
  params.append('companyId', companyId)
  params.append('excludeReturned', 'true')
  const res = await fetch(`${BASE_URL}/sales?${params.toString()}`, {
    headers: getAuthHeaders()
  })
  return handleResponse(res)
}

export const createSalesReturn = async (payload) => {
  const res = await fetch(`${BASE_URL}/sales`, {
    method:  'POST',
    headers: getAuthHeaders(),
    body:    JSON.stringify({ ...payload, transType: 'SalesReturn' }),
  })
  return handleResponse(res)
}

export const updateSalesReturn = async (id, payload) => {
  const res = await fetch(`${BASE_URL}/sales/${id}`, {
    method:  'PUT',
    headers: getAuthHeaders(),
    body:    JSON.stringify(payload),
  })
  return handleResponse(res)
}

export const softDeleteSalesReturn = async (id, deletedBy = 'Admin') =>
  softDeleteSale(id, deletedBy)

export const permanentDeleteSalesReturn = async (id) =>
  permanentDeleteSale(id)

export const getNextCreditNoteNo = async (companyId, prefix = 'CN-', startSeq = '1001') => {
  const params = new URLSearchParams()
  params.append('companyId', companyId)
  params.append('prefix',    prefix)
  params.append('startSeq',  startSeq)
  params.append('transType', 'SalesReturn')
  const res = await fetch(`${BASE_URL}/sales/next-credit-note?${params.toString()}`, {
    headers: getAuthHeaders()
  })
  return handleResponse(res)
}

export const checkCreditNoteNoExists = async (companyId, cnNo) => {
  const params = new URLSearchParams()
  params.append('companyId', companyId)
  params.append('cnNo',      cnNo)
  const res = await fetch(`${BASE_URL}/sales/check-credit-note?${params.toString()}`, {
    headers: getAuthHeaders()
  })
  handleUnauthorized(res)
  const data = await res.json()
  return data.exists === true
}
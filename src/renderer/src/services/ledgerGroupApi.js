// import { getApiBaseUrl } from '../utils/apiBaseUrl'

// const BASE_URL = getApiBaseUrl()

// const handleResponse = async (res) => {
//   const data = await res.json()
//   if (!res.ok || !data.success) {
//     throw new Error(data.error || 'Something went wrong.')
//   }
//   return data.data
// }

// export const getLedgerGroups = async (
//   companyId,
//   { showDeleted = false, sortKey = null, sortDir = 'asc' } = {}
// ) => {
//   const params = new URLSearchParams()
//   params.append('companyId', companyId)
//   if (showDeleted) params.append('showDeleted', 'true')
//   if (sortKey) params.append('sortKey', sortKey)
//   if (sortDir) params.append('sortDir', sortDir)

//   const res = await fetch(`${BASE_URL}/ledger-groups?${params.toString()}`)
//   return handleResponse(res)
// }

// export const getLedgerGroup = async (id) => {
//   const res = await fetch(`${BASE_URL}/ledger-groups/${id}`)
//   return handleResponse(res)
// }

// export const createLedgerGroup = async (data) => {
//   const res = await fetch(`${BASE_URL}/ledger-groups`, {
//     method: 'POST',
//     headers: { 'Content-Type': 'application/json' },
//     body: JSON.stringify(data)
//   })
//   return handleResponse(res)
// }

// export const updateLedgerGroup = async (id, data) => {
//   const res = await fetch(`${BASE_URL}/ledger-groups/${id}`, {
//     method: 'PUT',
//     headers: { 'Content-Type': 'application/json' },
//     body: JSON.stringify(data)
//   })
//   return handleResponse(res)
// }

// // ── cascade param added ──────────────────────────────────────────────
// export const deleteLedgerGroup = async (id, deletedBy = 'Admin', cascade = false) => {
//   const res = await fetch(`${BASE_URL}/ledger-groups/${id}`, {
//     method: 'DELETE',
//     headers: { 'Content-Type': 'application/json' },
//     body: JSON.stringify({ deletedBy, cascade })
//   })
//   return handleResponse(res)
// }

// export const permanentDeleteLedgerGroup = async (id) => {
//   const res = await fetch(`${BASE_URL}/ledger-groups/${id}/permanent`, {
//     method: 'DELETE'
//   })
//   return handleResponse(res)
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

export const getLedgerGroups = async (
  companyId,
  { showDeleted = false, sortKey = null, sortDir = 'asc' } = {}
) => {
  const params = new URLSearchParams()
  params.append('companyId', companyId)
  params.append('showDeleted', showDeleted === true ? 'true' : 'false')
  if (sortKey && sortKey !== 'null') params.append('sortKey', sortKey)
  if (sortDir) params.append('sortDir', sortDir)

  const res = await fetch(`${BASE_URL}/ledger-groups?${params.toString()}`, {
    headers: getAuthHeaders()
  })
  return handleResponse(res)
}

export const getLedgerGroup = async (id) => {
  const res = await fetch(`${BASE_URL}/ledger-groups/${id}`, {
    headers: getAuthHeaders()
  })
  return handleResponse(res)
}

export const createLedgerGroup = async (data) => {
  const res = await fetch(`${BASE_URL}/ledger-groups`, {
    method:  'POST',
    headers: getAuthHeaders(),
    body:    JSON.stringify(data)
  })
  return handleResponse(res)
}

export const updateLedgerGroup = async (id, data) => {
  const res = await fetch(`${BASE_URL}/ledger-groups/${id}`, {
    method:  'PUT',
    headers: getAuthHeaders(),
    body:    JSON.stringify(data)
  })
  return handleResponse(res)
}

export const deleteLedgerGroup = async (id, deletedBy = 'Admin', cascade = false) => {
  const res = await fetch(`${BASE_URL}/ledger-groups/${id}`, {
    method:  'DELETE',
    headers: getAuthHeaders(),
    body:    JSON.stringify({ deletedBy, cascade })
  })
  return handleResponse(res)
}

export const permanentDeleteLedgerGroup = async (id) => {
  const res = await fetch(`${BASE_URL}/ledger-groups/${id}/permanent`, {
    method: 'DELETE',
    headers: getAuthHeaders()
  })
  return handleResponse(res)
}

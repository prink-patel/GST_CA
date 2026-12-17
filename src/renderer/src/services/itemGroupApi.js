// import { getApiBaseUrl } from '../utils/apiBaseUrl'

// const BASE_URL = getApiBaseUrl()

// const handleResponse = async (res) => {
//   const data = await res.json()
//   if (!res.ok || !data.success) {
//     throw new Error(data.error || 'Something went wrong.')
//   }
//   return data.data
// }

// export const getItemGroups = async (
//   companyId,
//   { showDeleted = false, sortKey = null, sortDir = 'asc' } = {}
// ) => {
//   const params = new URLSearchParams()
//   params.append('companyId', companyId)

//   // ✅ Always send explicit true/false string — never omit this param
//   params.append('showDeleted', showDeleted === true ? 'true' : 'false')

//   if (sortKey && sortKey !== 'null') params.append('sortKey', sortKey)
//   if (sortDir) params.append('sortDir', sortDir)

//   const res = await fetch(`${BASE_URL}/item-groups?${params.toString()}`)
//   return handleResponse(res)
// }

// export const getItemGroup = async (id) => {
//   const res = await fetch(`${BASE_URL}/item-groups/${id}`)
//   return handleResponse(res)
// }

// export const createItemGroup = async (data) => {
//   const res = await fetch(`${BASE_URL}/item-groups`, {
//     method: 'POST',
//     headers: { 'Content-Type': 'application/json' },
//     body: JSON.stringify(data)
//   })
//   return handleResponse(res)
// }

// export const updateItemGroup = async (id, data) => {
//   const res = await fetch(`${BASE_URL}/item-groups/${id}`, {
//     method: 'PUT',
//     headers: { 'Content-Type': 'application/json' },
//     body: JSON.stringify(data)
//   })
//   return handleResponse(res)
// }

// export const deleteItemGroup = async (id, deletedBy = 'Admin') => {
//   const res = await fetch(`${BASE_URL}/item-groups/${id}`, {
//     method: 'DELETE',
//     headers: { 'Content-Type': 'application/json' },
//     body: JSON.stringify({ deletedBy })
//   })
//   return handleResponse(res)
// }

// export const permanentDeleteItemGroup = async (id) => {
//   const res = await fetch(`${BASE_URL}/item-groups/${id}/permanent`, {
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

export const getItemGroups = async (
  companyId,
  { showDeleted = false, sortKey = null, sortDir = 'asc' } = {}
) => {
  const params = new URLSearchParams()
  params.append('companyId', companyId)
  params.append('showDeleted', showDeleted === true ? 'true' : 'false')
  if (sortKey && sortKey !== 'null') params.append('sortKey', sortKey)
  if (sortDir) params.append('sortDir', sortDir)

  const res = await fetch(`${BASE_URL}/item-groups?${params.toString()}`, {
    headers: getAuthHeaders()
  })
  return handleResponse(res)
}

export const getItemGroup = async (id) => {
  const res = await fetch(`${BASE_URL}/item-groups/${id}`, {
    headers: getAuthHeaders()
  })
  return handleResponse(res)
}

export const createItemGroup = async (data) => {
  const res = await fetch(`${BASE_URL}/item-groups`, {
    method:  'POST',
    headers: getAuthHeaders(),
    body:    JSON.stringify(data)
  })
  return handleResponse(res)
}

export const updateItemGroup = async (id, data) => {
  const res = await fetch(`${BASE_URL}/item-groups/${id}`, {
    method:  'PUT',
    headers: getAuthHeaders(),
    body:    JSON.stringify(data)
  })
  return handleResponse(res)
}

export const deleteItemGroup = async (id, deletedBy = 'Admin') => {
  const res = await fetch(`${BASE_URL}/item-groups/${id}`, {
    method:  'DELETE',
    headers: getAuthHeaders(),
    body:    JSON.stringify({ deletedBy })
  })
  return handleResponse(res)
}

export const permanentDeleteItemGroup = async (id) => {
  const res = await fetch(`${BASE_URL}/item-groups/${id}/permanent`, {
    method: 'DELETE',
    headers: getAuthHeaders()
  })
  return handleResponse(res)
}

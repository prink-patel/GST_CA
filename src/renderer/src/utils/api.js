const API_BASE_URL = '/api'

const isElectron = () => {
  try {
    return typeof window !== 'undefined' && window.api !== undefined
  } catch (e) {
    return false
  }
}

// REST API client
const restApi = {
  auth: {
    login: async (email, password) => {
      const res = await fetch(`${API_BASE_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      })
      if (!res.ok) {
        const data = await res.json()
        return data
      }
      return await res.json()
    },
    signup: async ({ username, email, mobile, password }) => {
      const res = await fetch(`${API_BASE_URL}/auth/signup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, email, mobile, password })
      })
      if (!res.ok) {
        const data = await res.json()
        return data
      }
      return await res.json()
    },
    logout: async () => {
      const res = await fetch(`${API_BASE_URL}/auth/logout`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      })
      return await res.json()
    }
  },
  company: {
    list: async (userId) => {
      const res = await fetch(`${API_BASE_URL}/company/list/${userId}`)
      return await res.json()
    },
    create: async (userId, data) => {
      const res = await fetch(`${API_BASE_URL}/company/create/${userId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      })
      return await res.json()
    },
    update: async (userId, id, data) => {
      const res = await fetch(`${API_BASE_URL}/company/update/${userId}/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      })
      return await res.json()
    },
    delete: async (userId, id) => {
      const res = await fetch(`${API_BASE_URL}/company/delete/${userId}/${id}`, {
        method: 'DELETE'
      })
      return await res.json()
    }
  },
  item: {
    list: async (companyId) => {
      const res = await fetch(`${API_BASE_URL}/item/list/${companyId}`)
      return await res.json()
    },
    create: async (companyId, data) => {
      const res = await fetch(`${API_BASE_URL}/item/create/${companyId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      })
      return await res.json()
    },
    update: async (companyId, id, data) => {
      const res = await fetch(`${API_BASE_URL}/item/update/${companyId}/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      })
      return await res.json()
    },
    delete: async (companyId, id) => {
      const res = await fetch(`${API_BASE_URL}/item/delete/${companyId}/${id}`, {
        method: 'DELETE'
      })
      return await res.json()
    }
  }
}

export const api = isElectron() ? window.api : restApi

export default api

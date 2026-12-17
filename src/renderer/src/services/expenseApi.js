import { authGet, authPost, authPut, authDelete } from './apiHelper'

export const getExpenses = async (companyId, { showDeleted = false, search = '', page = 1, limit = 50 } = {}) => {
  const params = new URLSearchParams()
  params.append('companyId', companyId)
  if (showDeleted) params.append('showDeleted', 'true')
  if (search) params.append('search', search)
  if (page) params.append('page', page)
  if (limit) params.append('limit', limit)

  return authGet(`/expenses?${params.toString()}`)
}

export const getExpense = async (id) => {
  return authGet(`/expenses/${id}`)
}

export const getNextExpenseVoucherNo = async (companyId) => {
  return authGet(`/expenses/next-voucher?companyId=${companyId}`)
}

export const createExpense = async (data) => {
  return authPost('/expenses', data)
}

export const updateExpense = async (id, data) => {
  return authPut(`/expenses/${id}`, data)
}

export const deleteExpense = async (id, deletedBy = 'Admin') => {
  return authDelete(`/expenses/${id}`, { deletedBy })
}

export const permanentDeleteExpense = async (id) => {
  return authDelete(`/expenses/${id}/permanent`)
}

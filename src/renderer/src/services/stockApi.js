import { authGet } from './apiHelper'

export const getStockSummary = async (companyId, { search = '', groupId = '', status = '' } = {}) => {
  const params = new URLSearchParams()
  params.append('companyId', companyId)
  if (search) params.append('search', search)
  if (groupId) params.append('groupId', groupId)
  if (status) params.append('status', status)

  return authGet(`/stock?${params.toString()}`)
}

export const getItemStockLedger = async (itemId, { fromDate = '', toDate = '' } = {}) => {
  const params = new URLSearchParams()
  if (fromDate) params.append('fromDate', fromDate)
  if (toDate) params.append('toDate', toDate)

  return authGet(`/stock/${itemId}/ledger?${params.toString()}`)
}

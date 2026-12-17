import { getApiBaseUrl } from '../utils/apiBaseUrl'
import { getAuthHeaders, handleUnauthorized } from '../utils/authUtils'

const BASE_URL = getApiBaseUrl()

export const getBusinessAnalytics = async (companyId, { from = '', to = '' } = {}) => {
  const params = new URLSearchParams()
  params.append('companyId', companyId)
  if (from) params.append('from', from)
  if (to) params.append('to', to)

  const res = await fetch(`${BASE_URL}/analytics/summary?${params.toString()}`, {
    headers: getAuthHeaders()
  })
  handleUnauthorized(res)
  const data = await res.json()
  if (!res.ok || !data.success) {
    throw new Error(data.error || 'Failed to load analytics.')
  }
  return data.data
}

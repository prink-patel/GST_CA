import { authGet, authPost, authPut, authDelete } from './apiHelper'

export const getUnits = async (companyId) => {
  return authGet(`/units?companyId=${companyId}`)
}

export const createUnit = async (data) => {
  return authPost('/units', data)
}

export const updateUnit = async (id, data) => {
  return authPut(`/units/${id}`, data)
}

export const deleteUnit = async (id) => {
  return authDelete(`/units/${id}`)
}

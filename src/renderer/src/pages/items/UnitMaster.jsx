import React, { useState, useEffect, useMemo, useCallback } from 'react'
import { useCompanyStore } from '../../store/companyStore'
import { getUnits, createUnit, updateUnit, deleteUnit } from '../../services/unitApi'
import { toast, ToastContainer } from 'react-toastify'
import 'react-toastify/dist/ReactToastify.css'
import PageHeader from '../../components/common/PageHeader'
import SideDrawer from '../../components/common/SideDrawer'
import ConfirmModal from '../../components/common/ConfirmModal'

const COMMON_GST_UQCS = [
  { code: 'NOS', name: 'Numbers', decimalPlaces: 0 },
  { code: 'PCS', name: 'Pieces', decimalPlaces: 0 },
  { code: 'BOX', name: 'Boxes', decimalPlaces: 0 },
  { code: 'KGS', name: 'Kilograms', decimalPlaces: 3 },
  { code: 'GMS', name: 'Grams', decimalPlaces: 2 },
  { code: 'LTR', name: 'Litres', decimalPlaces: 2 },
  { code: 'MTR', name: 'Meters', decimalPlaces: 2 },
  { code: 'PAC', name: 'Packets', decimalPlaces: 0 },
  { code: 'BAG', name: 'Bags', decimalPlaces: 0 },
  { code: 'TON', name: 'Tons', decimalPlaces: 3 },
  { code: 'QTL', name: 'Quintals', decimalPlaces: 2 },
  { code: 'DOZ', name: 'Dozens', decimalPlaces: 0 },
  { code: 'SET', name: 'Sets', decimalPlaces: 0 },
  { code: 'BDL', name: 'Bundles', decimalPlaces: 0 },
  { code: 'ROL', name: 'Rolls', decimalPlaces: 0 },
  { code: 'CAN', name: 'Cans', decimalPlaces: 0 },
  { code: 'BTL', name: 'Bottles', decimalPlaces: 0 },
  { code: 'PRS', name: 'Pairs', decimalPlaces: 0 },
  { code: 'SQM', name: 'Square Meters', decimalPlaces: 2 },
  { code: 'SQF', name: 'Square Feet', decimalPlaces: 2 }
]

const UnitMaster = () => {
  const { currentCompany } = useCompanyStore()

  const [units, setUnits] = useState([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState(null)
  const [globalSearch, setGlobalSearch] = useState('')
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [drawerMode, setDrawerMode] = useState('add') // 'add' | 'edit'
  const [formData, setFormData] = useState({ id: 0, code: '', name: '', decimalPlaces: 0, status: 'active' })
  const [isSaving, setIsSaving] = useState(false)
  const [confirmModal, setConfirmModal] = useState({ isOpen: false, id: null, name: '' })

  const fetchUnitsList = useCallback(async () => {
    if (!currentCompany?.id) return
    setIsLoading(true)
    setError(null)
    try {
      const data = await getUnits(currentCompany.id)
      setUnits(data || [])
    } catch (err) {
      setError(err.message || 'Failed to load units.')
      toast.error(err.message || 'Failed to load units.')
    } finally {
      setIsLoading(false)
    }
  }, [currentCompany?.id])

  useEffect(() => {
    fetchUnitsList()
  }, [fetchUnitsList])

  const filteredUnits = useMemo(() => {
    if (!globalSearch) return units
    const s = globalSearch.toLowerCase()
    return units.filter(
      (u) =>
        u.code.toLowerCase().includes(s) ||
        u.name.toLowerCase().includes(s) ||
        String(u.decimalPlaces).includes(s)
    )
  }, [units, globalSearch])

  const handleOpenAdd = () => {
    setFormData({ id: 0, code: '', name: '', decimalPlaces: 0, status: 'active' })
    setDrawerMode('add')
    setDrawerOpen(true)
  }

  const handleOpenEdit = (unit) => {
    setFormData({
      id: unit.id,
      code: unit.code,
      name: unit.name,
      decimalPlaces: unit.decimalPlaces ?? 0,
      status: unit.status || 'active'
    })
    setDrawerMode('edit')
    setDrawerOpen(true)
  }

  const handleSelectPreset = (preset) => {
    setFormData((prev) => ({
      ...prev,
      code: preset.code,
      name: preset.name,
      decimalPlaces: preset.decimalPlaces
    }))
  }

  const handleSave = async (e) => {
    if (e) e.preventDefault()
    if (!formData.code.trim()) {
      toast.warn('Unit code (UQC) is required.')
      return
    }
    if (!formData.name.trim()) {
      toast.warn('Unit description/name is required.')
      return
    }

    setIsSaving(true)
    try {
      if (drawerMode === 'add') {
        await createUnit({
          companyId: currentCompany.id,
          code: formData.code.trim().toUpperCase(),
          name: formData.name.trim(),
          decimalPlaces: parseInt(formData.decimalPlaces) || 0,
          status: formData.status
        })
        toast.success(`Unit ${formData.code.toUpperCase()} created successfully!`)
      } else {
        await updateUnit(formData.id, {
          name: formData.name.trim(),
          decimalPlaces: parseInt(formData.decimalPlaces) || 0,
          status: formData.status
        })
        toast.success(`Unit ${formData.code} updated successfully!`)
      }
      setDrawerOpen(false)
      fetchUnitsList()
    } catch (err) {
      toast.error(err.message || 'Failed to save unit.')
    } finally {
      setIsSaving(false)
    }
  }

  const handleDeleteClick = (unit) => {
    setConfirmModal({ isOpen: true, id: unit.id, name: `${unit.code} - ${unit.name}` })
  }

  const handleConfirmDelete = async () => {
    try {
      await deleteUnit(confirmModal.id)
      toast.success('Unit deleted successfully!')
      setConfirmModal({ isOpen: false, id: null, name: '' })
      fetchUnitsList()
    } catch (err) {
      toast.error(err.message || 'Failed to delete unit.')
    }
  }

  return (
    <div className="h-full flex flex-col bg-[#f0f2f5] overflow-hidden text-[13px]">
      <ToastContainer position="top-right" autoClose={3000} hideProgressBar theme="colored" />

      {/* HEADER */}
      <PageHeader
        title="Unit Master (UQC)"
        subtitle="Manage business measurement units for items compliant with GST UQC standard"
        actions={[
          {
            label: 'Add Unit (F2)',
            icon: 'plus',
            onClick: handleOpenAdd,
            primary: true
          },
          {
            label: 'Refresh',
            icon: 'refresh',
            onClick: fetchUnitsList
          }
        ]}
      />

      {/* SEARCH BAR & PRESETS BAR */}
      <div className="px-4 py-2 bg-white border-b border-gray-200 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2 max-w-sm flex-1">
          <input
            type="text"
            className="w-full border border-gray-300 rounded-[3px] px-2.5 py-1 text-[13px] outline-none focus:border-[#005fb8]"
            placeholder="Search by Code (e.g. NOS, KGS) or Name..."
            value={globalSearch}
            onChange={(e) => setGlobalSearch(e.target.value)}
          />
          {globalSearch && (
            <button
              onClick={() => setGlobalSearch('')}
              className="text-gray-400 hover:text-gray-600 text-xs px-1"
            >
              ✕
            </button>
          )}
        </div>
        <div className="text-xs text-gray-500 font-medium">
          Total Units: <span className="text-[#005fb8] font-bold">{filteredUnits.length}</span>
        </div>
      </div>

      {/* TABLE DATA */}
      <div className="flex-1 p-4 overflow-auto">
        <div className="bg-white rounded border border-gray-200 shadow-sm overflow-hidden">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200 text-gray-600 font-semibold text-[12px]">
                <th className="py-2.5 px-4 w-12 text-center">#</th>
                <th className="py-2.5 px-4 w-32">UQC Code</th>
                <th className="py-2.5 px-4">Description / Name</th>
                <th className="py-2.5 px-4 w-32 text-center">Decimal Places</th>
                <th className="py-2.5 px-4 w-28 text-center">Status</th>
                <th className="py-2.5 px-4 w-28 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {isLoading ? (
                <tr>
                  <td colSpan="6" className="py-8 text-center text-gray-500">
                    Loading measurement units...
                  </td>
                </tr>
              ) : filteredUnits.length === 0 ? (
                <tr>
                  <td colSpan="6" className="py-8 text-center text-gray-400">
                    {globalSearch ? 'No units match your search.' : 'No units configured. Click "Add Unit" to create one.'}
                  </td>
                </tr>
              ) : (
                filteredUnits.map((u, index) => (
                  <tr key={u.id} className="hover:bg-blue-50/50 transition-colors">
                    <td className="py-2 px-4 text-center text-gray-400 text-xs">{index + 1}</td>
                    <td className="py-2 px-4 font-bold text-[#005fb8] tracking-wide">{u.code}</td>
                    <td className="py-2 px-4 text-gray-800 font-medium">{u.name}</td>
                    <td className="py-2 px-4 text-center font-mono text-gray-600">{u.decimalPlaces}</td>
                    <td className="py-2 px-4 text-center">
                      <span
                        className={`inline-block px-2 py-0.5 text-[11px] font-semibold rounded-full border ${
                          u.status === 'active'
                            ? 'bg-green-50 text-green-700 border-green-200'
                            : 'bg-gray-100 text-gray-600 border-gray-300'
                        }`}
                      >
                        {u.status === 'active' ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="py-2 px-4 text-center">
                      <div className="flex items-center justify-center gap-2">
                        <button
                          onClick={() => handleOpenEdit(u)}
                          className="px-2 py-0.5 bg-blue-50 text-[#005fb8] hover:bg-[#005fb8] hover:text-white rounded border border-blue-200 text-xs transition-colors"
                          title="Edit Unit"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => handleDeleteClick(u)}
                          className="px-2 py-0.5 bg-red-50 text-red-600 hover:bg-red-600 hover:text-white rounded border border-red-200 text-xs transition-colors"
                          title="Delete Unit"
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ADD / EDIT DRAWER */}
      <SideDrawer
        isOpen={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title={drawerMode === 'add' ? 'Add New Measurement Unit' : `Edit Unit: ${formData.code}`}
        width="450px"
      >
        <form onSubmit={handleSave} className="p-4 flex flex-col gap-4 h-full">
          {/* Quick GST Presets when Adding */}
          {drawerMode === 'add' && (
            <div className="bg-blue-50/60 border border-blue-200 rounded p-3">
              <div className="text-[11px] font-bold text-[#005fb8] mb-1.5 uppercase">
                Quick GST Standard Presets
              </div>
              <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto pr-1">
                {COMMON_GST_UQCS.map((p) => (
                  <button
                    key={p.code}
                    type="button"
                    onClick={() => handleSelectPreset(p)}
                    className="px-2 py-0.5 bg-white border border-gray-300 hover:border-[#005fb8] hover:text-[#005fb8] rounded text-[11px] font-medium transition-colors"
                  >
                    {p.code} ({p.name})
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Unit Code */}
          <div>
            <label className="block text-[11px] font-bold text-gray-700 mb-1">
              Unit Code (UQC) <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              className="w-full border border-gray-300 rounded-[3px] px-2.5 py-1.5 text-[13px] uppercase font-bold text-[#005fb8] outline-none focus:border-[#005fb8]"
              placeholder="e.g. NOS, KGS, PCS, BOX"
              maxLength={10}
              value={formData.code}
              disabled={drawerMode === 'edit'}
              onChange={(e) => setFormData((prev) => ({ ...prev, code: e.target.value.toUpperCase() }))}
              autoFocus={drawerMode === 'add'}
            />
            <p className="text-[10px] text-gray-400 mt-0.5">
              Official GST Unique Quantity Code (standard abbreviations like NOS, KGS, MTR, etc.)
            </p>
          </div>

          {/* Unit Name */}
          <div>
            <label className="block text-[11px] font-bold text-gray-700 mb-1">
              Unit Description / Name <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              className="w-full border border-gray-300 rounded-[3px] px-2.5 py-1.5 text-[13px] outline-none focus:border-[#005fb8]"
              placeholder="e.g. Numbers, Kilograms, Pieces"
              maxLength={50}
              value={formData.name}
              onChange={(e) => setFormData((prev) => ({ ...prev, name: e.target.value }))}
            />
          </div>

          {/* Decimal Places */}
          <div>
            <label className="block text-[11px] font-bold text-gray-700 mb-1">
              Decimal Places
            </label>
            <select
              className="w-full border border-gray-300 rounded-[3px] px-2.5 py-1.5 text-[13px] outline-none focus:border-[#005fb8]"
              value={formData.decimalPlaces}
              onChange={(e) => setFormData((prev) => ({ ...prev, decimalPlaces: parseInt(e.target.value) || 0 }))}
            >
              <option value={0}>0 (Whole numbers only, e.g., PCS, NOS, BOX)</option>
              <option value={1}>1 decimal place (0.0)</option>
              <option value={2}>2 decimal places (0.00, e.g., MTR, LTR)</option>
              <option value={3}>3 decimal places (0.000, e.g., KGS, TON)</option>
            </select>
          </div>

          {/* Status */}
          <div>
            <label className="block text-[11px] font-bold text-gray-700 mb-1">
              Status
            </label>
            <select
              className="w-full border border-gray-300 rounded-[3px] px-2.5 py-1.5 text-[13px] outline-none focus:border-[#005fb8]"
              value={formData.status}
              onChange={(e) => setFormData((prev) => ({ ...prev, status: e.target.value }))}
            >
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>

          {/* Buttons */}
          <div className="mt-auto pt-4 border-t border-gray-200 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              className="px-4 py-1.5 border border-gray-300 text-gray-700 rounded text-xs hover:bg-gray-100"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="px-5 py-1.5 bg-[#005fb8] text-white rounded text-xs font-semibold hover:bg-[#004a91] disabled:opacity-50"
            >
              {isSaving ? 'Saving...' : drawerMode === 'add' ? 'Save Unit' : 'Update Unit'}
            </button>
          </div>
        </form>
      </SideDrawer>

      {/* CONFIRM DELETE MODAL */}
      <ConfirmModal
        isOpen={confirmModal.isOpen}
        title="Delete Unit"
        message={`Are you sure you want to delete unit "${confirmModal.name}"? Items using this unit should be re-assigned.`}
        onConfirm={handleConfirmDelete}
        onCancel={() => setConfirmModal({ isOpen: false, id: null, name: '' })}
      />
    </div>
  )
}

export default UnitMaster

import React, { useState, useEffect, useMemo, useRef, forwardRef, useCallback } from 'react'
import { useCompanyStore } from '../../store/companyStore'
import { getItems, createItem, updateItem, deleteItem, permanentDeleteItem } from '../../services/itemApi'
import { getItemGroups } from '../../services/itemGroupApi'
import { getUnits } from '../../services/unitApi'
import { toast, ToastContainer } from 'react-toastify'
import 'react-toastify/dist/ReactToastify.css'
import ItemsMasterAdd from './ItemsMasterAdd'
import ItemsMasterUpdate from './ItemsMasterUpdate'
import ItemsMasterView from './ItemsMasterView'
import ItemsMasterDelete from './ItemsMasterDelete'
import ConfirmModal from '../../components/common/ConfirmModal'
import StockJsonUploadModal from '../../components/common/StockJsonUploadModal'

// ─── Searchable Select ────────────────────────────────────────────────────────
const SearchableSelect = forwardRef(({ options, value, onChange, placeholder, disabled, className, onSelect }, ref) => {
  const [isOpen, setIsOpen] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')
  const wrapperRef = useRef(null)

  const filteredOptions = useMemo(() => {
    if (!searchTerm) return options
    return options.filter((opt) =>
      opt.label.toLowerCase().includes(searchTerm.toLowerCase()) ||
      opt.value.toString().toLowerCase().includes(searchTerm.toLowerCase())
    )
  }, [options, searchTerm])

  const selectedLabel = useMemo(() => {
    const found = options.find((opt) => opt.value === value)
    return found ? found.label : ''
  }, [options, value])

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target)) {
        setIsOpen(false)
        setSearchTerm('')
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const handleSelect = (option) => {
    onChange(option.value)
    if (onSelect) onSelect(option)
    setIsOpen(false)
    setSearchTerm('')
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Escape') { setIsOpen(false); setSearchTerm('') }
    if ((e.key === 'Enter' || e.key === ' ') && !isOpen) { e.preventDefault(); setIsOpen(true) }
  }

  const handleInputKeyDown = (e) => {
    if (e.key === 'Escape') { setIsOpen(false); setSearchTerm('') }
  }

  return (
    <div ref={wrapperRef} className="relative">
      <div
        ref={ref}
        tabIndex={disabled ? -1 : 0}
        className={`${className} cursor-pointer flex items-center justify-between ${disabled ? 'pointer-events-none' : ''}`}
        onClick={() => !disabled && setIsOpen(!isOpen)}
        onKeyDown={handleKeyDown}
      >
        <span className={selectedLabel ? 'text-gray-900' : 'text-gray-400'}>
          {selectedLabel || placeholder}
        </span>
        <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
        </svg>
      </div>

      {isOpen && (
        <div className="absolute z-50 w-full mt-1 bg-white border border-gray-300 rounded-[3px] shadow-lg max-h-[250px] overflow-hidden flex flex-col">
          <div className="p-2 border-b border-gray-200">
            <input
              type="text"
              className="w-full border border-gray-300 rounded-[3px] px-2 py-1 text-[13px] outline-none focus:border-[#005fb8] focus:ring-1 focus:ring-[#005fb8]/20"
              placeholder="Search..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              onKeyDown={handleInputKeyDown}
              autoFocus
            />
          </div>
          <div className="overflow-y-auto">
            {filteredOptions.length > 0 ? (
              filteredOptions.map((option) => (
                <div
                  key={option.value}
                  className={`px-3 py-2 text-[13px] cursor-pointer hover:bg-blue-50 ${
                    option.value === value ? 'bg-blue-100 text-[#005fb8] font-medium' : 'text-gray-700'
                  }`}
                  onClick={() => handleSelect(option)}
                >
                  {option.label}
                </div>
              ))
            ) : (
              <div className="px-3 py-2 text-[13px] text-gray-400 text-center">No options found</div>
            )}
          </div>
        </div>
      )}
    </div>
  )
})
SearchableSelect.displayName = 'SearchableSelect'
// ─────────────────────────────────────────────────────────────────────────────

const DEFAULT_DATA = {
  id: 0,
  name: '',
  shortName: '',
  sku: '',
  groupId: '',
  group: '',
  uom: '',
  hsn: '',
  gst: '18.00',
  salesPrice: '',
  purchasePrice: '',
  salesInc: false,
  purchInc: false,
  opQty: '',
  valRate: '',
  reorder: '',
  mBatch: false,
  mExp: false,
  specification: '',
  image: '',
  baseSku: '',
  hasVariants: false,
  variants: [],
  status: 'active'
}

// ── Extracted to a constant so it can be reused in the reset effect ───────────
const FILTERS_DEFAULT = { name: '', sku: '', group: '', status: '' }
// ─────────────────────────────────────────────────────────────────────────────

const UOM_OPTIONS = [
  { value: '', label: '-- Select UOM --' },
  { value: 'NOS', label: 'NOS - NUMBERS' },
  { value: 'PCS', label: 'PCS - PIECES' },
  { value: 'KGS', label: 'KGS - KILOGRAMS' },
  { value: 'GMS', label: 'GMS - GRAMS' },
  { value: 'BOX', label: 'BOX - BOX' },
  { value: 'MTR', label: 'MTR - METERS' }
]

const ItemsMaster = () => {
  const { currentCompany, isLoading: companyLoading } = useCompanyStore()
  const companyRegType = currentCompany?.regType || 'Regular'

  const [items, setItems] = useState([])
  const [itemGroups, setItemGroups] = useState([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState(null)
  const [isShowingDeleted, setIsShowingDeleted] = useState(false)
  const [globalSearch, setGlobalSearch] = useState('')
  const [sortConfig, setSortConfig] = useState({ key: null, direction: 'asc' })
  const [filters, setFilters] = useState(FILTERS_DEFAULT)
  const [activeFilterBox, setActiveFilterBox] = useState(null)
  const [confirmModal, setConfirmModal] = useState({ isOpen: false, itemId: null })

  const [drawer, setDrawer] = useState({ isOpen: false, mode: 'add', data: DEFAULT_DATA })
  const [isSaving, setIsSaving] = useState(false)
  const [isLoadingGroups, setIsLoadingGroups] = useState(false)
  const [isPdfUploadOpen, setIsPdfUploadOpen] = useState(false)

  // ── Reset ALL filter/sort/search state whenever the view switches ────────────
  useEffect(() => {
    setFilters(FILTERS_DEFAULT)
    setActiveFilterBox(null)
    setSortConfig({ key: null, direction: 'asc' })
    setGlobalSearch('')
  }, [isShowingDeleted])
  // ────────────────────────────────────────────────────────────────────────────

  const fetchItems = useCallback(async () => {
    if (!currentCompany?.id) return
    setIsLoading(true)
    setError(null)
    try {
      const data = await getItems(currentCompany.id, {
        showDeleted: isShowingDeleted,
        sortKey: sortConfig.key,
        sortDir: sortConfig.direction
      })
      setItems(data)
    } catch (err) {
      setError(err.message)
    } finally {
      setIsLoading(false)
    }
  }, [currentCompany, isShowingDeleted, sortConfig])

  const fetchItemGroups = useCallback(async () => {
    if (!currentCompany?.id) return
    setIsLoadingGroups(true)
    try {
      const data = await getItemGroups(currentCompany.id, { showDeleted: false })
      setItemGroups(data.filter((g) => g.status === 'active'))
    } catch (err) {
      console.error('Failed to fetch item groups:', err.message)
    } finally {
      setIsLoadingGroups(false)
    }
  }, [currentCompany])

  const [unitList, setUnitList] = useState([])

  const fetchUnits = useCallback(async () => {
    if (!currentCompany?.id) return
    try {
      const data = await getUnits(currentCompany.id)
      setUnitList(data || [])
    } catch (err) {
      console.error('Failed to fetch units:', err.message)
    }
  }, [currentCompany])

  useEffect(() => {
    if (currentCompany?.id) {
      fetchItems()
      fetchItemGroups()
      fetchUnits()
    }
  }, [currentCompany, isShowingDeleted, sortConfig, fetchItems, fetchItemGroups, fetchUnits])

  const dynamicUomOptions = useMemo(() => {
    if (!unitList || unitList.length === 0) return UOM_OPTIONS
    return [
      { value: '', label: '-- Select UOM --' },
      ...unitList.map((u) => ({
        value: u.code,
        label: `${u.code} - ${u.name.toUpperCase()}`
      }))
    ]
  }, [unitList])

  // ── Columns: status column has filter:false in deleted view ─────────────────
  const columns = useMemo(() => [
    { id: 'name',       label: 'Item Name',   filter: true },
    { id: 'sku',        label: 'SKU',         w: '100px', filter: true },
    { id: 'group',      label: 'Item Group',  w: '130px', filter: true },
    { id: 'uom',        label: 'UOM',         w: '80px' },
    { id: 'salesPrice', label: 'Sales Price', w: '100px', right: true },
    { id: 'opQty',      label: 'Stock',       w: '80px',  right: true },
    {
      id: 'status',
      label: 'Status',
      w: '90px',
      center: true,
      // ↓ false in deleted view → hides filter funnel icon + dropdown
      filter: !isShowingDeleted,
      isSelect: true,
      opts: ['active', 'disabled']
    }
  ], [isShowingDeleted])
  // ────────────────────────────────────────────────────────────────────────────

  const filteredAndSortedData = useMemo(() => {
    let result = [...items]
    if (globalSearch) {
      const lowerSearch = globalSearch.toLowerCase()
      result = result.filter((i) =>
        Object.values(i).some((val) => val && val.toString().toLowerCase().includes(lowerSearch))
      )
    }
    if (filters.name)  result = result.filter((i) => i.name.toLowerCase().includes(filters.name.toLowerCase()))
    if (filters.sku)   result = result.filter((i) => (i.sku || '').toLowerCase().includes(filters.sku.toLowerCase()))
    if (filters.group) result = result.filter((i) => (i.group?.name || '').toLowerCase().includes(filters.group.toLowerCase()))
    // ── Only apply status filter when NOT in deleted view ─────────────────────
    if (!isShowingDeleted && filters.status) {
      result = result.filter((i) => i.status === filters.status)
    }
    // ─────────────────────────────────────────────────────────────────────────
    return result
  }, [items, globalSearch, filters, isShowingDeleted])

  const handleSort = (key) => {
    let direction = 'asc'
    if (sortConfig.key === key && sortConfig.direction === 'asc') direction = 'desc'
    setSortConfig({ key, direction })
  }

  const handleFilterChange = (key, value) => setFilters((prev) => ({ ...prev, [key]: value }))

  const openDrawer = async (mode, itemData = null) => {
    await fetchItemGroups()
    if (itemData) {
      setDrawer({
        isOpen: true,
        mode,
        data: {
          ...DEFAULT_DATA,
          ...itemData,
          groupId: itemData.groupId || '',
          group: itemData.group?.name || ''
        }
      })
    } else {
      setDrawer({ isOpen: true, mode, data: { ...DEFAULT_DATA } })
    }
  }

  const closeDrawer = useCallback(() => {
    setDrawer((prev) => ({ ...prev, isOpen: false }))
  }, [])

  const handleFormChange = (field, value) => {
    setDrawer((prev) => {
      const newData = { ...prev.data, [field]: value }
      if (field === 'groupId') {
        const matched = itemGroups.find((g) => g.id === parseInt(value))
        if (matched) {
          newData.groupId = matched.id
          newData.group   = matched.name
          if (matched.hsn) newData.hsn = matched.hsn
          if (matched.gst) newData.gst = matched.gst
        }
      }
      return { ...prev, data: newData }
    })
  }

  const saveData = useCallback(async () => {
    if (!drawer.data.name.trim())  { toast.warn('Item Name is required.');                  return }
    if (!drawer.data.groupId)      { toast.warn('Item Group is required.');                  return }
    if (!drawer.data.uom)          { toast.warn('UOM (Unit of Measurement) is required.');   return }
    if (!currentCompany?.id)       { toast.warn('No company selected.');                     return }

    setIsSaving(true)
    try {
      const payload = {
        name:          drawer.data.name,
        shortName:     drawer.data.shortName,
        sku:           drawer.data.sku,
        companyId:     currentCompany.id,
        groupId:       drawer.data.groupId ? parseInt(drawer.data.groupId) : null,
        uom:           drawer.data.uom,
        hsn:           drawer.data.hsn,
        gst:           drawer.data.gst,
        salesPrice:    drawer.data.salesPrice,
        purchasePrice: drawer.data.purchasePrice,
        salesInc:      drawer.data.salesInc,
        purchInc:      drawer.data.purchInc,
        opQty:         drawer.data.opQty,
        valRate:       drawer.data.valRate,
        reorder:       drawer.data.reorder,
        mBatch:        drawer.data.mBatch,
        mExp:          drawer.data.mExp,
        specification: drawer.data.specification,
        image:         drawer.data.image,
        baseSku:       drawer.data.baseSku,
        hasVariants:   drawer.data.hasVariants,
        variants:      drawer.data.variants || [],
        status:        drawer.data.status
      }

      if (drawer.mode === 'add') {
        const seriesRows = Array.isArray(drawer.data.seriesRows) ? drawer.data.seriesRows : []
        const validSeries = drawer.data.useSeriesMultiCreate
          ? seriesRows.filter(
              (r) =>
                r &&
                r.series &&
                (Number(r.purchasePrice) > 0 || Number(r.salesPrice) > 0 || Number(r.opQty) > 0)
            )
          : []

        if (validSeries.length > 0) {
          const baseName = String(drawer.data.name || '').trim()
          const baseSku = String(drawer.data.baseSku || drawer.data.sku || '').trim()
          for (const row of validSeries) {
            const itemName = `${baseName} ${row.series}`.trim()
            const itemSku = String(row.sku || (baseSku ? `${baseSku}-${row.series}` : '')).trim()
            await createItem({
              ...payload,
              name: itemName,
              shortName: itemName.slice(0, 20),
              sku: itemSku,
              series: row.series,
              purchasePrice: row.purchasePrice !== '' ? row.purchasePrice : payload.purchasePrice,
              salesPrice: row.salesPrice !== '' ? row.salesPrice : payload.salesPrice,
              opQty: row.opQty !== '' ? row.opQty : 0,
              valRate: row.purchasePrice || payload.valRate || 0,
              hasVariants: false,
              variants: []
            })
          }
          toast.success(`Created ${validSeries.length} series items with stock successfully!`)
        } else {
          await createItem(payload)
          toast.success('Item created successfully!')
        }
      } else if (drawer.mode === 'edit') {
        await updateItem(drawer.data.id, payload)
        toast.success('Item updated successfully!')
      }

      await fetchItems()
      closeDrawer()
    } catch (err) {
      toast.error(err.message)
    } finally {
      setIsSaving(false)
    }
  }, [drawer, currentCompany, fetchItems, closeDrawer])

  const deleteData = useCallback(async () => {
    setIsSaving(true)
    try {
      await deleteItem(drawer.data.id, 'Admin')
      toast.success('Item deleted successfully.')
      await fetchItems()
      closeDrawer()
    } catch (err) {
      toast.error(err.message)
    } finally {
      setIsSaving(false)
    }
  }, [drawer, fetchItems, closeDrawer])

  const clearPermanently = (id) => {
    setConfirmModal({ isOpen: true, itemId: id })
  }

  const handleConfirmPermanentDelete = async () => {
    const { itemId } = confirmModal
    setConfirmModal({ isOpen: false, itemId: null })
    try {
      await permanentDeleteItem(itemId)
      toast.success('Item permanently deleted.')
      await fetchItems()
    } catch (err) {
      toast.error(err.message)
    }
  }

  const handleCancelPermanentDelete = () => {
    setConfirmModal({ isOpen: false, itemId: null })
  }

  const toggleStatus = () =>
    setDrawer((prev) => ({
      ...prev,
      data: { ...prev.data, status: prev.data.status === 'active' ? 'disabled' : 'active' }
    }))

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && drawer.isOpen) closeDrawer()
      if (e.key === 'F2' && drawer.isOpen && (drawer.mode === 'add' || drawer.mode === 'edit')) {
        e.preventDefault()
        saveData()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [drawer, saveData, closeDrawer])

  const btnClass = 'px-3.5 py-1.5 text-xs rounded-[3px] cursor-pointer font-medium inline-flex items-center gap-1.5 transition-all border shadow-sm'
  const iconBtnClass = 'p-1 text-gray-500 rounded-[3px] cursor-pointer transition-colors hover:bg-gray-200 hover:text-[#005fb8] outline-none'

  const formatCurrency = (val) => {
    if (!val) return '₹ 0.00'
    return `₹ ${parseFloat(val).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
  }

  const itemGroupOptions = useMemo(() => [
    { value: '', label: '-- Select Group --' },
    ...itemGroups.map((g) => ({ value: g.id, label: g.name, hsn: g.hsn, gst: g.gst }))
  ], [itemGroups])

  const handleGroupSelect = (option) => {
    const newData = { ...drawer.data, groupId: option.value, group: option.label }
    if (option.hsn) newData.hsn = option.hsn
    if (option.gst) newData.gst = option.gst
    setDrawer((prev) => ({ ...prev, data: newData }))
  }

  if (companyLoading) {
    return (
      <div className="flex-1 flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <svg className="animate-spin w-12 h-12 mx-auto text-[#005fb8] mb-4" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
          </svg>
          <p className="text-sm text-gray-500">Loading company...</p>
        </div>
      </div>
    )
  }

  if (!currentCompany) {
    return (
      <div className="flex-1 flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <svg className="w-16 h-16 mx-auto text-gray-400 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
          </svg>
          <h3 className="text-lg font-semibold text-gray-700 mb-2">No Company Selected</h3>
          <p className="text-sm text-gray-500">Please open a company from Company Master to manage items.</p>
        </div>
      </div>
    )
  }

  return (
    <div className="flex-1 flex flex-col bg-white relative z-10 overflow-hidden w-full h-full">
      <ToastContainer
        position="bottom-center"
        autoClose={3000}
        hideProgressBar={false}
        newestOnTop
        closeOnClick
        pauseOnHover
        draggable
        theme="light"
      />

      <ConfirmModal
        isOpen={confirmModal.isOpen}
        title="Permanent Delete"
        message="Warning: This will clear the item permanently. Are you sure?"
        confirmText="Delete Permanently"
        cancelText="Cancel"
        variant="danger"
        onConfirm={handleConfirmPermanentDelete}
        onCancel={handleCancelPermanentDelete}
      />


{/* Header Bar */}
<div className="px-4 py-3 bg-white flex items-center justify-between shrink-0 border-b border-gray-200">
  <div className="flex items-center gap-3">
    <h3 className="text-[15px] font-semibold text-gray-800 tracking-tight whitespace-nowrap mr-2">
      {isShowingDeleted ? 'Deleted Items' : 'Item Master'}
    </h3>

    {!isShowingDeleted && (
      <>
        <button
          className={`${btnClass} bg-[#005fb8] text-white border-[#00509e] transition-all ${
            drawer.isOpen
              ? 'opacity-40 cursor-not-allowed pointer-events-none'
              : 'hover:bg-[#004a91]'
          }`}
          onClick={() => openDrawer('add')}
          disabled={drawer.isOpen}
        >
          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" />
          </svg>
          Add Item
        </button>

        <button
          className={`${btnClass} bg-emerald-600 text-white border-emerald-700 transition-all ${
            drawer.isOpen
              ? 'opacity-40 cursor-not-allowed pointer-events-none'
              : 'hover:bg-emerald-700'
          }`}
          onClick={() => setIsPdfUploadOpen(true)}
          disabled={drawer.isOpen}
        >
          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
          </svg>
          Upload Stock JSON
        </button>
      </>
    )}

    <button
      className={`${btnClass} transition-all ${
        drawer.isOpen
          ? 'opacity-40 cursor-not-allowed pointer-events-none bg-[#fbfbfb] border-gray-300 text-gray-400'
          : isShowingDeleted
            ? 'bg-blue-50 text-[#005fb8] border-blue-200 hover:bg-blue-100'
            : 'bg-[#fbfbfb] text-red-600 border-gray-300 hover:bg-red-50'
      }`}
      onClick={() => setIsShowingDeleted((prev) => !prev)}
      disabled={drawer.isOpen}
    >
      {isShowingDeleted ? (
        <>
          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
          </svg>
          Active Items
        </>
      ) : (
        <>
          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
          </svg>
          Deleted Items
        </>
      )}
    </button>
  </div>

  {/* Search — unchanged */}
  <div className="flex items-center gap-3 relative">
    <svg className="w-3 h-3 absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <circle cx="11" cy="11" r="8" />
      <line x1="21" y1="21" x2="16.65" y2="16.65" />
    </svg>
    <input
      type="text"
      className="w-[260px] border border-gray-300 rounded-[3px] py-1.5 pr-2 pl-7 text-xs outline-none focus:border-[#005fb8]"
      placeholder="Search item name, SKU, HSN..."
      value={globalSearch}
      onChange={(e) => setGlobalSearch(e.target.value)}
    />
  </div>
</div>


       

      {/* Table Area */}
      <div
        className="overflow-y-auto flex-1 transition-all duration-300 ease-in-out"
        style={{ marginRight: drawer.isOpen ? '560px' : '0px' }}
      >
        {isLoading ? (
          <div className="flex items-center justify-center h-32">
            <div className="text-sm text-gray-500 flex items-center gap-2">
              <svg className="animate-spin w-4 h-4 text-[#005fb8]" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
              </svg>
              Loading items...
            </div>
          </div>
        ) : error ? (
          <div className="flex items-center justify-center h-32">
            <div className="text-sm text-red-500">
              {error}{' '}
              <button className="ml-2 text-[#005fb8] underline" onClick={fetchItems}>Retry</button>
            </div>
          </div>
        ) : (
          <table className="w-full border-collapse whitespace-nowrap">
            <thead>
              <tr>
                {columns.map((col) => (
                  <th
                    key={col.id}
                    style={{ width: col.w }}
                    className="sticky top-0 bg-[#f0f0f0] text-gray-800 text-xs font-semibold text-left border-b border-r border-gray-300 z-10 align-top"
                  >
                    <div className={`p-2 flex items-center justify-between ${col.center ? 'justify-center' : ''} ${col.right ? 'justify-end' : ''}`}>
                      <span className="cursor-pointer flex-1 select-none" onClick={() => handleSort(col.id)}>
                        {col.label}
                      </span>
                      {/* ── filter + sort icons: hidden when col.filter === false ── */}
                      {col.filter && (
                        <div className="flex items-center gap-1 text-gray-500 ml-1">
                          <svg
                            className="w-3 h-3 cursor-pointer hover:text-[#005fb8]"
                            onClick={() => setActiveFilterBox(activeFilterBox === col.id ? null : col.id)}
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
                          </svg>
                          <svg
                            className={`w-3 h-3 cursor-pointer hover:text-[#005fb8] ${sortConfig.key === col.id ? 'text-[#005fb8]' : ''} ${sortConfig.key === col.id && sortConfig.direction === 'desc' ? 'rotate-180' : ''}`}
                            onClick={() => handleSort(col.id)}
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 15l7-7 7 7" />
                          </svg>
                        </div>
                      )}
                    </div>
                    {/* ── filter input: double-guarded, won't open in deleted view ── */}
                    {activeFilterBox === col.id && col.filter && (
                      <div className="px-2 pb-2 block">
                        {col.isSelect ? (
                          <select
                            className="w-full border border-gray-300 rounded-[2px] px-1.5 py-[3px] text-[11px] outline-none h-[22px] focus:border-[#005fb8]"
                            value={filters[col.id]}
                            onChange={(e) => handleFilterChange(col.id, e.target.value)}
                          >
                            <option value="">All</option>
                            {col.opts.map((o) => (
                              <option key={o} value={o}>{o}</option>
                            ))}
                          </select>
                        ) : (
                          <input
                            type="text"
                            className="w-full border border-gray-300 rounded-[2px] px-1.5 py-[3px] text-[11px] outline-none h-[22px] focus:border-[#005fb8]"
                            placeholder="Filter..."
                            value={filters[col.id]}
                            onChange={(e) => handleFilterChange(col.id, e.target.value)}
                          />
                        )}
                      </div>
                    )}
                  </th>
                ))}

                {/* Static action columns */}
                <th className="sticky top-0 bg-[#f0f0f0] border-b border-r border-gray-300 z-10 w-[50px]">
                  <div className="p-2 text-center text-xs font-semibold">View</div>
                </th>
                {isShowingDeleted && (
                  <th className="sticky top-0 bg-[#f0f0f0] border-b border-r border-gray-300 z-10 w-[100px]">
                    <div className="p-2 text-xs font-semibold">Deleted By</div>
                  </th>
                )}
                {!isShowingDeleted && (
                  <th className="sticky top-0 bg-[#f0f0f0] border-b border-r border-gray-300 z-10 w-[50px]">
                    <div className="p-2 text-center text-xs font-semibold">Edit</div>
                  </th>
                )}
                <th className="sticky top-0 bg-[#f0f0f0] border-b border-r border-gray-300 z-10 w-[50px]">
                  <div className="p-2 text-center text-xs font-semibold">Delete</div>
                </th>
              </tr>
            </thead>
            <tbody>
              {filteredAndSortedData.map((row) => (
                <tr key={row.id} className="hover:bg-blue-50/50 group">
                  <td className={`px-3 py-1.5 text-[13px] border-b border-r border-gray-200 ${row.status !== 'active' ? 'text-gray-500' : 'text-[#005fb8] font-medium'}`}>
                    {row.name}
                    {row.status === 'disabled' && <span className="text-red-500 ml-1">(Disabled)</span>}
                  </td>
                  <td className="px-3 py-1.5 text-[13px] border-b border-r border-gray-200 text-gray-500">{row.sku}</td>
                  <td className="px-3 py-1.5 text-[13px] border-b border-r border-gray-200 text-gray-700">{row.group?.name || '—'}</td>
                  <td className="px-3 py-1.5 text-[13px] border-b border-r border-gray-200 text-gray-700">{row.uom}</td>
                  <td className="px-3 py-1.5 text-[13px] text-right border-b border-r border-gray-200 text-gray-700">{formatCurrency(row.salesPrice)}</td>
                  <td className={`px-3 py-1.5 text-[13px] text-right border-b border-r border-gray-200 font-semibold ${parseInt(row.opQty) <= parseInt(row.reorder) && row.status === 'active' ? 'text-orange-600' : 'text-green-600'}`}>
                    {row.opQty || 0}
                  </td>
                  <td className="px-3 py-1.5 border-b border-r border-gray-200 text-center">
                    <span className={`px-1.5 py-0.5 text-[10px] rounded-full font-semibold uppercase border ${row.status === 'active' ? 'bg-green-100 text-green-800 border-green-200' : 'bg-red-100 text-red-800 border-red-200'}`}>
                      {row.status}
                    </span>
                  </td>
                  <td className="px-3 py-1.5 border-b border-r border-gray-200 text-center">
                    <button className={`${iconBtnClass} mx-auto block`} onClick={() => openDrawer('view', row)}>
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                      </svg>
                    </button>
                  </td>
                  {isShowingDeleted && (
                    <td className="px-3 py-1.5 text-[13px] border-b border-r border-gray-200 text-gray-500">
                      {row.deletedBy}
                    </td>
                  )}
                  {!isShowingDeleted && (
                    <td className="px-3 py-1.5 border-b border-r border-gray-200 text-center">
                      <button className={`${iconBtnClass} mx-auto block`} onClick={() => openDrawer('edit', row)}>
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                        </svg>
                      </button>
                    </td>
                  )}
                  <td className="px-3 py-1.5 border-b border-r border-gray-200 text-center">
                    {isShowingDeleted ? (
                      <button
                        className={`${iconBtnClass} text-red-500 hover:bg-red-100 hover:text-red-700 mx-auto block`}
                        title="Clear Permanently"
                        onClick={() => clearPermanently(row.id)}
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                      </button>
                    ) : (
                      <button
                        className={`${iconBtnClass} text-red-500 hover:bg-red-50 hover:text-red-700 mx-auto block`}
                        onClick={() => openDrawer('delete', row)}
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                      </button>
                    )}
                  </td>
                </tr>
              ))}
              {filteredAndSortedData.length === 0 && !isLoading && (
                <tr>
                  <td colSpan="10" className="p-8 text-center text-sm text-gray-400">
                    No items found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        )}
      </div>

      {/* Footer */}
      <div className="px-4 py-2 border-t border-gray-300 bg-[#fbfbfb] text-[11px] text-gray-500 flex justify-between items-center shrink-0">
        <span>Showing {filteredAndSortedData.length} records</span>
      </div>

      {/* Drawer Shell */}
      {drawer.isOpen && (
        <div className="absolute top-0 right-0 w-[560px] h-full bg-[#fafafa] border-l border-gray-300 shadow-[-2px_0_12px_rgba(0,0,0,0.08)] z-20 flex flex-col">
          {drawer.mode === 'add' && (
            <ItemsMasterAdd
              data={drawer.data}
              onChange={handleFormChange}
              onSave={saveData}
              onClose={closeDrawer}
              isSaving={isSaving}
              isLoadingGroups={isLoadingGroups}
              itemGroupOptions={itemGroupOptions}
              uomOptions={dynamicUomOptions}
              SearchableSelect={SearchableSelect}
              onGroupSelect={handleGroupSelect}
              companyRegType={companyRegType}
              companyId={currentCompany?.id}
              manufacturerName={
                itemGroups.find((g) => g.id === parseInt(drawer.data.groupId))?.parentName ||
                itemGroups.find((g) => g.id === parseInt(drawer.data.groupId))?.name ||
                ''
              }
            />
          )}
          {drawer.mode === 'edit' && (
            <ItemsMasterUpdate
              data={drawer.data}
              onChange={handleFormChange}
              onSave={saveData}
              onClose={closeDrawer}
              isSaving={isSaving}
              isLoadingGroups={isLoadingGroups}
              onToggleStatus={toggleStatus}
              itemGroupOptions={itemGroupOptions}
              uomOptions={dynamicUomOptions}
              SearchableSelect={SearchableSelect}
              onGroupSelect={handleGroupSelect}
              companyRegType={companyRegType}
              companyId={currentCompany?.id}
              manufacturerName={
                itemGroups.find((g) => g.id === parseInt(drawer.data.groupId))?.parentName ||
                itemGroups.find((g) => g.id === parseInt(drawer.data.groupId))?.name ||
                ''
              }
            />
          )}
          {drawer.mode === 'view' && (
            <ItemsMasterView
              data={drawer.data}
              onClose={closeDrawer}
              formatCurrency={formatCurrency}
              companyRegType={companyRegType}
            />
          )}
          {drawer.mode === 'delete' && (
            <ItemsMasterDelete
              data={drawer.data}
              onDelete={deleteData}
              onClose={closeDrawer}
              isSaving={isSaving}
              formatCurrency={formatCurrency}
            />
          )}
        </div>
      )}

      <StockJsonUploadModal
        isOpen={isPdfUploadOpen}
        onClose={() => setIsPdfUploadOpen(false)}
        companyId={currentCompany?.id}
        itemGroups={itemGroups}
        onImported={() => {
          fetchItems()
          fetchItemGroups()
        }}
      />
    </div>
  )
}

export default ItemsMaster

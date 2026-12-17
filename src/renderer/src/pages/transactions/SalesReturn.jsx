

import React, { useState, useCallback, useMemo, useEffect } from 'react'
import PageHeader from '../../components/common/PageHeader'
import PageFooter from '../../components/common/PageFooter'
import DataGrid from '../../components/common/DataGrid'
import SalesReturnAdd from './SalesReturnAdd'
import SalesReturnView from './SalesReturnView'
import SalesReturnUpdate from './SalesReturnUpdate'
import SalesReturnDelete from './SalesReturnDelete'
import ConfirmModal from '../../components/common/ConfirmModal'
import { useCompanyStore } from '../../store/companyStore'
import {
  getSalesReturns,
  softDeleteSalesReturn,
  permanentDeleteSalesReturn,
} from '../../services/salesApi'
import { toast, ToastContainer } from 'react-toastify'
import 'react-toastify/dist/ReactToastify.css'

const ACTIVE_COLUMNS = [
  { id: 'transDate',    label: 'Date',            width: '100px',    filter: true },
  { id: 'docNo',        label: 'Credit Note No.', width: '140px',    filter: true },
  { id: 'customerName', label: 'Customer',         minWidth: '200px', filter: true },
  { id: 'netAmount',    label: 'Return Amount',    width: '130px',    filter: false, right: true },
  { id: 'origInvNo',    label: 'Orig. Inv No.',    width: '130px',    filter: true },
  { id: 'status',       label: 'Status',           width: '100px',    filter: false, center: true },
  { id: 'view',         label: 'View',             width: '60px',     filter: false, center: true },
  { id: 'edit',         label: 'Edit',             width: '60px',     filter: false, center: true },
  { id: 'delete',       label: 'Delete',           width: '60px',     filter: false, center: true },
]

const DELETED_COLUMNS = [
  { id: 'transDate',    label: 'Date',            width: '100px',    filter: true },
  { id: 'docNo',        label: 'Credit Note No.', width: '140px',    filter: true },
  { id: 'customerName', label: 'Customer',         minWidth: '200px', filter: true },
  { id: 'netAmount',    label: 'Return Amount',    width: '130px',    filter: false, right: true },
  { id: 'origInvNo',    label: 'Orig. Inv No.',    width: '130px',    filter: true },
  { id: 'status',       label: 'Status',           width: '100px',    filter: false, center: true },
  { id: 'view',         label: 'View',             width: '60px',     filter: false, center: true },
  { id: 'deletedBy',    label: 'Deleted By',       width: '110px',    filter: false },
  { id: 'clear',        label: 'Clear',            width: '60px',     filter: false, center: true },
]

const formatDate = (d) => {
  if (!d) return '—'
  const dt = new Date(d)
  if (isNaN(dt.getTime())) return d
  return dt.toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' })
}

const formatAmount = (amt) => {
  const n = parseFloat(amt) || 0
  return '- ₹ ' + n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

const mapRecord = (r) => {
  const st = r.salesTransaction || {}
  return {
    ...r,
    customerName:  r.crLedger?.name || st.manualPartyName || '',
    salesLedger:   r.drLedger?.name || '',
    origInvNo:     r.inwardNo || '',
    addressFull:   st.addressFull || '',
    stateCode:     st.stateCode || '',
    isCash:        st.isCash || false,
    creditDays:    st.creditDays || '0',
    dueDate:       st.dueDate || '',
    roundOff:      st.roundOff || 0,
  }
}

const SalesReturn = () => {
  const { currentCompany } = useCompanyStore()
  const companyId = currentCompany?.id

  const [data, setData]                                   = useState([])
  const [isLoading, setIsLoading]                         = useState(false)
  const [error, setError]                                 = useState(null)
  const [isShowingDeleted, setIsShowingDeleted]           = useState(false)
  const [searchValue, setSearchValue]                     = useState('')
  const [sortConfig, setSortConfig]                       = useState({ key: null, direction: 'asc' })
  const [filters, setFilters]                             = useState({})
  const [activeFilterBox, setActiveFilterBox]             = useState(null)
  const [mode, setMode]                                   = useState(null)
  const [selectedRecord, setSelectedRecord]               = useState(null)
  const [permanentDeleteTarget, setPermanentDeleteTarget] = useState(null)
  const [addKey, setAddKey]                               = useState(0)

  const fetchData = useCallback(async () => {
    if (!companyId) return
    setIsLoading(true)
    setError(null)
    try {
      const rows = await getSalesReturns(companyId, { showDeleted: isShowingDeleted })
      setData(rows.map(mapRecord))
    } catch (err) {
      setError(err.message || 'Failed to load sales returns.')
    } finally {
      setIsLoading(false)
    }
  }, [companyId, isShowingDeleted])

  useEffect(() => { fetchData() }, [fetchData])

  const closePanel = useCallback(() => {
    setMode(null)
    setSelectedRecord(null)
  }, [])

  const handleOpenAdd = useCallback(() => {
    setAddKey((prev) => prev + 1)
    setMode('add')
  }, [])

  const handleSave = useCallback(async () => {
    await fetchData()
    setAddKey((prev) => prev + 1)
    closePanel()
  }, [fetchData, closePanel])

  const handleDelete = useCallback(async (id) => {
    try {
      await softDeleteSalesReturn(id, 'Admin')
      toast.success('Sales return deleted successfully!')
      await fetchData()
      closePanel()
    } catch (err) {
      toast.error(err.message || 'Delete failed.')
    }
  }, [fetchData, closePanel])

  const handleClearPermanently = useCallback(async () => {    if (!permanentDeleteTarget) return
    try {
      await permanentDeleteSalesReturn(permanentDeleteTarget.id)
      toast.success('Sales return permanently deleted!')
      await fetchData()
      setPermanentDeleteTarget(null)
    } catch (err) {
      toast.error(err.message || 'Permanent delete failed.')
    }
  }, [permanentDeleteTarget, fetchData])

  const handleSort = useCallback((key) => {
    setSortConfig((prev) => ({
      key,
      direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc',
    }))
  }, [])

  const handleFilterChange = useCallback((key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }))
  }, [])

  const filteredData = useMemo(() => {
    let rows = [...data]

    if (searchValue.trim()) {
      const s = searchValue.toLowerCase()
      rows = rows.filter(
        (r) =>
          (r.docNo        || '').toLowerCase().includes(s) ||
          (r.customerName || '').toLowerCase().includes(s) ||
          (r.origInvNo    || '').toLowerCase().includes(s)
      )
    }

    Object.entries(filters).forEach(([key, val]) => {
      if (!val) return
      const v = val.toLowerCase()
      rows = rows.filter((r) => String(r[key] ?? '').toLowerCase().includes(v))
    })

    if (sortConfig.key) {
      rows = [...rows].sort((a, b) => {
        let av = a[sortConfig.key]
        let bv = b[sortConfig.key]
        if (sortConfig.key === 'netAmount') {
          av = parseFloat(av) || 0
          bv = parseFloat(bv) || 0
          return sortConfig.direction === 'asc' ? av - bv : bv - av
        }
        av = String(av ?? '').toLowerCase()
        bv = String(bv ?? '').toLowerCase()
        return sortConfig.direction === 'asc'
          ? av.localeCompare(bv)
          : bv.localeCompare(av)
      })
    }

    return rows
  }, [data, searchValue, filters, sortConfig])

  const activeColumns = isShowingDeleted ? DELETED_COLUMNS : ACTIVE_COLUMNS

  const renderRow = useCallback((row) => (
    <tr
      key={row.id}
      className={`border-b border-gray-100 hover:bg-[#f2f7fd] transition-colors ${row.isDeleted ? 'opacity-70' : ''}`}
    >
      <td className="px-3 py-2 text-[13px] text-gray-700 border-r border-gray-100">
        {formatDate(row.transDate)}
      </td>
      <td className="px-3 py-2 text-[13px] font-medium text-gray-800 border-r border-gray-100">
        {row.docNo || '—'}
      </td>
      <td className={`px-3 py-2 text-[13px] font-medium border-r border-gray-100 ${row.isDeleted ? 'text-gray-500' : 'text-[#005fb8]'}`}>
        {row.customerName || '—'}
      </td>
      <td className={`px-3 py-2 text-[13px] font-semibold text-right border-r border-gray-100 ${row.isDeleted ? 'text-gray-500' : 'text-red-600'}`}>
        {formatAmount(row.netAmount)}
      </td>
      <td className="px-3 py-2 text-[13px] text-gray-500 border-r border-gray-100">
        {row.origInvNo || '—'}
      </td>
      <td className="px-3 py-2 text-center border-r border-gray-100">
        {row.isDeleted ? (
          <span className="px-2 py-0.5 text-[10px] bg-red-100 text-red-700 border border-red-200 rounded-full font-semibold uppercase">
            Deleted
          </span>
        ) : (
          <span className="px-2 py-0.5 text-[10px] bg-green-100 text-green-700 border border-green-200 rounded-full font-semibold uppercase">
            Posted
          </span>
        )}
      </td>
      <td className="px-3 py-2 text-center border-r border-gray-100">
        <button
          className="w-6 h-6 inline-flex items-center justify-center rounded text-gray-500 hover:bg-blue-50 hover:text-[#005fb8] transition-colors"
          title="View"
          onClick={() => { setSelectedRecord(row); setMode('view') }}
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
          </svg>
        </button>
      </td>

      {isShowingDeleted ? (
        <>
          <td className="px-3 py-2 text-[13px] text-gray-500 border-r border-gray-100">
            {row.deletedBy || '—'}
          </td>
          <td className="px-3 py-2 text-center border-r border-gray-100">
            <button
              className="w-6 h-6 inline-flex items-center justify-center rounded text-red-500 hover:bg-red-50 hover:text-red-700 transition-colors"
              title="Clear Permanently"
              onClick={() => setPermanentDeleteTarget(row)}
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
            </button>
          </td>
        </>
      ) : (
        <>
          <td className="px-3 py-2 text-center border-r border-gray-100">
            <button
              className="w-6 h-6 inline-flex items-center justify-center rounded text-gray-500 hover:bg-blue-50 hover:text-[#005fb8] transition-colors"
              title="Edit"
              onClick={() => { setSelectedRecord(row); setMode('edit') }}
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
              </svg>
            </button>
          </td>
          <td className="px-3 py-2 text-center border-r border-gray-100">
            <button
              className="w-6 h-6 inline-flex items-center justify-center rounded text-red-500 hover:bg-red-50 hover:text-red-700 transition-colors"
              title="Delete"
              onClick={() => { setSelectedRecord(row); setMode('delete') }}
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
            </button>
          </td>
        </>
      )}
    </tr>
  ), [isShowingDeleted])

  return (
    <div className="flex-1 flex flex-col overflow-hidden relative">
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

      <PageHeader
        title={isShowingDeleted ? 'Deleted Sales Returns' : 'Sales Return Master'}
        showAddButton={!isShowingDeleted}
        addButtonLabel="Add Return"
        onAdd={handleOpenAdd}
        isShowingDeleted={isShowingDeleted}
        onToggleDeleted={() => {
          setIsShowingDeleted((p) => !p)
          setFilters({})
          setSearchValue('')
        }}
        deletedToggleLabels={{ active: 'Active Returns', deleted: 'Deleted Returns' }}
        searchValue={searchValue}
        onSearchChange={setSearchValue}
        searchPlaceholder="Search Credit Note, Customer, Inv No..."
      />

      <DataGrid
        columns={activeColumns}
        data={filteredData}
        isLoading={isLoading}
        loadingText="Loading sales returns..."
        error={error}
        onRetry={fetchData}
        sortConfig={sortConfig}
        onSort={handleSort}
        filters={filters}
        onFilterChange={handleFilterChange}
        activeFilterBox={activeFilterBox}
        onToggleFilter={setActiveFilterBox}
        renderRow={renderRow}
        emptyMessage={isShowingDeleted ? 'No deleted sales returns found.' : 'No sales returns found.'}
        emptyColSpan={activeColumns.length}
      />

      <PageFooter recordCount={filteredData.length} />

      {(mode === 'add' || mode === 'edit' || mode === 'view' || mode === 'delete') && (
        <div className="absolute inset-0 z-30 flex flex-col" style={{ background: '#f0f2f5' }}>
          {mode === 'add' && (
            <SalesReturnAdd
              key={addKey}
              onSave={handleSave}
              onClose={closePanel}
            />
          )}
          {mode === 'edit' && selectedRecord && (
            <SalesReturnUpdate
              key={selectedRecord.id}
              record={selectedRecord}
              onUpdate={handleSave}
              onClose={closePanel}
            />
          )}
          {mode === 'view' && selectedRecord && (
            <SalesReturnView
              record={selectedRecord}
              onClose={closePanel}
            />
          )}
          {mode === 'delete' && selectedRecord && (
            <SalesReturnDelete
              record={selectedRecord}
              onDelete={handleDelete}
              onClose={closePanel}
            />
          )}
        </div>
      )}

      <ConfirmModal
        isOpen={!!permanentDeleteTarget}
        title="Permanently Delete Sales Return"
        message={
          permanentDeleteTarget
            ? `This will permanently remove Credit Note "${permanentDeleteTarget.docNo || '—'}" for "${permanentDeleteTarget.customerName || '—'}". This action cannot be undone.`
            : ''
        }
        confirmText="Permanently Delete"
        cancelText="Cancel"
        variant="danger"
        onConfirm={handleClearPermanently}
        onCancel={() => setPermanentDeleteTarget(null)}
      />
    </div>
  )
}

export default SalesReturn
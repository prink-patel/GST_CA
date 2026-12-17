

import { useCallback, useEffect, useMemo, useState, useRef } from 'react'
import { toast, ToastContainer } from 'react-toastify'
import 'react-toastify/dist/ReactToastify.css'
import ConfirmModal from '../../components/common/ConfirmModal'
import DataGrid from '../../components/common/DataGrid'
import PageFooter from '../../components/common/PageFooter'
import PageHeader from '../../components/common/PageHeader'
import {
  getSales,
  permanentDeleteSale,
  softDeleteSale,
} from '../../services/salesApi'
import { useCompanyStore } from '../../store/companyStore'
import SalesMasterAdd from './SalesMasterAdd'
import SalesMasterDelete from './SalesMasterDelete'
import SalesMasterUpdate from './SalesMasterUpdate'
import SalesMasterView from './SalesMasterView'
import { downloadEwayBillJson, parseEwayBillJson } from '../../utils/ewayBillUtils'
import TaxInvoiceModal from '../../components/common/TaxInvoiceModal'
import EwayBillPreviewModal from '../../components/common/EwayBillPreviewModal'
import EwayBillGenerateModal from '../../components/common/EwayBillGenerateModal'

// ── Column definitions ─────────────────────────────────────────────────────────

const ACTIVE_COLUMNS = [
  { id: 'transDate',    label: 'Date',          width: '95px',     filter: true },
  { id: 'docNo',        label: 'Invoice No.',   width: '130px',    filter: true },
  { id: 'customerName', label: 'Customer',      minWidth: '180px', filter: true },
  { id: 'netAmount',    label: 'Amount',        width: '110px',    filter: false, right: true },
  { id: 'referenceNo',  label: 'Ref No.',       width: '110px',    filter: true },
  { id: 'status',       label: 'Status',        width: '80px',     filter: false, center: true },
  { id: 'print',        label: 'Print',         width: '50px',     filter: false, center: true },
  { id: 'eway',         label: 'E-Way',         width: '60px',     filter: false, center: true },
  { id: 'view',         label: 'View',          width: '50px',     filter: false, center: true },
  { id: 'edit',         label: 'Edit',          width: '50px',     filter: false, center: true },
  { id: 'delete',       label: 'Delete',        width: '50px',     filter: false, center: true },
]

const DELETED_COLUMNS = [
  { id: 'transDate',    label: 'Date',          width: '100px',    filter: true },
  { id: 'docNo',        label: 'Invoice No.',   width: '140px',    filter: true },
  { id: 'customerName', label: 'Customer',      minWidth: '200px', filter: true },
  { id: 'netAmount',    label: 'Amount',        width: '120px',    filter: false, right: true },
  { id: 'referenceNo',  label: 'Reference No.', width: '130px',    filter: true },
  { id: 'status',       label: 'Status',        width: '100px',    filter: false, center: true },
  { id: 'view',         label: 'View',          width: '60px',     filter: false, center: true },
  { id: 'deletedBy',    label: 'Deleted By',    width: '110px',    filter: false },
  { id: 'clear',        label: 'Clear',         width: '60px',     filter: false, center: true },
]

// ── Helpers ───────────────────────────────────────────────────────────────────

const formatDate = (d) => {
  if (!d) return '—'
  const dt = new Date(d)
  if (isNaN(dt.getTime())) return d
  return dt.toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' })
}

const formatAmount = (amt) => {
  const n = parseFloat(amt) || 0
  return '₹ ' + n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

// ── Map API record → display row ──────────────────────────────────────────────

const mapRecord = (r) => {
  const st = r.salesTransaction || {}
  return {
    ...r,
    customerName:  r.crLedger?.name || st.manualPartyName || '',
    salesLedger:   r.drLedger?.name || '',
    referenceNo:   r.transRemark || '',
    addressFull:   st.addressFull || '',
    stateCode:     st.stateCode || '',
    isCash:        st.isCash || false,
    creditDays:    st.creditDays || '0',
    dueDate:       st.dueDate || '',
    roundOff:      st.roundOff || 0,
  }
}

// ── Component ──────────────────────────────────────────────────────────────────

const SalesMaster = () => {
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

  const [printModal, setPrintModal]                       = useState({ isOpen: false, record: null })
  const [ewayPreviewModal, setEwayPreviewModal]           = useState({ isOpen: false, data: null })
  const [ewayGenModal, setEwayGenModal]                   = useState({ isOpen: false, record: null })
  const ewayFileInputRef                                  = useRef(null)

  const [addKey, setAddKey] = useState(0)

  const handleEwayFileUpload = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    try {
      const parsed = await parseEwayBillJson(file)
      setEwayPreviewModal({ isOpen: true, data: parsed })
      toast.success('E-Way Bill JSON parsed successfully!')
    } catch (err) {
      toast.error('Failed to parse E-Way JSON: ' + (err?.message || err))
    } finally {
      e.target.value = ''
    }
  }

  // ── Fetch ───────────────────────────────────────────────────────────────────
  const fetchData = useCallback(async () => {
    if (!companyId) return
    setIsLoading(true)
    setError(null)
    try {
      const rows = await getSales(companyId, { showDeleted: isShowingDeleted })
      setData(rows.map(mapRecord))
    } catch (err) {
      setError(err.message || 'Failed to load sales.')
    } finally {
      setIsLoading(false)
    }
  }, [companyId, isShowingDeleted])

  useEffect(() => { fetchData() }, [fetchData])

  // ── Close panel ──────────────────────────────────────────────────────────────
  const closePanel = useCallback(() => {
    setMode(null)
    setSelectedRecord(null)
  }, [])

  // ── Open Add ──────────────────────────────────────────────────────────────────
  const handleOpenAdd = useCallback(() => {
    setAddKey((prev) => prev + 1)
    setMode('add')
  }, [])

  // ── Save (new or edit) ────────────────────────────────────────────────────────
  const handleSave = useCallback(async () => {
    await fetchData()
    setAddKey((prev) => prev + 1)
    closePanel()
  }, [fetchData, closePanel])

  // ── Soft delete ───────────────────────────────────────────────────────────────
  const handleDelete = useCallback(async (id) => {
    try {
      await softDeleteSale(id, 'Admin')
      toast.success('Sale deleted successfully!')
      await fetchData()
      closePanel()
    } catch (err) {
      toast.error(err.message || 'Delete failed.')
    }
  }, [fetchData, closePanel])

  // ── Permanent delete ─────────────────────────────────────────────────────────
  const handleClearPermanently = useCallback(async () => {
    if (!permanentDeleteTarget) return
    try {
      await permanentDeleteSale(permanentDeleteTarget.id)
      toast.success('Sale permanently deleted!')
      await fetchData()
      setPermanentDeleteTarget(null)
    } catch (err) {
      toast.error(err.message || 'Permanent delete failed.')
    }
  }, [permanentDeleteTarget, fetchData])

  // ── Sort ──────────────────────────────────────────────────────────────────────
  const handleSort = useCallback((key) => {
    setSortConfig((prev) => ({
      key,
      direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc',
    }))
  }, [])

  // ── Filter ────────────────────────────────────────────────────────────────────
  const handleFilterChange = useCallback((key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }))
  }, [])

  // ── Filtered + sorted data ────────────────────────────────────────────────────
  const filteredData = useMemo(() => {
    let rows = [...data]

    if (searchValue.trim()) {
      const s = searchValue.toLowerCase()
      rows = rows.filter(
        (r) =>
          (r.docNo        || '').toLowerCase().includes(s) ||
          (r.customerName || '').toLowerCase().includes(s) ||
          (r.referenceNo  || '').toLowerCase().includes(s)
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

  // ── Active column set ─────────────────────────────────────────────────────────
  const activeColumns = isShowingDeleted ? DELETED_COLUMNS : ACTIVE_COLUMNS

  // ── Row renderer ──────────────────────────────────────────────────────────────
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
      <td className="px-3 py-2 text-[13px] font-semibold text-right border-r border-gray-100">
        {formatAmount(row.netAmount)}
      </td>
      <td className="px-3 py-2 text-[13px] text-gray-500 border-r border-gray-100">
        {row.referenceNo || '—'}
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

      {isShowingDeleted ? (
        <>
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
              className="w-6 h-6 inline-flex items-center justify-center rounded text-indigo-600 hover:bg-indigo-50 hover:text-indigo-800 transition-colors"
              title="Print Tax Invoice / Bill of Supply"
              onClick={() => setPrintModal({ isOpen: true, record: row })}
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
              </svg>
            </button>
          </td>
          <td className="px-3 py-2 text-center border-r border-gray-100">
            <button
              className="w-6 h-6 inline-flex items-center justify-center rounded text-emerald-600 hover:bg-emerald-50 hover:text-emerald-800 transition-colors"
              title="Generate Legal NIC E-Way Bill"
              onClick={() => setEwayGenModal({ isOpen: true, record: row })}
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 17a2 2 0 11-4 0 2 2 0 014 0zM19 17a2 2 0 11-4 0 2 2 0 014 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16V6a1 1 0 00-1-1H4a1 1 0 00-1 1v10a1 1 0 001 1h1m8-1a1 1 0 01-1 1H9m4-1V8a1 1 0 011-1h2.586a1 1 0 01.707.293l3.414 3.414a1 1 0 01.293.707V16a1 1 0 01-1 1h-1m-6-1a1 1 0 001 1h1M5 17a2 2 0 104 0m-4 0a2 2 0 114 0m6 0a2 2 0 104 0m-4 0a2 2 0 114 0" />
              </svg>
            </button>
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
  ), [isShowingDeleted, currentCompany])

  // ── Render ────────────────────────────────────────────────────────────────────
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
        title={isShowingDeleted ? 'Deleted Sales' : 'Sales Master'}
        showAddButton={!isShowingDeleted}
        addButtonLabel="New Sale"
        onAdd={handleOpenAdd}
        isShowingDeleted={isShowingDeleted}
        onToggleDeleted={() => {
          setIsShowingDeleted((p) => !p)
          setFilters({})
          setSearchValue('')
        }}
        deletedToggleLabels={{ active: 'Active Sales', deleted: 'Deleted Sales' }}
        extraButtons={
          !isShowingDeleted && (
            <>
              <input
                type="file"
                ref={ewayFileInputRef}
                accept=".json"
                style={{ display: 'none' }}
                onChange={handleEwayFileUpload}
              />
              <button
                className="px-3 py-1 text-xs rounded-[3px] cursor-pointer font-medium inline-flex items-center gap-1.5 transition-all h-[28px] border shadow-sm bg-emerald-50 text-emerald-700 border-emerald-300 hover:bg-emerald-100"
                onClick={() => ewayFileInputRef.current?.click()}
                title="Upload NIC E-Way Bill JSON file to preview"
              >
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                </svg>
                Upload E-Way JSON
              </button>
            </>
          )
        }
        searchValue={searchValue}
        onSearchChange={setSearchValue}
        searchPlaceholder="Search Invoice No, Customer..."
      />

      <DataGrid
        columns={activeColumns}
        data={filteredData}
        isLoading={isLoading}
        loadingText="Loading sales..."
        error={error}
        onRetry={fetchData}
        sortConfig={sortConfig}
        onSort={handleSort}
        filters={filters}
        onFilterChange={handleFilterChange}
        activeFilterBox={activeFilterBox}
        onToggleFilter={setActiveFilterBox}
        renderRow={renderRow}
        emptyMessage={isShowingDeleted ? 'No deleted sales found.' : 'No sales found.'}
        emptyColSpan={activeColumns.length}
      />

      <PageFooter recordCount={filteredData.length} />

      {/* ── Full-screen Entry Panel ── */}
      {(mode === 'add' || mode === 'edit' || mode === 'view' || mode === 'delete') && (
        <div className="absolute inset-0 z-30 flex flex-col" style={{ background: '#f0f2f5' }}>
          {mode === 'add' && (
            <SalesMasterAdd
              key={addKey}
              onSave={handleSave}
              onClose={closePanel}
            />
          )}
          {mode === 'edit' && selectedRecord && (
            <SalesMasterUpdate
              key={selectedRecord.id}
              record={selectedRecord}
              onUpdate={handleSave}
              onClose={closePanel}
            />
          )}
          {mode === 'view' && selectedRecord && (
            <SalesMasterView
              record={selectedRecord}
              onClose={closePanel}
            />
          )}
          {mode === 'delete' && selectedRecord && (
            <SalesMasterDelete
              record={selectedRecord}
              onDelete={handleDelete}
              onClose={closePanel}
            />
          )}
        </div>
      )}

      {/* ── Permanent Delete Confirm Modal ── */}
      <ConfirmModal
        isOpen={!!permanentDeleteTarget}
        title="Permanently Delete Sale"
        message={
          permanentDeleteTarget
            ? `This will permanently remove Invoice "${permanentDeleteTarget.docNo || '—'}" for "${permanentDeleteTarget.customerName || '—'}". This action cannot be undone.`
            : ''
        }
        confirmText="Permanently Delete"
        cancelText="Cancel"
        variant="danger"
        onConfirm={handleClearPermanently}
        onCancel={() => setPermanentDeleteTarget(null)}
      />

      {/* ── Tax Invoice Print Modal ── */}
      <TaxInvoiceModal
        isOpen={printModal.isOpen}
        onClose={() => setPrintModal({ isOpen: false, record: null })}
        sale={printModal.record}
        company={currentCompany}
      />

      {/* ── E-Way Bill Preview Modal ── */}
      <EwayBillPreviewModal
        isOpen={ewayPreviewModal.isOpen}
        onClose={() => setEwayPreviewModal({ isOpen: false, data: null })}
        ewayData={ewayPreviewModal.data}
      />

      {/* ── Statutory E-Way Bill Generation Modal (Rule 138) ── */}
      <EwayBillGenerateModal
        isOpen={ewayGenModal.isOpen}
        onClose={() => setEwayGenModal({ isOpen: false, record: null })}
        saleRecord={ewayGenModal.record}
        company={currentCompany}
      />
    </div>
  )
}

export default SalesMaster

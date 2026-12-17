

import React, { useState, useMemo, useEffect, useCallback } from 'react'
import PageHeader from '../../components/common/PageHeader'
import PageFooter from '../../components/common/PageFooter'
import DataGrid from '../../components/common/DataGrid'
import PurchaseMasterAdd from './PurchaseMasterAdd'
import PurchaseMasterUpdate from './PurchaseMasterUpdate'
import PurchaseMasterView from './PurchaseMasterView'
import ConfirmModal from '../../components/common/ConfirmModal'
import { useCompanyStore } from '../../store/companyStore'
import {
  getPurchases,
  softDeletePurchase,
  permanentDeletePurchase,
} from '../../services/purchaseApi'
import { toast, ToastContainer } from 'react-toastify'
import 'react-toastify/dist/ReactToastify.css'

// ── Column definitions ────────────────────────────────────────────────────────

const COLUMNS = [
  { id: 'transDate',  label: 'Date',        width: '100px',    filter: true },
  { id: 'docNo',      label: 'Invoice No.',  width: '140px',    filter: true },
  { id: 'ledger',     label: 'Ledger',       minWidth: '200px', filter: true },
  { id: 'netAmount',  label: 'Amount',       width: '120px',    filter: false, right: true },
  { id: 'inwardNo',   label: 'Inward No.',   width: '120px',    filter: true },
  { id: 'status',     label: 'Status',       width: '100px',    filter: false, center: true },
  { id: 'view',       label: 'View',         width: '60px',     filter: false, center: true },
  { id: 'edit',       label: 'Edit',         width: '50px',     filter: false, center: true },
  { id: 'delete',     label: 'Delete',       width: '60px',     filter: false, center: true },
]

const DELETED_COLUMNS = [
  { id: 'transDate',  label: 'Date',        width: '100px',    filter: true },
  { id: 'docNo',      label: 'Invoice No.',  width: '140px',    filter: true },
  { id: 'ledger',     label: 'Ledger',       minWidth: '200px', filter: true },
  { id: 'netAmount',  label: 'Amount',       width: '120px',    filter: false, right: true },
  { id: 'inwardNo',   label: 'Inward No.',   width: '120px',    filter: true },
  { id: 'status',     label: 'Status',       width: '100px',    filter: false, center: true },
  { id: 'view',       label: 'View',         width: '60px',     filter: false, center: true },
  { id: 'deletedBy',  label: 'Deleted By',   width: '100px',    filter: false },
  { id: 'clear',      label: 'Clear',        width: '60px',     filter: false, center: true },
]

// ── Helper: map API record → display row ──────────────────────────────────────

const mapRecord = (r) => ({
  ...r,
  ledger:     r.crLedger?.name || r.purchaseTransaction?.manualPartyName || '',
  purLedger:  r.drLedger?.name || '',
  invoiceNo:  r.docNo || '',
  date:       r.transDate || '',
  amount:     r.netAmount || 0,
})

// ── Component ─────────────────────────────────────────────────────────────────

const PurchaseMaster = () => {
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

  // ── KEY: forces PurchaseMasterAdd to fully remount on every open ──────────
  const [addKey, setAddKey] = useState(0)

  // ── Fetch ───────────────────────────────────────────────────────────────────
  const fetchData = useCallback(async () => {
    if (!companyId) return
    setIsLoading(true)
    setError(null)
    try {
      const rows = await getPurchases(companyId, {
        showDeleted: isShowingDeleted,
        transType: 'Purchase',
      })
      setData(rows.map(mapRecord))
    } catch (err) {
      setError(err.message || 'Failed to load purchases.')
    } finally {
      setIsLoading(false)
    }
  }, [companyId, isShowingDeleted])

  useEffect(() => { fetchData() }, [fetchData])

  // ── Filter / sort ────────────────────────────────────────────────────────────
  const filteredData = useMemo(() => {
    let rows = [...data]

    if (searchValue.trim()) {
      const s = searchValue.toLowerCase()
      rows = rows.filter(
        (r) =>
          (r.docNo    || '').toLowerCase().includes(s) ||
          (r.ledger   || '').toLowerCase().includes(s) ||
          (r.inwardNo || '').toLowerCase().includes(s)
      )
    }

    Object.entries(filters).forEach(([key, val]) => {
      if (!val) return
      rows = rows.filter((r) =>
        String(r[key] ?? '').toLowerCase().includes(val.toLowerCase())
      )
    })

    if (sortConfig.key) {
      rows = [...rows].sort((a, b) => {
        const av = a[sortConfig.key] ?? ''
        const bv = b[sortConfig.key] ?? ''
        return sortConfig.direction === 'asc'
          ? String(av).localeCompare(String(bv))
          : String(bv).localeCompare(String(av))
      })
    }

    return rows
  }, [data, searchValue, filters, sortConfig])

  const handleSort = (key) =>
    setSortConfig((prev) =>
      prev.key === key
        ? { key, direction: prev.direction === 'asc' ? 'desc' : 'asc' }
        : { key, direction: 'asc' }
    )

  const handleFilterChange = (key, val) =>
    setFilters((prev) => ({ ...prev, [key]: val }))

  // ── Actions ──────────────────────────────────────────────────────────────────
  const closePanel = () => {
    setMode(null)
    setSelectedRecord(null)
  }

  const handleSave = async () => {
    await fetchData()
    // Increment addKey so next open forces fresh remount with updated inward no
    setAddKey((prev) => prev + 1)
    closePanel()
  }

  const handleConfirmDelete = async (id) => {
    try {
      await softDeletePurchase(id, 'Admin')
      toast.success('Purchase deleted successfully!')
      await fetchData()
      closePanel()
    } catch (err) {
      toast.error(err.message || 'Delete failed.')
    }
  }

  const handleClearPermanently = async () => {
    if (!permanentDeleteTarget) return
    try {
      await permanentDeletePurchase(permanentDeleteTarget.id)
      toast.success('Purchase permanently deleted!')
      await fetchData()
      setPermanentDeleteTarget(null)
    } catch (err) {
      toast.error(err.message || 'Permanent delete failed.')
    }
  }

  // ── Open Add — always increment key to force fresh remount ────────────────
  const handleOpenAdd = () => {
    setAddKey((prev) => prev + 1)
    setMode('add')
  }

  const activeColumns = isShowingDeleted ? DELETED_COLUMNS : COLUMNS

  // ── Row render ────────────────────────────────────────────────────────────────
  const renderRow = (row) => (
    <tr key={row.id} className="border-b border-gray-100 hover:bg-[#f2f7fd] transition-colors">
      <td className="px-3 py-2 text-xs text-gray-500 border-r border-gray-100">{row.transDate || '—'}</td>
      <td className="px-3 py-2 text-xs font-medium text-gray-800 border-r border-gray-100">{row.docNo || '—'}</td>
      <td className="px-3 py-2 text-xs font-medium text-[#005fb8] border-r border-gray-100">{row.ledger || '—'}</td>
      <td className="px-3 py-2 text-xs font-semibold text-right border-r border-gray-100">
        ₹ {Number(row.netAmount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
      </td>
      <td className="px-3 py-2 text-xs text-gray-500 border-r border-gray-100">{row.inwardNo || '—'}</td>
      <td className="px-3 py-2 text-center border-r border-gray-100">
        {row.isDeleted
          ? <span className="px-2 py-0.5 text-[10px] bg-red-100 text-red-700 border border-red-200 rounded-full font-semibold uppercase">Deleted</span>
          : <span className="px-2 py-0.5 text-[10px] bg-green-100 text-green-700 border border-green-200 rounded-full font-semibold uppercase">Posted</span>
        }
      </td>

      {/* View */}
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
          <td className="px-3 py-2 text-xs text-gray-500 border-r border-gray-100">{row.deletedBy || '—'}</td>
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
  )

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
        title={isShowingDeleted ? 'Deleted Purchases' : 'Purchase Master'}
        showAddButton={!isShowingDeleted}
        addButtonLabel="Add Purchase"
        onAdd={handleOpenAdd}
        isShowingDeleted={isShowingDeleted}
        onToggleDeleted={() => {
          setIsShowingDeleted((p) => !p)
          setFilters({})
          setSearchValue('')
        }}
        deletedToggleLabels={{ active: 'Active Purchases', deleted: 'Deleted Purchases' }}
        searchValue={searchValue}
        onSearchChange={setSearchValue}
        searchPlaceholder="Search Invoice No, Ledger..."
      />

      <DataGrid
        columns={activeColumns}
        data={filteredData}
        isLoading={isLoading}
        loadingText="Loading purchases..."
        error={error}
        onRetry={fetchData}
        sortConfig={sortConfig}
        onSort={handleSort}
        filters={filters}
        onFilterChange={handleFilterChange}
        activeFilterBox={activeFilterBox}
        onToggleFilter={setActiveFilterBox}
        renderRow={renderRow}
        emptyMessage="No purchase records found."
        emptyColSpan={activeColumns.length}
      />

      <PageFooter recordCount={filteredData.length} />

      {/* ── Full-screen Entry Panel ── */}
      {(mode === 'add' || mode === 'edit' || mode === 'view' || mode === 'delete') && (
        <div className="absolute inset-0 z-30 flex flex-col" style={{ background: '#f0f2f5' }}>
          {mode === 'add' && (
            <PurchaseMasterAdd
              key={addKey}
              onClose={closePanel}
              onSave={handleSave}
            />
          )}
          {mode === 'edit' && selectedRecord && (
            <PurchaseMasterAdd
              key={selectedRecord.id}
              initialData={selectedRecord}
              onClose={closePanel}
              onSave={handleSave}
            />
          )}
          {mode === 'view' && selectedRecord && (
            <PurchaseMasterView
              record={selectedRecord}
              onClose={closePanel}
            />
          )}
          {mode === 'delete' && selectedRecord && (
            <PurchaseMasterView
              record={selectedRecord}
              onClose={closePanel}
              showDeleteAction={true}
              onDelete={handleConfirmDelete}
            />
          )}
        </div>
      )}

      {/* ── Permanent Delete Confirm Modal ── */}
      <ConfirmModal
        isOpen={!!permanentDeleteTarget}
        title="Permanently Delete Purchase"
        message={
          permanentDeleteTarget
            ? `This will permanently remove Invoice "${permanentDeleteTarget.docNo || '—'}" for "${permanentDeleteTarget.ledger || '—'}". This action cannot be undone.`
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

export default PurchaseMaster
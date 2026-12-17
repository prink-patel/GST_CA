import React, { useState, useMemo, useEffect, useCallback } from 'react'
import PageHeader from '../../components/common/PageHeader'
import PageFooter from '../../components/common/PageFooter'
import DataGrid from '../../components/common/DataGrid'
import ReceiptAdd from './ReceiptAdd'
import ConfirmModal from '../../components/common/ConfirmModal'
import { useCompanyStore } from '../../store/companyStore'
import {
  getReceipts,
  softDeleteReceipt,
  permanentDeleteReceipt,
  getReceiptSummary,
} from '../../services/receiptApi'
import { toast } from 'react-toastify'

// ── Column Definitions ───────────────────────────────────────────────────────

const COLUMNS = [
  { id: 'transDate',      label: 'Date',               width: '100px',    filter: true },
  { id: 'docNo',          label: 'Voucher No.',         width: '140px',    filter: true },
  { id: 'ledger',         label: 'Customer / Ledger',   minWidth: '200px', filter: true },
  { id: 'receiptAgainst', label: 'Against',             width: '140px',    filter: true },
  { id: 'netAmount',      label: 'Amount',              width: '120px',    filter: false, right: true },
  { id: 'allocatedAmt',   label: 'Allocated',           width: '110px',    filter: false, right: true },
  { id: 'status',         label: 'Status',              width: '120px',    filter: false, center: true },
  { id: 'view',           label: 'View',                width: '50px',     filter: false, center: true },
  { id: 'edit',           label: 'Edit',                width: '50px',     filter: false, center: true },
  { id: 'delete',         label: 'Delete',              width: '60px',     filter: false, center: true },
]

const DELETED_COLUMNS = [
  { id: 'transDate',  label: 'Date',               width: '100px',    filter: true },
  { id: 'docNo',      label: 'Voucher No.',         width: '140px',    filter: true },
  { id: 'ledger',     label: 'Customer / Ledger',   minWidth: '200px', filter: true },
  { id: 'netAmount',  label: 'Amount',              width: '120px',    filter: false, right: true },
  { id: 'status',     label: 'Status',              width: '100px',    filter: false, center: true },
  { id: 'view',       label: 'View',                width: '50px',     filter: false, center: true },
  { id: 'deletedBy',  label: 'Deleted By',          width: '100px',    filter: false },
  { id: 'clear',      label: 'Clear',               width: '60px',     filter: false, center: true },
]

// ── Helpers ──────────────────────────────────────────────────────────────────

const fmt = (n) =>
  '₹ ' +
  Number(n || 0).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })

const AGAINST_LABELS = {
  SalesInvoices: 'Sales Inv.',
  DebitNotes:    'Debit Notes',
  Advance:       'Advance / On A/c',
}

const mapRecord = (r) => {
  const pt = r.paymentTransaction || {}
  const totalAllocated = (r.paymentAllocations || []).reduce(
    (sum, a) => sum + (a.allocatedAmount || 0),
    0
  )
  const netAmt = r.netAmount || 0
  const diff = netAmt - totalAllocated

  let receiptStatus = 'Received'
  if (r.isDeleted) receiptStatus = 'Deleted'
  else if (totalAllocated === 0 && pt.paymentAgainst !== 'Advance') receiptStatus = 'Unallocated'
  else if (diff > 0.01 && totalAllocated > 0) receiptStatus = 'Partially Allocated'
  else if (diff > 0.01 && pt.paymentAgainst === 'Advance') receiptStatus = 'Advance'

  return {
    ...r,
    ledger:           r.crLedger?.name || r.drLedger?.name || '—',
    receiptAgainst:   AGAINST_LABELS[pt.paymentAgainst] || pt.paymentAgainst || '—',
    receiptAgainstRaw: pt.paymentAgainst || '',
    allocatedAmt:     totalAllocated,
    receiptStatus,
    isCash:           pt.isCash || false,
  }
}

// ── Summary Card Component ───────────────────────────────────────────────────

const SummaryCard = ({ label, amount, borderColor, hoverBg }) => (
  <div
    className={`flex-1 bg-white shadow-sm rounded-r p-3 flex flex-col justify-center cursor-pointer ${hoverBg} transition-colors group`}
    style={{ borderLeft: `4px solid ${borderColor}` }}
  >
    <span className="text-[11px] font-bold text-gray-500 uppercase tracking-wide group-hover:opacity-80 transition-colors">
      {label}
    </span>
    <span className="text-[18px] font-extrabold text-gray-800">{fmt(amount)}</span>
  </div>
)

// ── Main Component ───────────────────────────────────────────────────────────

const Receipt = () => {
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

  // Summary
  const [summary, setSummary] = useState({
    overdueReceivable: 0,
    partiallyReceived: 0,
    totalUnallocated:  0,
    totalReceived:     0,
  })

  // ── Fetch Data ─────────────────────────────────────────────────────────────
  const fetchData = useCallback(async () => {
    if (!companyId) return
    setIsLoading(true)
    setError(null)
    try {
      const rows = await getReceipts(companyId, { showDeleted: isShowingDeleted })
      setData(rows.map(mapRecord))
    } catch (err) {
      setError(err.message || 'Failed to load receipts.')
    } finally {
      setIsLoading(false)
    }
  }, [companyId, isShowingDeleted])

  const fetchSummary = useCallback(async () => {
    if (!companyId) return
    try {
      const s = await getReceiptSummary(companyId)
      setSummary(s)
    } catch {
      // silently fail
    }
  }, [companyId])

  useEffect(() => { fetchData() },   [fetchData])
  useEffect(() => { fetchSummary() }, [fetchSummary])

  // ── Filter / Sort ──────────────────────────────────────────────────────────
  const filteredData = useMemo(() => {
    let rows = [...data]

    if (searchValue.trim()) {
      const s = searchValue.toLowerCase()
      rows = rows.filter(
        (r) =>
          (r.docNo  || '').toLowerCase().includes(s) ||
          (r.ledger || '').toLowerCase().includes(s)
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
        if (typeof av === 'number' && typeof bv === 'number') {
          return sortConfig.direction === 'asc' ? av - bv : bv - av
        }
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

  // ── Actions ────────────────────────────────────────────────────────────────
  const closePanel = () => {
    setMode(null)
    setSelectedRecord(null)
  }

  const handleSave = async () => {
    await fetchData()
    await fetchSummary()
    setAddKey((prev) => prev + 1)
    closePanel()
    toast.success('Receipt saved successfully!')
  }

  const handleConfirmDelete = async (id) => {
    try {
      await softDeleteReceipt(id, 'Admin')
      closePanel()
      toast.success('Receipt deleted successfully!')
      await fetchData()
      await fetchSummary()
    } catch (err) {
      toast.error(err.message || 'Delete failed.')
    }
  }

  const handleClearPermanently = async () => {
    if (!permanentDeleteTarget) return
    try {
      await permanentDeleteReceipt(permanentDeleteTarget.id)
      setPermanentDeleteTarget(null)
      toast.success('Receipt permanently deleted!')
      await fetchData()
      await fetchSummary()
    } catch (err) {
      toast.error(err.message || 'Permanent delete failed.')
    }
  }

  const handleOpenAdd = () => {
    setAddKey((prev) => prev + 1)
    setMode('add')
  }

  const activeColumns = isShowingDeleted ? DELETED_COLUMNS : COLUMNS

  // ── Status Badge ───────────────────────────────────────────────────────────
  const getStatusBadge = (status) => {
    const map = {
      Received:              { bg: 'bg-green-100',  text: 'text-green-700',  border: 'border-green-200' },
      'Partially Allocated': { bg: 'bg-blue-100',   text: 'text-blue-700',   border: 'border-blue-200' },
      Unallocated:           { bg: 'bg-amber-100',  text: 'text-amber-700',  border: 'border-amber-200' },
      Advance:               { bg: 'bg-purple-100', text: 'text-purple-700', border: 'border-purple-200' },
      Deleted:               { bg: 'bg-red-100',    text: 'text-red-700',    border: 'border-red-200' },
    }
    const s = map[status] || map['Received']
    return (
      <span
        className={`px-2 py-0.5 text-[10px] ${s.bg} ${s.text} border ${s.border} rounded-full font-semibold uppercase`}
      >
        {status}
      </span>
    )
  }

  // ── Row Render ─────────────────────────────────────────────────────────────
  const renderRow = (row) => (
    <tr key={row.id} className="border-b border-gray-100 hover:bg-[#f2fdf7] transition-colors">
      <td className="px-3 py-2 text-xs text-gray-500 border-r border-gray-100">{row.transDate || '—'}</td>
      <td className="px-3 py-2 text-xs font-medium text-gray-800 border-r border-gray-100">{row.docNo || '—'}</td>
      <td className="px-3 py-2 text-xs font-medium text-[#059669] border-r border-gray-100">{row.ledger}</td>

      {!isShowingDeleted && (
        <>
          <td className="px-3 py-2 text-xs text-gray-500 border-r border-gray-100">{row.receiptAgainst}</td>
          <td className="px-3 py-2 text-xs font-semibold text-right border-r border-gray-100">{fmt(row.netAmount)}</td>
          <td className="px-3 py-2 text-xs font-medium text-right border-r border-gray-100 text-green-700">
            {fmt(row.allocatedAmt)}
          </td>
        </>
      )}

      {isShowingDeleted && (
        <td className="px-3 py-2 text-xs font-semibold text-right border-r border-gray-100">{fmt(row.netAmount)}</td>
      )}

      <td className="px-3 py-2 text-center border-r border-gray-100">
        {getStatusBadge(row.receiptStatus)}
      </td>

      {/* View */}
      <td className="px-3 py-2 text-center border-r border-gray-100">
        <button
          className="w-6 h-6 inline-flex items-center justify-center rounded text-gray-500 hover:bg-green-50 hover:text-[#059669] transition-colors"
          title="View"
          onClick={() => { setSelectedRecord(row); setMode('view') }}
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"
              d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"
              d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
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
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"
                  d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
            </button>
          </td>
        </>
      ) : (
        <>
          <td className="px-3 py-2 text-center border-r border-gray-100">
            <button
              className="w-6 h-6 inline-flex items-center justify-center rounded text-gray-500 hover:bg-green-50 hover:text-[#059669] transition-colors"
              title="Edit"
              onClick={() => { setSelectedRecord(row); setMode('edit') }}
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"
                  d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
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
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"
                  d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
            </button>
          </td>
        </>
      )}
    </tr>
  )

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <div className="flex-1 flex flex-col overflow-hidden relative">
      <PageHeader
        title={isShowingDeleted ? 'Deleted Receipts' : 'Receipt Master'}
        showAddButton={!isShowingDeleted}
        addButtonLabel="New Receipt"
        onAdd={handleOpenAdd}
        isShowingDeleted={isShowingDeleted}
        onToggleDeleted={() => {
          setIsShowingDeleted((p) => !p)
          setFilters({})
          setSearchValue('')
        }}
        deletedToggleLabels={{ active: 'Active Receipts', deleted: 'Deleted Receipts' }}
        searchValue={searchValue}
        onSearchChange={setSearchValue}
        searchPlaceholder="Search Voucher No, Customer..."
      />

      {/* Summary Cards */}
      {!isShowingDeleted && (
        <div className="px-4 py-3 bg-[#f8f9fa] border-b border-[#d1d1d1] shrink-0 flex gap-4">
          <SummaryCard
            label="Overdue Receivables"
            amount={summary.overdueReceivable}
            borderColor="#ef4444"
            hoverBg="hover:bg-red-50"
          />
          <SummaryCard
            label="Partially Received"
            amount={summary.partiallyReceived}
            borderColor="#3b82f6"
            hoverBg="hover:bg-blue-50"
          />
          <SummaryCard
            label="Unallocated Advances"
            amount={summary.totalUnallocated}
            borderColor="#a855f7"
            hoverBg="hover:bg-purple-50"
          />
          <SummaryCard
            label="Total Received"
            amount={summary.totalReceived}
            borderColor="#22c55e"
            hoverBg="hover:bg-green-50"
          />
        </div>
      )}

      <DataGrid
        columns={activeColumns}
        data={filteredData}
        isLoading={isLoading}
        loadingText="Loading receipts..."
        error={error}
        onRetry={fetchData}
        sortConfig={sortConfig}
        onSort={handleSort}
        filters={filters}
        onFilterChange={handleFilterChange}
        activeFilterBox={activeFilterBox}
        onToggleFilter={setActiveFilterBox}
        renderRow={renderRow}
        emptyMessage="No receipt vouchers found."
        emptyColSpan={activeColumns.length}
      />

      <PageFooter recordCount={filteredData.length}>
        <div className="flex gap-4 font-semibold text-gray-700">
          <span>Total Received: <span className="text-[#059669]">{fmt(filteredData.reduce((acc, r) => acc + (r.netAmount || 0), 0))}</span></span>
          <span>Total Allocated: <span className="text-gray-900">{fmt(filteredData.reduce((acc, r) => acc + (r.allocatedAmt || 0), 0))}</span></span>
        </div>
      </PageFooter>

      {/* ── Full-screen Entry Panel ── */}
      {(mode === 'add' || mode === 'edit' || mode === 'view' || mode === 'delete') && (
        <div className="absolute inset-0 z-30 flex flex-col" style={{ background: '#f0f2f5' }}>
          {mode === 'add' && (
            <ReceiptAdd key={addKey} onClose={closePanel} onSave={handleSave} />
          )}
          {mode === 'edit' && selectedRecord && (
            <ReceiptAdd
              key={selectedRecord.id}
              initialData={selectedRecord}
              onClose={closePanel}
              onSave={handleSave}
            />
          )}
          {mode === 'view' && selectedRecord && (
            <ReceiptAdd
              key={`view-${selectedRecord.id}`}
              initialData={selectedRecord}
              readOnly={true}
              onClose={closePanel}
              onSave={null}
            />
          )}
          {mode === 'delete' && selectedRecord && (
            <ReceiptAdd
              key={`del-${selectedRecord.id}`}
              initialData={selectedRecord}
              readOnly={true}
              showDeleteAction={true}
              onDelete={handleConfirmDelete}
              onClose={closePanel}
              onSave={null}
            />
          )}
        </div>
      )}

      {/* ── Permanent Delete Confirm Modal ── */}
      <ConfirmModal
        isOpen={!!permanentDeleteTarget}
        title="Permanently Delete Receipt"
        message={
          permanentDeleteTarget
            ? `This will permanently remove Voucher "${permanentDeleteTarget.docNo || '—'}" for "${permanentDeleteTarget.ledger || '—'}". This action cannot be undone.`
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

export default Receipt
import React, { useState, useMemo, useEffect, useCallback } from 'react'
import { useCompanyStore } from '../../store/companyStore'
import { getExpenses, deleteExpense, getNextExpenseVoucherNo } from '../../services/expenseApi'
import { getLedgers } from '../../services/ledgerApi'
import { toast, ToastContainer } from 'react-toastify'
import 'react-toastify/dist/ReactToastify.css'
import PageHeader from '../../components/common/PageHeader'
import PageFooter from '../../components/common/PageFooter'
import DataGrid from '../../components/common/DataGrid'
import ExpenseMasterAdd from './ExpenseMasterAdd'
import ExpenseMasterUpdate from './ExpenseMasterUpdate'
import ExpenseMasterView from './ExpenseMasterView'
import ExpenseMasterDelete from './ExpenseMasterDelete'

const STATUS_BADGE = {
  'Paid - Bank':      'bg-emerald-50 text-emerald-700 border-emerald-200',
  'Paid - Cash':      'bg-purple-50  text-purple-700  border-purple-200',
  'Unpaid / Payable': 'bg-amber-50   text-amber-700   border-amber-200',
  'Cash':             'bg-purple-50  text-purple-700  border-purple-200',
  'Bank':             'bg-emerald-50 text-emerald-700 border-emerald-200',
  'Bank Transfer':    'bg-emerald-50 text-emerald-700 border-emerald-200',
  'UPI':              'bg-blue-50    text-blue-700    border-blue-200',
}

const COLUMNS = [
  { id: 'date',          label: 'Date',                     width: '90px',     filter: true  },
  { id: 'voucherNo',     label: 'Voucher No.',              width: '120px',    filter: true  },
  { id: 'primaryLedger', label: 'Primary Ledger / Category', minWidth: '200px', filter: true  },
  { id: 'vendor',        label: 'Paid To / Vendor',          minWidth: '180px', filter: true  },
  { id: 'totalAmt',      label: 'Total Amt',                width: '110px',    filter: false, right: true   },
  { id: 'paymentStatus', label: 'Payment Status',           width: '140px',    filter: true,  center: true, isSelect: true, selectOptions: ['Paid - Bank', 'Paid - Cash', 'Unpaid / Payable', 'Cash', 'Bank Transfer', 'UPI'] },
  { id: 'view',          label: 'View',                     width: '50px',     filter: false, center: true  },
  { id: 'edit',          label: 'Edit',                     width: '50px',     filter: false, center: true  },
  { id: 'delete',        label: 'Delete',                   width: '50px',     filter: false, center: true  },
]

const fmt = (n) => '₹ ' + Number(n || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })

const ExpenseMaster = () => {
  const { currentCompany } = useCompanyStore()

  const [expenses, setExpenses]           = useState([])
  const [ledgers, setLedgers]             = useState([])
  const [isLoading, setIsLoading]         = useState(false)
  const [mode, setMode]                   = useState(null)
  const [selectedRecord, setSelectedRecord] = useState(null)
  const [addKey, setAddKey]               = useState(0)
  const [search, setSearch]               = useState('')
  const [sortConfig, setSortConfig]       = useState({ key: null, direction: 'asc' })
  const [filters, setFilters]             = useState({})
  const [activeFilterBox, setActiveFilterBox] = useState(null)

  const fetchExpensesList = useCallback(async () => {
    if (!currentCompany?.id) return
    setIsLoading(true)
    try {
      const data = await getExpenses(currentCompany.id)
      setExpenses(data || [])
    } catch (err) {
      toast.error(err.message || 'Failed to load expense records.')
    } finally {
      setIsLoading(false)
    }
  }, [currentCompany?.id])

  const fetchCompanyLedgers = useCallback(async () => {
    if (!currentCompany?.id) return
    try {
      const data = await getLedgers(currentCompany.id, { showDeleted: false })
      setLedgers(data || [])
    } catch (err) {
      console.error('Failed to load ledgers for expense:', err)
    }
  }, [currentCompany?.id])

  useEffect(() => {
    fetchExpensesList()
    fetchCompanyLedgers()
  }, [fetchExpensesList, fetchCompanyLedgers])

  const closePanel = () => { setMode(null); setSelectedRecord(null) }

  const handleAdd = () => { setAddKey(prev => prev + 1); setMode('add') }
  const handleView   = (row) => { setSelectedRecord(row); setMode('view')   }
  const handleEdit   = (row) => { setSelectedRecord(row); setMode('edit')   }
  const handleDelete = (row) => { setSelectedRecord(row); setMode('delete') }
  const handleSaved  = () => { closePanel(); fetchExpensesList() }

  const handleConfirmDelete = async () => {
    if (!selectedRecord?.id) return
    try {
      await deleteExpense(selectedRecord.id)
      toast.success('Expense voucher deleted successfully!')
      closePanel()
      fetchExpensesList()
    } catch (err) {
      toast.error(err.message || 'Failed to delete expense.')
    }
  }

  const handleSort = (key) => {
    setSortConfig(prev => ({
      key,
      direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc',
    }))
  }

  const handleFilterChange = (key, value) => {
    setFilters(prev => ({ ...prev, [key]: value }))
  }

  const filteredData = useMemo(() => {
    let rows = [...expenses]

    if (search.trim()) {
      const s = search.toLowerCase()
      rows = rows.filter(r =>
        (r.voucherNo || '').toLowerCase().includes(s) ||
        (r.primaryLedger || '').toLowerCase().includes(s) ||
        (r.vendor || '').toLowerCase().includes(s)
      )
    }

    Object.entries(filters).forEach(([key, val]) => {
      if (!val) return
      rows = rows.filter(r =>
        String(r[key] ?? '').toLowerCase().includes(val.toLowerCase())
      )
    })

    if (sortConfig.key) {
      rows = [...rows].sort((a, b) => {
        let av = a[sortConfig.key]
        let bv = b[sortConfig.key]
        if (sortConfig.key === 'totalAmt') {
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
  }, [expenses, search, filters, sortConfig])

  // Summary stats
  const totalExpense = expenses.reduce((s, r) => s + (parseFloat(r.totalAmt) || 0), 0)
  const unpaidAmt    = expenses.filter(r => (r.paymentStatus || '').includes('Unpaid')).reduce((s, r) => s + (parseFloat(r.totalAmt) || 0), 0)
  const cashAmt      = expenses.filter(r => (r.paymentStatus || '').includes('Cash')).reduce((s, r) => s + (parseFloat(r.totalAmt) || 0), 0)
  const bankAmt      = expenses.filter(r => (r.paymentStatus || '').includes('Bank') || (r.paymentStatus || '').includes('UPI')).reduce((s, r) => s + (parseFloat(r.totalAmt) || 0), 0)

  const renderRow = (row, index) => (
    <tr
      key={row.id}
      className={`border-b border-gray-100 hover:bg-[#f2f7fd] transition-colors ${index % 2 !== 0 ? 'bg-gray-50/50' : 'bg-white'}`}
    >
      <td className="px-3 py-2 text-[13px] text-gray-700 border-r border-gray-100">{row.date}</td>
      <td className="px-3 py-2 text-[13px] font-medium text-gray-800 border-r border-gray-100">{row.voucherNo}</td>
      <td className="px-3 py-2 text-[13px] font-medium text-[#005fb8] border-r border-gray-100">{row.primaryLedger}</td>
      <td className="px-3 py-2 text-[13px] text-gray-600 border-r border-gray-100">{row.vendor || '—'}</td>
      <td className="px-3 py-2 text-[13px] font-bold text-right text-gray-800 border-r border-gray-100">{fmt(row.totalAmt)}</td>
      <td className="px-3 py-2 text-center border-r border-gray-100">
        <span className={`px-2 py-0.5 text-[10px] border rounded-full font-bold uppercase tracking-wide ${STATUS_BADGE[row.paymentStatus] || 'bg-gray-100 text-gray-600'}`}>
          {row.paymentStatus}
        </span>
      </td>

      {/* View */}
      <td className="px-3 py-2 text-center border-r border-gray-100">
        <button
          onClick={() => handleView(row)}
          className="w-6 h-6 inline-flex items-center justify-center rounded text-gray-500 hover:bg-blue-50 hover:text-[#005fb8] transition-colors"
          title="View"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
          </svg>
        </button>
      </td>

      {/* Edit */}
      <td className="px-3 py-2 text-center border-r border-gray-100">
        <button
          onClick={() => handleEdit(row)}
          className="w-6 h-6 inline-flex items-center justify-center rounded text-gray-500 hover:bg-yellow-50 hover:text-yellow-600 transition-colors"
          title="Edit"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
          </svg>
        </button>
      </td>

      {/* Delete */}
      <td className="px-3 py-2 text-center border-r border-gray-100">
        <button
          onClick={() => handleDelete(row)}
          className="w-6 h-6 inline-flex items-center justify-center rounded text-red-400 hover:bg-red-50 hover:text-red-600 transition-colors"
          title="Delete"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
          </svg>
        </button>
      </td>
    </tr>
  )

  return (
    <div className="flex-1 flex flex-col overflow-hidden relative">
      <ToastContainer position="top-right" autoClose={3000} hideProgressBar theme="colored" />

      {/* Page Header */}
      <PageHeader
        title="Expense Master"
        addButtonLabel="Record Expense"
        onAdd={handleAdd}
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search Voucher, Vendor, Ledger..."
      />

      {/* Summary Cards */}
      <div className="px-4 py-3 bg-[#f8f9fa] border-b border-gray-200 shrink-0 flex gap-3">
        <div className="flex-1 bg-white border-l-4 border-[#005fb8] shadow-sm rounded-r p-3 flex flex-col justify-center">
          <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wide">Total Expenses</span>
          <span className="text-[17px] font-extrabold text-gray-800">{fmt(totalExpense)}</span>
        </div>
        <div className="flex-1 bg-white border-l-4 border-amber-500 shadow-sm rounded-r p-3 flex flex-col justify-center">
          <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wide">Unpaid Payables</span>
          <span className="text-[17px] font-extrabold text-gray-800">{fmt(unpaidAmt)}</span>
        </div>
        <div className="flex-1 bg-white border-l-4 border-purple-500 shadow-sm rounded-r p-3 flex flex-col justify-center">
          <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wide">Cash Expenses</span>
          <span className="text-[17px] font-extrabold text-gray-800">{fmt(cashAmt)}</span>
        </div>
        <div className="flex-1 bg-white border-l-4 border-emerald-500 shadow-sm rounded-r p-3 flex flex-col justify-center">
          <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wide">Bank / Card Paid</span>
          <span className="text-[17px] font-extrabold text-gray-800">{fmt(bankAmt)}</span>
        </div>
      </div>

      {/* Data Grid */}
      <DataGrid
        columns={COLUMNS}
        data={filteredData}
        isLoading={isLoading}
        sortConfig={sortConfig}
        onSort={handleSort}
        filters={filters}
        onFilterChange={handleFilterChange}
        activeFilterBox={activeFilterBox}
        onToggleFilter={setActiveFilterBox}
        renderRow={renderRow}
        emptyMessage="No expense records found. Click 'Record Expense' to create one."
        emptyColSpan={COLUMNS.length}
      />

      {/* Footer */}
      <PageFooter recordCount={filteredData.length} />

      {/* Full-area overlay panel */}
      {(mode === 'add' || mode === 'edit' || mode === 'view' || mode === 'delete') && (
        <div className="absolute inset-0 z-30 flex flex-col" style={{ background: '#f0f2f5' }}>
          {mode === 'add' && (
            <ExpenseMasterAdd
              key={addKey}
              companyId={currentCompany?.id}
              ledgers={ledgers}
              onClose={closePanel}
              onSave={handleSaved}
            />
          )}
          {mode === 'edit' && selectedRecord && (
            <ExpenseMasterUpdate
              key={selectedRecord.id}
              record={selectedRecord}
              companyId={currentCompany?.id}
              ledgers={ledgers}
              onClose={closePanel}
              onSave={handleSaved}
            />
          )}
          {mode === 'view' && selectedRecord && (
            <ExpenseMasterView
              record={selectedRecord}
              onClose={closePanel}
            />
          )}
          {mode === 'delete' && selectedRecord && (
            <ExpenseMasterDelete
              record={selectedRecord}
              onClose={closePanel}
              onConfirm={handleConfirmDelete}
            />
          )}
        </div>
      )}

    </div>
  )
}

export default ExpenseMaster
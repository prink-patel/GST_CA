
import React, { useState, useMemo, useEffect, useCallback } from 'react'
import PageHeader from '../../components/common/PageHeader'
import PageFooter from '../../components/common/PageFooter'
import DataGrid from '../../components/common/DataGrid'
import PurchaseReturnAdd from './PurchaseReturnAdd'
import PurchaseReturnUpdate from './PurchaseReturnUpdate'
import PurchaseReturnView from './PurchaseReturnView'
import PurchaseReturnDelete from './PurchaseReturnDelete'
import ConfirmModal from '../../components/common/ConfirmModal'
import { useCompanyStore } from '../../store/companyStore'
import {
  getPurchaseReturns,
  getPurchases,
  softDeletePurchaseReturn,
  permanentDeletePurchaseReturn,
} from '../../services/purchaseApi'

const COLUMNS = [
  { id: 'transDate',   label: 'Date',           width: '100px',    filter: true },
  { id: 'origInvNo',   label: 'Orig. Inv No.',  width: '140px',    filter: true },
  { id: 'ledger',      label: 'Ledger',          minWidth: '180px', filter: true },
  { id: 'netAmount',   label: 'Return Amount',   width: '130px',    filter: false, right: true },
  { id: 'docNo',       label: 'Debit Note No.',  width: '130px',    filter: true },
  { id: 'status',      label: 'Status',          width: '100px',    filter: false, center: true },
  { id: 'view',        label: 'View',            width: '50px',     filter: false, center: true },
  { id: 'edit',        label: 'Edit',            width: '50px',     filter: false, center: true },
  { id: 'delete',      label: 'Delete',          width: '60px',     filter: false, center: true },
]

const DELETED_COLUMNS = [
  { id: 'transDate',   label: 'Date',           width: '100px',    filter: true },
  { id: 'origInvNo',   label: 'Orig. Inv No.',  width: '140px',    filter: true },
  { id: 'ledger',      label: 'Ledger',          minWidth: '180px', filter: true },
  { id: 'netAmount',   label: 'Return Amount',   width: '130px',    filter: false, right: true },
  { id: 'docNo',       label: 'Debit Note No.',  width: '130px',    filter: true },
  { id: 'status',      label: 'Status',          width: '100px',    filter: false, center: true },
  { id: 'view',        label: 'View',            width: '50px',     filter: false, center: true },
  { id: 'deletedBy',   label: 'Deleted By',      width: '100px',    filter: false },
  { id: 'clear',       label: 'Clear',           width: '60px',     filter: false, center: true },
]

const mapRecord = (r) => ({
  ...r,
  ledger:    r.crLedger?.name || '',
  purLedger: r.drLedger?.name || '',
  origInvNo: r.inwardNo || '',
  debitNoteNo: r.docNo || '',
  returnDate:  r.transDate || '',
  returnAmt:   r.netAmount || 0,
  state:       r.purchaseTransaction?.stateLabel || '',
  address:     r.purchaseTransaction?.addressFull || '',
  items:       r.transItems || [],
})

// // ── Select Purchase Drawer ────────────────────────────────────────────────────
// const SelectPurchaseDrawer = ({ onClose, onSelect, onSkip, companyId }) => {
//   const [purchases, setPurchases]   = useState([])
//   const [loading, setLoading]       = useState(true)
//   const [search, setSearch]         = useState('')
//   const [fromDate, setFromDate]     = useState('')
//   const [toDate, setToDate]         = useState('')

//   useEffect(() => {
//     if (!companyId) return
//     const load = async () => {
//       setLoading(true)
//       try {
//         const rows = await getPurchases(companyId, { transType: 'Purchase' })
//         setPurchases(rows)
//       } catch {
//         // silently fail
//       } finally {
//         setLoading(false)
//       }
//     }
//     load()
//   }, [companyId])

//   const fmt = (n) => Number(n || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })

//   const filtered = useMemo(() => {
//     let rows = purchases.filter((p) => !p.isDeleted)
//     if (fromDate) rows = rows.filter((p) => p.transDate >= fromDate)
//     if (toDate)   rows = rows.filter((p) => p.transDate <= toDate)
//     if (search.trim()) {
//       const s = search.toLowerCase()
//       rows = rows.filter(
//         (p) =>
//           (p.docNo || '').toLowerCase().includes(s) ||
//           (p.crLedger?.name || '').toLowerCase().includes(s) ||
//           (p.inwardNo || '').toLowerCase().includes(s)
//       )
//     }
//     return rows
//   }, [purchases, search, fromDate, toDate])

//   const taxable = (p) => {
//     return (p.transItems || []).reduce((sum, it) => {
//       const q = parseFloat(it.itemQty) || 0
//       const r = parseFloat(it.itemRate) || 0
//       return sum + q * r
//     }, 0)
//   }

//   const taxTotal = (p) => {
//     return (p.transItems || []).reduce((sum, it) => {
//       return sum + (parseFloat(it.itemTaxAmt) || 0)
//     }, 0)
//   }

//   return (
//     <div className="absolute inset-0 z-40 flex flex-col" style={{ background: '#f0f2f5' }}>
//       {/* Top bar */}
//       <div className="px-4 py-2 bg-white border-b border-[#d1d1d1] flex items-center justify-between shrink-0 shadow-sm z-20">
//         <div className="flex items-center gap-4">
//           <button
//             className="px-3 py-1 text-xs rounded-[3px] cursor-pointer font-medium inline-flex items-center gap-1.5 h-[28px] border bg-white text-[#333] border-[#ccc] hover:bg-[#f0f0f0]"
//             onClick={onClose}
//           >
//             <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
//               <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
//             </svg>
//             Back
//           </button>
//           <div className="h-5 w-px bg-gray-300" />
//           <span className="text-[17px] font-bold text-[#005fb8]">Select Purchase Invoice to Return</span>
//         </div>
//         <button
//           className="px-3.5 py-1 text-xs rounded-[3px] cursor-pointer font-medium inline-flex items-center gap-1.5 h-[28px] border bg-white text-[#005fb8] border-blue-200 hover:bg-blue-50"
//           onClick={onSkip}
//         >
//           + Skip / Manual Return
//         </button>
//       </div>

//       {/* Filters */}
//       <div className="bg-white px-4 py-3 border-b border-gray-200 flex gap-4 items-end shrink-0">
//         <div>
//           <label className="block text-[11px] text-[#555] mb-0.5 font-semibold">From Date</label>
//           <input
//             type="date"
//             className="w-full border border-[#ccc] rounded-[3px] px-2 text-[13px] outline-none bg-white h-[26px] focus:border-[#005fb8] w-[128px]"
//             value={fromDate}
//             onChange={(e) => setFromDate(e.target.value)}
//           />
//         </div>
//         <div>
//           <label className="block text-[11px] text-[#555] mb-0.5 font-semibold">To Date</label>
//           <input
//             type="date"
//             className="w-full border border-[#ccc] rounded-[3px] px-2 text-[13px] outline-none bg-white h-[26px] focus:border-[#005fb8] w-[128px]"
//             value={toDate}
//             onChange={(e) => setToDate(e.target.value)}
//           />
//         </div>
//         <div className="flex-1 max-w-sm">
//           <label className="block text-[11px] text-[#555] mb-0.5 font-semibold">Search Ledger / Invoice No.</label>
//           <input
//             type="text"
//             className="w-full border border-[#ccc] rounded-[3px] px-2 text-[13px] outline-none bg-white h-[26px] focus:border-[#005fb8]"
//             placeholder="Search..."
//             value={search}
//             onChange={(e) => setSearch(e.target.value)}
//           />
//         </div>
//       </div>

//       {/* Table */}
//       <div className="flex-1 overflow-auto bg-gray-50">
//         {loading ? (
//           <div className="flex items-center justify-center h-32 text-[13px] text-gray-400">
//             Loading purchase invoices...
//           </div>
//         ) : (
//           <table className="w-full bg-white shadow-sm border-t border-gray-300" style={{ borderCollapse: 'collapse', whiteSpace: 'nowrap' }}>
//             <thead>
//               <tr className="bg-gray-100 border-b border-gray-300">
//                 <th className="px-4 py-2 text-left text-[12px] font-semibold border-r border-gray-200" style={{ width: 100 }}>Inward No.</th>
//                 <th className="px-3 py-2 text-left text-[12px] font-semibold border-r border-gray-200" style={{ width: 100 }}>Inv Date</th>
//                 <th className="px-3 py-2 text-left text-[12px] font-semibold border-r border-gray-200" style={{ width: 140 }}>Invoice No.</th>
//                 <th className="px-3 py-2 text-left text-[12px] font-semibold border-r border-gray-200">Ledger (Cr. Side)</th>
//                 <th className="px-3 py-2 text-right text-[12px] font-semibold border-r border-gray-200" style={{ width: 120 }}>Taxable Amt</th>
//                 <th className="px-3 py-2 text-right text-[12px] font-semibold border-r border-gray-200" style={{ width: 100 }}>Tax Amt</th>
//                 <th className="px-3 py-2 text-right text-[12px] font-semibold border-r border-gray-200" style={{ width: 130 }}>Final Amount</th>
//                 <th className="px-3 py-2 text-center text-[12px] font-semibold" style={{ width: 140 }}>Action</th>
//               </tr>
//             </thead>
//             <tbody>
//               {filtered.length === 0 ? (
//                 <tr>
//                   <td colSpan={8} className="px-4 py-6 text-center text-[13px] text-gray-400">
//                     No purchase invoices found.
//                   </td>
//                 </tr>
//               ) : (
//                 filtered.map((p) => (
//                   <tr key={p.id} className="border-b border-gray-100 hover:bg-blue-50 transition-colors">
//                     <td className="px-4 py-2 text-[12px] text-gray-500 border-r border-gray-100">{p.inwardNo || '—'}</td>
//                     <td className="px-3 py-2 text-[12px] text-gray-600 border-r border-gray-100">{p.transDate || '—'}</td>
//                     <td className="px-3 py-2 text-[12px] font-medium text-gray-800 border-r border-gray-100">{p.docNo || '—'}</td>
//                     <td className="px-3 py-2 text-[12px] font-medium text-[#005fb8] border-r border-gray-100">{p.crLedger?.name || '—'}</td>
//                     <td className="px-3 py-2 text-[12px] text-right text-gray-700 border-r border-gray-100">₹ {fmt(taxable(p))}</td>
//                     <td className="px-3 py-2 text-[12px] text-right text-gray-700 border-r border-gray-100">₹ {fmt(taxTotal(p))}</td>
//                     <td className="px-3 py-2 text-[12px] text-right font-bold text-gray-800 border-r border-gray-100">₹ {fmt(p.netAmount)}</td>
//                     <td className="px-3 py-2 text-center">
//                       <button
//                         className="px-3 py-1 text-[11px] rounded-[3px] cursor-pointer font-medium inline-flex items-center gap-1 h-[24px] bg-[#005fb8] text-white hover:bg-[#004a91] border-transparent"
//                         onClick={() => onSelect(p)}
//                       >
//                         Create Return →
//                       </button>
//                     </td>
//                   </tr>
//                 ))
//               )}
//             </tbody>
//           </table>
//         )}
//       </div>
//     </div>
//   )
// }


// ── Select Purchase Drawer (FIXED) ────────────────────────────────────────────
const SelectPurchaseDrawer = ({ onClose, onSelect, onSkip, companyId }) => {
  const [purchases, setPurchases]   = useState([])
  const [purchaseReturns, setPurchaseReturns] = useState([]) // NEW: Track existing returns
  const [loading, setLoading]       = useState(true)
  const [search, setSearch]         = useState('')
  const [fromDate, setFromDate]     = useState('')
  const [toDate, setToDate]         = useState('')

  useEffect(() => {
    if (!companyId) return
    const load = async () => {
      setLoading(true)
      try {
        // Fetch both purchases AND purchase returns
        const [purchasesData, returnsData] = await Promise.all([
          getPurchases(companyId, { transType: 'Purchase' }),
          getPurchaseReturns(companyId, { showDeleted: false }) // NEW: Fetch returns
        ])
        setPurchases(purchasesData)
        setPurchaseReturns(returnsData) // NEW: Store returns
      } catch {
        // silently fail
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [companyId])

  const fmt = (n) => Number(n || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })

  const filtered = useMemo(() => {
    // NEW: Create Set of inward numbers that already have returns
    const returnedInwardNos = new Set(
      purchaseReturns.map(ret => ret.inwardNo).filter(Boolean)
    )

    // Filter purchases to exclude those with existing returns
    let rows = purchases.filter((p) => 
      !p.isDeleted && !returnedInwardNos.has(p.inwardNo) // NEW: Exclude returned invoices
    )

    if (fromDate) rows = rows.filter((p) => p.transDate >= fromDate)
    if (toDate)   rows = rows.filter((p) => p.transDate <= toDate)
    if (search.trim()) {
      const s = search.toLowerCase()
      rows = rows.filter(
        (p) =>
          (p.docNo || '').toLowerCase().includes(s) ||
          (p.crLedger?.name || '').toLowerCase().includes(s) ||
          (p.inwardNo || '').toLowerCase().includes(s)
      )
    }
    return rows
  }, [purchases, purchaseReturns, search, fromDate, toDate]) // NEW: Added purchaseReturns dependency

  const taxable = (p) => {
    return (p.transItems || []).reduce((sum, it) => {
      const q = parseFloat(it.itemQty) || 0
      const r = parseFloat(it.itemRate) || 0
      return sum + q * r
    }, 0)
  }

  const taxTotal = (p) => {
    return (p.transItems || []).reduce((sum, it) => {
      return sum + (parseFloat(it.itemTaxAmt) || 0)
    }, 0)
  }

  return (
    <div className="absolute inset-0 z-40 flex flex-col" style={{ background: '#f0f2f5' }}>
      {/* Top bar */}
      <div className="px-4 py-2 bg-white border-b border-[#d1d1d1] flex items-center justify-between shrink-0 shadow-sm z-20">
        <div className="flex items-center gap-4">
          <button
            className="px-3 py-1 text-xs rounded-[3px] cursor-pointer font-medium inline-flex items-center gap-1.5 h-[28px] border bg-white text-[#333] border-[#ccc] hover:bg-[#f0f0f0]"
            onClick={onClose}
          >
            <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
            Back
          </button>
          <div className="h-5 w-px bg-gray-300" />
          <span className="text-[17px] font-bold text-[#005fb8]">Select Purchase Invoice to Return</span>
        </div>
        <button
          className="px-3.5 py-1 text-xs rounded-[3px] cursor-pointer font-medium inline-flex items-center gap-1.5 h-[28px] border bg-white text-[#005fb8] border-blue-200 hover:bg-blue-50"
          onClick={onSkip}
        >
          + Skip / Manual Return
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white px-4 py-3 border-b border-gray-200 flex gap-4 items-end shrink-0">
        <div>
          <label className="block text-[11px] text-[#555] mb-0.5 font-semibold">From Date</label>
          <input
            type="date"
            className="w-full border border-[#ccc] rounded-[3px] px-2 text-[13px] outline-none bg-white h-[26px] focus:border-[#005fb8] w-[128px]"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
          />
        </div>
        <div>
          <label className="block text-[11px] text-[#555] mb-0.5 font-semibold">To Date</label>
          <input
            type="date"
            className="w-full border border-[#ccc] rounded-[3px] px-2 text-[13px] outline-none bg-white h-[26px] focus:border-[#005fb8] w-[128px]"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
          />
        </div>
        <div className="flex-1 max-w-sm">
          <label className="block text-[11px] text-[#555] mb-0.5 font-semibold">Search Ledger / Invoice No.</label>
          <input
            type="text"
            className="w-full border border-[#ccc] rounded-[3px] px-2 text-[13px] outline-none bg-white h-[26px] focus:border-[#005fb8]"
            placeholder="Search..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {/* Table */}
      <div className="flex-1 overflow-auto bg-gray-50">
        {loading ? (
          <div className="flex items-center justify-center h-32 text-[13px] text-gray-400">
            Loading purchase invoices...
          </div>
        ) : (
          <table className="w-full bg-white shadow-sm border-t border-gray-300" style={{ borderCollapse: 'collapse', whiteSpace: 'nowrap' }}>
            <thead>
              <tr className="bg-gray-100 border-b border-gray-300">
                <th className="px-4 py-2 text-left text-[12px] font-semibold border-r border-gray-200" style={{ width: 100 }}>Inward No.</th>
                <th className="px-3 py-2 text-left text-[12px] font-semibold border-r border-gray-200" style={{ width: 100 }}>Inv Date</th>
                <th className="px-3 py-2 text-left text-[12px] font-semibold border-r border-gray-200" style={{ width: 140 }}>Invoice No.</th>
                <th className="px-3 py-2 text-left text-[12px] font-semibold border-r border-gray-200">Ledger (Cr. Side)</th>
                <th className="px-3 py-2 text-right text-[12px] font-semibold border-r border-gray-200" style={{ width: 120 }}>Taxable Amt</th>
                <th className="px-3 py-2 text-right text-[12px] font-semibold border-r border-gray-200" style={{ width: 100 }}>Tax Amt</th>
                <th className="px-3 py-2 text-right text-[12px] font-semibold border-r border-gray-200" style={{ width: 130 }}>Final Amount</th>
                <th className="px-3 py-2 text-center text-[12px] font-semibold" style={{ width: 140 }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-6 text-center text-[13px] text-gray-400">
                    {/* NEW: Better message when no invoices available */}
                    {purchases.filter(p => !p.isDeleted).length === 0 
                      ? 'No purchase invoices found.'
                      : 'All purchase invoices have returns created. No pending invoices to return.'
                    }
                  </td>
                </tr>
              ) : (
                filtered.map((p) => (
                  <tr key={p.id} className="border-b border-gray-100 hover:bg-blue-50 transition-colors">
                    <td className="px-4 py-2 text-[12px] text-gray-500 border-r border-gray-100">{p.inwardNo || '—'}</td>
                    <td className="px-3 py-2 text-[12px] text-gray-600 border-r border-gray-100">{p.transDate || '—'}</td>
                    <td className="px-3 py-2 text-[12px] font-medium text-gray-800 border-r border-gray-100">{p.docNo || '—'}</td>
                    <td className="px-3 py-2 text-[12px] font-medium text-[#005fb8] border-r border-gray-100">{p.crLedger?.name || '—'}</td>
                    <td className="px-3 py-2 text-[12px] text-right text-gray-700 border-r border-gray-100">₹ {fmt(taxable(p))}</td>
                    <td className="px-3 py-2 text-[12px] text-right text-gray-700 border-r border-gray-100">₹ {fmt(taxTotal(p))}</td>
                    <td className="px-3 py-2 text-[12px] text-right font-bold text-gray-800 border-r border-gray-100">₹ {fmt(p.netAmount)}</td>
                    <td className="px-3 py-2 text-center">
                      <button
                        className="px-3 py-1 text-[11px] rounded-[3px] cursor-pointer font-medium inline-flex items-center gap-1 h-[24px] bg-[#005fb8] text-white hover:bg-[#004a91] border-transparent"
                        onClick={() => onSelect(p)}
                      >
                        Create Return →
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}

// ── Main Component ────────────────────────────────────────────────────────────
const PurchaseReturn = () => {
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
  const [selectedPurchase, setSelectedPurchase]           = useState(null)
  const [permanentDeleteTarget, setPermanentDeleteTarget] = useState(null)

  // ── Fetch ───────────────────────────────────────────────────────────────────
  const fetchData = useCallback(async () => {
    if (!companyId) return
    setIsLoading(true)
    setError(null)
    try {
      const rows = await getPurchaseReturns(companyId, { showDeleted: isShowingDeleted })
      setData(rows.map(mapRecord))
    } catch (err) {
      setError(err.message || 'Failed to load purchase returns.')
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
          (r.docNo     || '').toLowerCase().includes(s) ||
          (r.ledger    || '').toLowerCase().includes(s) ||
          (r.origInvNo || '').toLowerCase().includes(s)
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
  const closePanel = () => { setMode(null); setSelectedRecord(null); setSelectedPurchase(null) }

  const handleSave = async () => {
    await fetchData()
    closePanel()
  }

  const handleConfirmDelete = async (id) => {
    try {
      await softDeletePurchaseReturn(id, 'Admin')
      await fetchData()
      closePanel()
    } catch (err) {
      alert(err.message || 'Delete failed.')
    }
  }

  const handleClearPermanently = async () => {
    if (!permanentDeleteTarget) return
    try {
      await permanentDeletePurchaseReturn(permanentDeleteTarget.id)
      await fetchData()
      setPermanentDeleteTarget(null)
    } catch (err) {
      alert(err.message || 'Permanent delete failed.')
    }
  }

  // ── Purchase invoice selected from SelectPurchaseDrawer ───────────────────
  const handlePurchaseSelect = (purchase) => {
    setSelectedPurchase(purchase)
    setMode('add')
  }

  // ── Skip — open blank add form ─────────────────────────────────────────────
  const handleSkipToManual = () => {
    setSelectedPurchase(null)
    setMode('add')
  }

  const fmt = (n) => Number(n).toLocaleString('en-IN', { minimumFractionDigits: 2 })
  const activeColumns = isShowingDeleted ? DELETED_COLUMNS : COLUMNS

  // ── Row render ────────────────────────────────────────────────────────────────
  const renderRow = (row) => (
    <tr key={row.id} className="hover:bg-[#f2f7fd] transition-colors">
      <td className="px-3 py-2 border-b border-r border-gray-200 text-[12px] text-gray-600">{row.transDate || '—'}</td>
      <td className="px-3 py-2 border-b border-r border-gray-200 text-[12px] font-medium text-gray-500">{row.origInvNo || '—'}</td>
      <td className="px-3 py-2 border-b border-r border-gray-200 text-[12px] font-medium text-[#005fb8]">{row.ledger || '—'}</td>
      <td className="px-3 py-2 border-b border-r border-gray-200 text-[12px] font-semibold text-red-600 text-right">
        - ₹ {fmt(row.netAmount || 0)}
      </td>
      <td className="px-3 py-2 border-b border-r border-gray-200 text-[12px] font-medium text-gray-800">{row.docNo || '—'}</td>

      {/* Status */}
      <td className="px-3 py-2 border-b border-r border-gray-200 text-center">
        {row.isDeleted ? (
          <span className="px-2 py-0.5 text-[10px] bg-red-100 text-red-700 border border-red-200 rounded-full font-semibold uppercase">Deleted</span>
        ) : (
          <span className="px-2 py-0.5 text-[10px] bg-green-100 text-green-700 border border-green-200 rounded-full font-semibold uppercase">Posted</span>
        )}
      </td>

      {/* View */}
      <td className="px-3 py-2 border-b border-r border-gray-200 text-center">
        <button
          className="p-1 rounded text-gray-500 hover:bg-gray-100 hover:text-[#005fb8] transition-colors"
          onClick={() => { setSelectedRecord(row); setMode('view') }}
          title="View"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
          </svg>
        </button>
      </td>

      {isShowingDeleted ? (
        <>
          <td className="px-3 py-2 border-b border-r border-gray-200 text-[12px] text-gray-500">{row.deletedBy || '—'}</td>
          <td className="px-3 py-2 border-b border-r border-gray-200 text-center">
            <button
              className="p-1 rounded text-red-600 hover:bg-red-100 transition-colors"
              onClick={() => setPermanentDeleteTarget(row)}
              title="Clear Permanently"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
            </button>
          </td>
        </>
      ) : (
        <>
          <td className="px-3 py-2 border-b border-r border-gray-200 text-center">
            <button
              className="p-1 rounded text-gray-500 hover:bg-gray-100 hover:text-[#005fb8] transition-colors"
              onClick={() => { setSelectedRecord(row); setMode('edit') }}
              title="Edit"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
              </svg>
            </button>
          </td>
          <td className="px-3 py-2 border-b border-r border-gray-200 text-center">
            <button
              className="p-1 rounded text-red-500 hover:bg-red-50 hover:text-red-700 transition-colors"
              onClick={() => { setSelectedRecord(row); setMode('delete') }}
              title="Delete"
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
    <div className="flex flex-col h-full overflow-hidden relative">
      <PageHeader
        title={isShowingDeleted ? 'Deleted Returns' : 'Purchase Return Master'}
        showAddButton={!isShowingDeleted}
        addButtonLabel="Add Return"
        onAdd={() => setMode('select')}
        isShowingDeleted={isShowingDeleted}
        onToggleDeleted={() => {
          setIsShowingDeleted((p) => !p)
          setSearchValue('')
          setFilters({})
        }}
        deletedToggleLabels={{ active: 'Active Returns', deleted: 'Deleted Returns' }}
        searchValue={searchValue}
        onSearchChange={setSearchValue}
        searchPlaceholder="Search Debit Note, Ledger..."
      />

      <DataGrid
        columns={activeColumns}
        data={filteredData}
        isLoading={isLoading}
        loadingText="Loading returns..."
        error={error}
        onRetry={fetchData}
        sortConfig={sortConfig}
        onSort={handleSort}
        filters={filters}
        onFilterChange={handleFilterChange}
        activeFilterBox={activeFilterBox}
        onToggleFilter={setActiveFilterBox}
        renderRow={renderRow}
        emptyMessage="No purchase returns found."
        emptyColSpan={activeColumns.length}
      />

      <PageFooter recordCount={filteredData.length} />

      {/* ── SELECT PURCHASE DRAWER ── */}
      {mode === 'select' && (
        <div className="absolute inset-0 z-30 flex flex-col" style={{ background: '#f0f2f5' }}>
          <SelectPurchaseDrawer
            companyId={companyId}
            onClose={closePanel}
            onSelect={handlePurchaseSelect}
            onSkip={handleSkipToManual}
          />
        </div>
      )}

      {/* ── ENTRY PANEL ── */}
      {(mode === 'add' || mode === 'edit' || mode === 'view') && (
        <div className="absolute inset-0 z-30 flex flex-col" style={{ background: '#f0f2f5' }}>
          {mode === 'add' && (
            <PurchaseReturnAdd
              onClose={closePanel}
              onSave={handleSave}
              selectedPurchase={selectedPurchase}
            />
          )}
          {mode === 'edit' && selectedRecord && (
            <PurchaseReturnUpdate record={selectedRecord} onClose={closePanel} onSave={handleSave} />
          )}
          {mode === 'view' && selectedRecord && (
            <PurchaseReturnView record={selectedRecord} onClose={closePanel} />
          )}
        </div>
      )}

      {/* ── DELETE OVERLAY ── */}
      {mode === 'delete' && selectedRecord && (
        <PurchaseReturnDelete
          record={selectedRecord}
          onClose={closePanel}
          onConfirm={handleConfirmDelete}
        />
      )}

      {/* ── PERMANENT DELETE CONFIRM MODAL ── */}
      <ConfirmModal
        isOpen={!!permanentDeleteTarget}
        title="Permanently Delete Return"
        message={
          permanentDeleteTarget
            ? `This will permanently remove Debit Note "${permanentDeleteTarget.docNo || '—'}" for "${permanentDeleteTarget.ledger || '—'}". This action cannot be undone.`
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

export default PurchaseReturn
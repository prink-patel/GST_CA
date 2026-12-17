import React, { useState, useEffect, useMemo, useCallback } from 'react'
import { useCompanyStore } from '../../store/companyStore'
import { getStockSummary, getItemStockLedger } from '../../services/stockApi'
import { getItemGroups } from '../../services/itemGroupApi'
import { toast, ToastContainer } from 'react-toastify'
import 'react-toastify/dist/ReactToastify.css'
import PageHeader from '../../components/common/PageHeader'
import SideDrawer from '../../components/common/SideDrawer'

const formatINR = (val) => {
  const num = parseFloat(val) || 0
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(num)
}

const formatQty = (val) => {
  const num = parseFloat(val) || 0
  return num.toLocaleString('en-IN', { maximumFractionDigits: 3 })
}

const StockSummary = () => {
  const { currentCompany } = useCompanyStore()

  const [stockData, setStockData] = useState({ items: [], stats: {} })
  const [groups, setGroups] = useState([])
  const [isLoading, setIsLoading] = useState(false)
  const [search, setSearch] = useState('')
  const [selectedGroup, setSelectedGroup] = useState('')
  const [statusFilter, setStatusFilter] = useState('ALL')

  // Stock Ledger Drawer State
  const [ledgerDrawer, setLedgerDrawer] = useState({
    isOpen: false,
    item: null,
    ledger: [],
    currentStock: 0,
    loading: false
  })

  const fetchStock = useCallback(async () => {
    if (!currentCompany?.id) return
    setIsLoading(true)
    try {
      const data = await getStockSummary(currentCompany.id, {
        search,
        groupId: selectedGroup
      })
      setStockData(data || { items: [], stats: {} })
    } catch (err) {
      toast.error(err.message || 'Failed to load stock summary.')
    } finally {
      setIsLoading(false)
    }
  }, [currentCompany?.id, search, selectedGroup])

  const fetchGroupsList = useCallback(async () => {
    if (!currentCompany?.id) return
    try {
      const data = await getItemGroups(currentCompany.id, { showDeleted: false })
      setGroups(data || [])
    } catch {
      // Ignore group load error
    }
  }, [currentCompany?.id])

  useEffect(() => {
    fetchStock()
    fetchGroupsList()
  }, [fetchStock, fetchGroupsList])

  const filteredItems = useMemo(() => {
    let items = stockData.items || []
    if (statusFilter !== 'ALL') {
      items = items.filter((it) => it.status === statusFilter)
    }
    return items
  }, [stockData.items, statusFilter])

  const handleOpenLedger = async (item) => {
    setLedgerDrawer({
      isOpen: true,
      item,
      ledger: [],
      currentStock: 0,
      loading: true
    })

    try {
      const res = await getItemStockLedger(item.id, { companyId: currentCompany?.id })
      setLedgerDrawer((prev) => ({
        ...prev,
        ledger: res.ledger || [],
        currentStock: res.currentStock || 0,
        loading: false
      }))
    } catch (err) {
      toast.error(err.message || 'Failed to load item stock ledger.')
      setLedgerDrawer((prev) => ({ ...prev, loading: false }))
    }
  }

  const handleExportCSV = () => {
    if (!filteredItems.length) {
      toast.warn('No stock records to export.')
      return
    }

    const headers = [
      'Item Name',
      'SKU',
      'Group',
      'HSN',
      'Unit',
      'Opening Qty',
      'Inward Qty',
      'Outward Qty',
      'Closing Stock',
      'Valuation Rate',
      'Stock Value',
      'Status'
    ]

    const rows = filteredItems.map((it) => [
      `"${it.name.replace(/"/g, '""')}"`,
      `"${it.sku || ''}"`,
      `"${it.groupName || ''}"`,
      `"${it.hsn || ''}"`,
      `"${it.uom || ''}"`,
      it.openingQty,
      it.inwardQty,
      it.outwardQty,
      it.closingQty,
      it.valuationRate,
      it.stockValue,
      `"${it.status}"`
    ])

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n')
    const encodedUri = encodeURI(csvContent)
    const link = document.createElement('a')
    link.setAttribute('href', encodedUri)
    link.setAttribute('download', `Stock_Summary_${new Date().toISOString().split('T')[0]}.csv`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    toast.success('Stock summary exported to CSV!')
  }

  const stats = stockData.stats || {}

  return (
    <div className="h-full flex flex-col bg-[#f0f2f5] overflow-hidden text-[13px]">
      <ToastContainer position="top-right" autoClose={3000} hideProgressBar theme="colored" />

      {/* HEADER */}
      <PageHeader
        title="Stock Management & Summary"
        subtitle="Real-time stock valuation, inward/outward movement tracking, and reorder alerts"
        actions={[
          {
            label: 'Export CSV',
            icon: 'download',
            onClick: handleExportCSV
          },
          {
            label: 'Refresh',
            icon: 'refresh',
            onClick: fetchStock,
            primary: true
          }
        ]}
      />

      {/* KPI METRIC CARDS */}
      <div className="grid grid-cols-5 gap-3 p-4 bg-white border-b border-gray-200 shrink-0">
        <div className="bg-blue-50/70 border border-blue-200 rounded p-2.5">
          <div className="text-[11px] font-semibold text-blue-800 uppercase tracking-wide">Total Stock Valuation</div>
          <div className="text-[18px] font-bold text-[#005fb8] mt-0.5">{formatINR(stats.totalValuation)}</div>
          <div className="text-[10px] text-blue-600 mt-0.5">Based on purchase / valuation rates</div>
        </div>

        <div className="bg-gray-50 border border-gray-200 rounded p-2.5">
          <div className="text-[11px] font-semibold text-gray-700 uppercase tracking-wide">Total Items Tracked</div>
          <div className="text-[18px] font-bold text-gray-800 mt-0.5">{stats.totalItems || 0}</div>
          <div className="text-[10px] text-gray-500 mt-0.5">Active inventory catalog</div>
        </div>

        <div
          onClick={() => setStatusFilter(statusFilter === 'In Stock' ? 'ALL' : 'In Stock')}
          className={`cursor-pointer border rounded p-2.5 transition-all ${
            statusFilter === 'In Stock' ? 'bg-green-100 border-green-400 ring-2 ring-green-300' : 'bg-green-50/70 border-green-200 hover:bg-green-100'
          }`}
        >
          <div className="text-[11px] font-semibold text-green-800 uppercase tracking-wide flex justify-between items-center">
            <span>In Stock</span>
            {statusFilter === 'In Stock' && <span className="text-[10px] font-bold">ACTIVE</span>}
          </div>
          <div className="text-[18px] font-bold text-green-700 mt-0.5">{stats.inStock || 0}</div>
          <div className="text-[10px] text-green-600 mt-0.5">Sufficient inventory level</div>
        </div>

        <div
          onClick={() => setStatusFilter(statusFilter === 'Low Stock' ? 'ALL' : 'Low Stock')}
          className={`cursor-pointer border rounded p-2.5 transition-all ${
            statusFilter === 'Low Stock' ? 'bg-amber-100 border-amber-400 ring-2 ring-amber-300' : 'bg-amber-50/70 border-amber-200 hover:bg-amber-100'
          }`}
        >
          <div className="text-[11px] font-semibold text-amber-800 uppercase tracking-wide flex justify-between items-center">
            <span>Low Stock</span>
            {statusFilter === 'Low Stock' && <span className="text-[10px] font-bold">ACTIVE</span>}
          </div>
          <div className="text-[18px] font-bold text-amber-700 mt-0.5">{stats.lowStock || 0}</div>
          <div className="text-[10px] text-amber-600 mt-0.5">Below reorder alert level</div>
        </div>

        <div
          onClick={() => setStatusFilter(statusFilter === 'Out of Stock' ? 'ALL' : 'Out of Stock')}
          className={`cursor-pointer border rounded p-2.5 transition-all ${
            statusFilter === 'Out of Stock' ? 'bg-red-100 border-red-400 ring-2 ring-red-300' : 'bg-red-50/70 border-red-200 hover:bg-red-100'
          }`}
        >
          <div className="text-[11px] font-semibold text-red-800 uppercase tracking-wide flex justify-between items-center">
            <span>Out of Stock</span>
            {statusFilter === 'Out of Stock' && <span className="text-[10px] font-bold">ACTIVE</span>}
          </div>
          <div className="text-[18px] font-bold text-red-700 mt-0.5">{stats.outOfStock || 0}</div>
          <div className="text-[10px] text-red-600 mt-0.5">0 or negative quantity</div>
        </div>
      </div>

      {/* FILTER CONTROLS */}
      <div className="px-4 py-2.5 bg-white border-b border-gray-200 flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-3 flex-1 max-w-xl">
          <input
            type="text"
            className="w-72 border border-gray-300 rounded-[3px] px-2.5 py-1 text-[13px] outline-none focus:border-[#005fb8]"
            placeholder="Search Item name, SKU, HSN..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          <select
            className="border border-gray-300 rounded-[3px] px-2.5 py-1 text-[13px] outline-none focus:border-[#005fb8] bg-white"
            value={selectedGroup}
            onChange={(e) => setSelectedGroup(e.target.value)}
          >
            <option value="">All Item Groups</option>
            {groups.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}
              </option>
            ))}
          </select>

          {statusFilter !== 'ALL' && (
            <button
              onClick={() => setStatusFilter('ALL')}
              className="text-xs text-[#005fb8] hover:underline flex items-center gap-1 font-medium"
            >
              Clear Filter: {statusFilter} ✕
            </button>
          )}
        </div>

        <div className="text-xs text-gray-500 font-medium">
          Showing <span className="text-gray-900 font-bold">{filteredItems.length}</span> items
        </div>
      </div>

      {/* STOCK DATA TABLE */}
      <div className="flex-1 p-4 overflow-auto">
        <div className="bg-white rounded border border-gray-200 shadow-sm overflow-hidden">
          <table className="w-full text-left border-collapse text-[12px]">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200 text-gray-600 font-semibold">
                <th className="py-2.5 px-3 w-10 text-center">#</th>
                <th className="py-2.5 px-3 min-w-[200px]">Item Description</th>
                <th className="py-2.5 px-3 w-28">Group</th>
                <th className="py-2.5 px-3 w-20 text-center">HSN</th>
                <th className="py-2.5 px-3 w-16 text-center">Unit</th>
                <th className="py-2.5 px-3 w-24 text-right">Opening</th>
                <th className="py-2.5 px-3 w-24 text-right text-green-700">Inward (+)</th>
                <th className="py-2.5 px-3 w-24 text-right text-red-600">Outward (-)</th>
                <th className="py-2.5 px-3 w-28 text-right font-bold text-gray-900 bg-gray-100/50">Closing Stock</th>
                <th className="py-2.5 px-3 w-24 text-right">Val. Rate</th>
                <th className="py-2.5 px-3 w-32 text-right">Stock Value</th>
                <th className="py-2.5 px-3 w-24 text-center">Status</th>
                <th className="py-2.5 px-3 w-24 text-center">Ledger</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {isLoading ? (
                <tr>
                  <td colSpan="13" className="py-12 text-center text-gray-500">
                    Calculating stock movements and valuation...
                  </td>
                </tr>
              ) : filteredItems.length === 0 ? (
                <tr>
                  <td colSpan="13" className="py-12 text-center text-gray-400">
                    No items found matching criteria.
                  </td>
                </tr>
              ) : (
                filteredItems.map((item, idx) => {
                  const isOut = item.closingQty <= 0
                  const isLow = !isOut && item.reorderLevel > 0 && item.closingQty <= item.reorderLevel

                  return (
                    <tr key={item.id} className="hover:bg-blue-50/40 transition-colors">
                      <td className="py-2 px-3 text-center text-gray-400">{idx + 1}</td>
                      <td className="py-2 px-3">
                        <div className="font-semibold text-gray-900">{item.name}</div>
                        {item.sku !== '—' && (
                          <div className="text-[10px] text-gray-400 font-mono">SKU: {item.sku}</div>
                        )}
                      </td>
                      <td className="py-2 px-3 text-gray-600">{item.groupName}</td>
                      <td className="py-2 px-3 text-center font-mono text-gray-500">{item.hsn}</td>
                      <td className="py-2 px-3 text-center font-bold text-[#005fb8]">{item.uom}</td>
                      <td className="py-2 px-3 text-right font-mono text-gray-600">{formatQty(item.openingQty)}</td>
                      <td className="py-2 px-3 text-right font-mono text-green-700 font-medium">
                        {item.inwardQty > 0 ? `+${formatQty(item.inwardQty)}` : '0'}
                      </td>
                      <td className="py-2 px-3 text-right font-mono text-red-600 font-medium">
                        {item.outwardQty > 0 ? `-${formatQty(item.outwardQty)}` : '0'}
                      </td>
                      <td
                        className={`py-2 px-3 text-right font-mono font-bold text-[13px] bg-gray-50/50 ${
                          isOut ? 'text-red-600' : isLow ? 'text-amber-600' : 'text-gray-900'
                        }`}
                      >
                        {formatQty(item.closingQty)}
                      </td>
                      <td className="py-2 px-3 text-right font-mono text-gray-600">₹{item.valuationRate.toFixed(2)}</td>
                      <td className="py-2 px-3 text-right font-mono font-semibold text-gray-900">
                        {formatINR(item.stockValue)}
                      </td>
                      <td className="py-2 px-3 text-center">
                        <span
                          className={`inline-block px-2 py-0.5 text-[10px] font-bold rounded uppercase ${
                            isOut
                              ? 'bg-red-100 text-red-800 border border-red-200'
                              : isLow
                              ? 'bg-amber-100 text-amber-800 border border-amber-200'
                              : 'bg-green-100 text-green-800 border border-green-200'
                          }`}
                        >
                          {item.status}
                        </span>
                      </td>
                      <td className="py-2 px-3 text-center">
                        <button
                          onClick={() => handleOpenLedger(item)}
                          className="px-2 py-1 bg-white hover:bg-[#005fb8] hover:text-white text-[#005fb8] border border-blue-300 rounded text-[11px] font-medium transition-colors"
                        >
                          Ledger
                        </button>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ITEM STOCK LEDGER SIDE DRAWER */}
      <SideDrawer
        isOpen={ledgerDrawer.isOpen}
        onClose={() => setLedgerDrawer((prev) => ({ ...prev, isOpen: false }))}
        title={`Stock Movement Ledger: ${ledgerDrawer.item?.name || ''}`}
        width="750px"
      >
        <div className="p-4 flex flex-col h-full overflow-hidden text-[13px]">
          {/* Item Meta Banner */}
          <div className="bg-gray-50 border border-gray-200 rounded p-3 mb-3 flex items-center justify-between shrink-0">
            <div>
              <div className="text-[14px] font-bold text-gray-900">{ledgerDrawer.item?.name}</div>
              <div className="text-[11px] text-gray-500 mt-0.5">
                Group: <span className="font-medium text-gray-800">{ledgerDrawer.item?.groupName}</span> | HSN:{' '}
                <span className="font-mono text-gray-800">{ledgerDrawer.item?.hsn}</span> | Unit:{' '}
                <span className="font-bold text-[#005fb8]">{ledgerDrawer.item?.uom}</span>
              </div>
            </div>
            <div className="text-right">
              <div className="text-[10px] uppercase font-bold text-gray-500">Current Stock Balance</div>
              <div className="text-[18px] font-bold text-[#005fb8]">
                {formatQty(ledgerDrawer.currentStock)} {ledgerDrawer.item?.uom}
              </div>
            </div>
          </div>

          {/* Ledger Table */}
          <div className="flex-1 overflow-auto border border-gray-200 rounded bg-white">
            <table className="w-full text-left border-collapse text-[12px]">
              <thead>
                <tr className="bg-gray-100/70 border-b border-gray-200 text-gray-600 font-semibold sticky top-0">
                  <th className="py-2 px-2.5">Date</th>
                  <th className="py-2 px-2.5">Type</th>
                  <th className="py-2 px-2.5">Doc / Inward #</th>
                  <th className="py-2 px-2.5">Party / Particulars</th>
                  <th className="py-2 px-2.5 text-right text-green-700">Inward (+)</th>
                  <th className="py-2 px-2.5 text-right text-red-600">Outward (-)</th>
                  <th className="py-2 px-2.5 text-right font-bold">Balance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {ledgerDrawer.loading ? (
                  <tr>
                    <td colSpan="7" className="py-10 text-center text-gray-500">
                      Loading ledger transactions...
                    </td>
                  </tr>
                ) : ledgerDrawer.ledger.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="py-10 text-center text-gray-400">
                      No transactions recorded for this item.
                    </td>
                  </tr>
                ) : (
                  ledgerDrawer.ledger.map((row, i) => (
                    <tr key={i} className="hover:bg-blue-50/30">
                      <td className="py-2 px-2.5 text-gray-600 whitespace-nowrap">{row.date || '—'}</td>
                      <td className="py-2 px-2.5">
                        <span
                          className={`inline-block px-1.5 py-0.5 rounded text-[10px] font-semibold uppercase ${
                            row.transType === 'Opening Stock'
                              ? 'bg-gray-100 text-gray-700'
                              : row.transType === 'Purchase' || row.transType === 'SalesReturn'
                              ? 'bg-green-100 text-green-800'
                              : 'bg-red-100 text-red-800'
                          }`}
                        >
                          {row.transType}
                        </span>
                      </td>
                      <td className="py-2 px-2.5 font-mono text-gray-700">{row.docNo}</td>
                      <td className="py-2 px-2.5 font-medium text-gray-900 truncate max-w-[150px]">{row.party}</td>
                      <td className="py-2 px-2.5 text-right font-mono text-green-700">
                        {row.inQty > 0 ? `+${formatQty(row.inQty)}` : '—'}
                      </td>
                      <td className="py-2 px-2.5 text-right font-mono text-red-600">
                        {row.outQty > 0 ? `-${formatQty(row.outQty)}` : '—'}
                      </td>
                      <td className="py-2 px-2.5 text-right font-mono font-bold text-gray-900 bg-gray-50/50">
                        {formatQty(row.balance)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="pt-3 flex justify-end">
            <button
              onClick={() => setLedgerDrawer((prev) => ({ ...prev, isOpen: false }))}
              className="px-4 py-1.5 bg-gray-200 hover:bg-gray-300 text-gray-800 rounded text-xs font-semibold"
            >
              Close Ledger
            </button>
          </div>
        </div>
      </SideDrawer>
    </div>
  )
}

export default StockSummary

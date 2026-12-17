import React, { useState, useMemo, useEffect, useRef } from 'react'
import { updateExpense } from '../../services/expenseApi'
import { toast } from 'react-toastify'

const GST_OPTIONS = [0, 5, 12, 18, 28]
const PMT_MODES = ['Cash', 'Bank Transfer', 'UPI', 'Credit Card']

const fmt = (n) => '₹ ' + Number(n || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })

const rowTotal = (row) => {
  const base = parseFloat(row.baseAmt) || 0
  return base + base * ((parseFloat(row.gst) || 0) / 100)
}

const ExpenseMasterUpdate = ({ record, companyId, ledgers = [], onClose, onSave }) => {
  const [voucherNo, setVoucherNo] = useState(record?.voucherNo || 'EXP-26001')
  const [voucherEditMode, setVoucherEditMode] = useState(false)
  const [voucherPrefix, setVoucherPrefix] = useState('EXP-')
  const [voucherSeq, setVoucherSeq] = useState('')

  const [expDate, setExpDate] = useState(() => {
    if (record?.date) {
      if (record.date.includes('-')) return record.date
      const [d, m, y] = record.date.split('/')
      if (y && m && d) return `${y}-${m}-${d}`
    }
    return new Date().toISOString().split('T')[0]
  })

  const [vendorSearch, setVendorSearch] = useState(record?.vendor || '')
  const [vendorLedgerId, setVendorLedgerId] = useState(record?.crLedgerId || null)
  const [vendorOpen, setVendorOpen] = useState(false)
  const [billNo, setBillNo] = useState(record?.billNo || '')
  const [remarks, setRemarks] = useState(record?.remarks || '')
  const [isSaving, setIsSaving] = useState(false)

  // Categorize ledgers
  const expenseLedgers = useMemo(() => {
    const filtered = ledgers.filter((l) =>
      l.group?.toLowerCase().includes('expense') ||
      l.group?.toLowerCase().includes('indirect') ||
      l.group?.toLowerCase().includes('direct')
    )
    if (filtered.length > 0) return filtered
    return ledgers.length > 0 ? ledgers : [{ id: 1, name: 'Office Maintenance' }, { id: 2, name: 'Marketing & Promotion' }]
  }, [ledgers])

  const vendorList = useMemo(() => {
    const parties = ledgers.filter((l) =>
      l.group?.toLowerCase().includes('creditor') ||
      l.group?.toLowerCase().includes('liability') ||
      l.group?.toLowerCase().includes('debtor')
    )
    return parties.length > 0 ? parties : ledgers
  }, [ledgers])

  const bankCashLedgers = useMemo(() => {
    const list = ledgers.filter((l) =>
      l.group?.toLowerCase().includes('bank') ||
      l.group?.toLowerCase().includes('cash')
    )
    return list.length > 0 ? list : [{ id: 1, name: 'Cash In Hand' }, { id: 2, name: 'Bank Account' }]
  }, [ledgers])

  const [expRows, setExpRows] = useState(() => {
    if (record?.items && record.items.length > 0) {
      return record.items.map((it) => ({
        id: it.id,
        ledger: it.itemName,
        particulars: it.itemRemark || '',
        baseAmt: String(it.itemRate || ''),
        gst: it.itemTaxrate || 0
      }))
    }
    return [
      {
        id: 1,
        ledger: record?.primaryLedger || expenseLedgers[0]?.name || 'General Expense',
        particulars: '',
        baseAmt: record ? String(record.totalAmt) : '',
        gst: 0
      }
    ]
  })

  const [pmtRows, setPmtRows] = useState(() => {
    if (record?.paymentModes && record.paymentModes.length > 0) {
      return record.paymentModes.map((pm) => ({
        id: pm.id,
        mode: pm.mode || 'Cash',
        amount: String(pm.amount || ''),
        refNo: pm.refNo || '',
        bankLedger: pm.bankName || 'Cash In Hand'
      }))
    }
    if (!record || record.paymentStatus === 'Unpaid / Payable') return []
    return [
      {
        id: 1,
        mode: record.paymentStatus === 'Paid - Cash' ? 'Cash' : 'Bank Transfer',
        amount: String(record.totalAmt),
        refNo: '',
        bankLedger: record.paymentStatus === 'Paid - Cash' ? 'Cash In Hand' : 'Bank Account'
      }
    ]
  })

  const vendorRef = useRef(null)

  const openVoucherEdit = () => {
    const idx = voucherNo.indexOf('-')
    if (idx > -1) {
      setVoucherPrefix(voucherNo.substring(0, idx + 1))
      setVoucherSeq(voucherNo.substring(idx + 1))
    }
    setVoucherEditMode(true)
  }

  const saveVoucherNo = () => {
    setVoucherNo(voucherPrefix + voucherSeq)
    setVoucherEditMode(false)
  }

  const addExpRow = () =>
    setExpRows((prev) => [
      ...prev,
      {
        id: Date.now() + Math.random(),
        ledger: expenseLedgers[0]?.name || 'General Expense',
        particulars: '',
        baseAmt: '',
        gst: 18
      }
    ])

  const removeExpRow = (id) => {
    setExpRows((prev) => {
      const next = prev.filter((r) => r.id !== id)
      return next.length ? next : [
        {
          id: Date.now(),
          ledger: expenseLedgers[0]?.name || 'General Expense',
          particulars: '',
          baseAmt: '',
          gst: 18
        }
      ]
    })
  }

  const updateExpRow = (id, field, value) => {
    setExpRows((prev) => prev.map((r) => (r.id === id ? { ...r, [field]: value } : r)))
  }

  const addPmtRow = () =>
    setPmtRows((prev) => [
      ...prev,
      {
        id: Date.now() + Math.random(),
        mode: 'Cash',
        amount: '',
        refNo: '',
        bankLedger: bankCashLedgers[0]?.name || 'Cash In Hand'
      }
    ])

  const removePmtRow = (id) => setPmtRows((prev) => prev.filter((r) => r.id !== id))

  const updatePmtRow = (id, field, value) => {
    setPmtRows((prev) =>
      prev.map((r) => {
        if (r.id !== id) return r
        const updated = { ...r, [field]: value }
        if (field === 'mode') {
          if (value === 'Cash') {
            const cashL = bankCashLedgers.find((b) => b.name.toLowerCase().includes('cash'))
            updated.bankLedger = cashL ? cashL.name : 'Cash In Hand'
            updated.refNo = ''
          } else {
            const bankL = bankCashLedgers.find((b) => b.name.toLowerCase().includes('bank'))
            updated.bankLedger = bankL ? bankL.name : bankCashLedgers[0]?.name
          }
        }
        return updated
      })
    )
  }

  const totals = useMemo(() => {
    const totalExpense = expRows.reduce((s, r) => s + rowTotal(r), 0)
    const totalPaid = pmtRows.reduce((s, r) => s + (parseFloat(r.amount) || 0), 0)
    const balance = totalExpense - totalPaid
    return { totalExpense, totalPaid, balance }
  }, [expRows, pmtRows])

  const handlePayFull = () => {
    const unpaid = Math.max(0, totals.totalExpense - totals.totalPaid)
    if (unpaid <= 0) return
    setPmtRows((prev) => [
      ...prev,
      {
        id: Date.now() + Math.random(),
        mode: 'Bank Transfer',
        amount: unpaid.toFixed(2),
        refNo: '',
        bankLedger: bankCashLedgers[0]?.name || 'Bank Account'
      }
    ])
  }

  const statusBlock = useMemo(() => {
    const { totalExpense, totalPaid, balance } = totals
    if (totalExpense <= 0) return { label: 'Empty Voucher', amt: '₹ 0.00', cls: 'bg-gray-100 text-gray-500 border-gray-300' }
    if (totalPaid <= 0) return { label: 'Fully Payable', amt: fmt(totalExpense), cls: 'bg-amber-100 text-amber-800 border-amber-300' }
    if (balance <= 0.01) return { label: 'Fully Settled', amt: fmt(totalPaid), cls: 'bg-emerald-100 text-emerald-800 border-emerald-300' }
    return { label: 'Partial Settled', amt: `Bal: ${fmt(balance)}`, cls: 'bg-purple-100 text-purple-800 border-purple-300' }
  }, [totals])

  const filteredVendors = useMemo(() => {
    if (!vendorSearch.trim()) return vendorList.slice(0, 10)
    return vendorList.filter((v) => v.name.toLowerCase().includes(vendorSearch.toLowerCase()))
  }, [vendorList, vendorSearch])

  const handleUpdateExpense = async () => {
    if (totals.totalExpense <= 0) {
      toast.warn('Please enter at least one expense row with an amount.')
      return
    }

    setIsSaving(true)
    try {
      const primaryExpense = expRows[0]
      const payload = {
        docNo: voucherNo,
        transDate: expDate,
        drLedgerId: primaryExpense?.ledgerId || null,
        crLedgerId: vendorLedgerId || null,
        inwardNo: billNo || null,
        transRemark: remarks || null,
        netAmount: totals.totalExpense,
        paymentModes: pmtRows.map((pm) => ({
          mode: pm.mode,
          amount: parseFloat(pm.amount) || 0,
          refNo: pm.refNo,
          bankLedger: pm.bankLedger
        })),
        expRows: expRows.map((r) => ({
          ledger: r.ledger,
          particulars: r.particulars,
          baseAmt: parseFloat(r.baseAmt) || 0,
          gst: parseFloat(r.gst) || 0
        }))
      }

      await updateExpense(record.id, payload)
      toast.success('Expense updated successfully!')
      onSave()
    } catch (err) {
      toast.error(err.message || 'Failed to update expense.')
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <div className="flex flex-col h-full bg-[#f0f2f5]">
      {/* Header Bar */}
      <div className="px-4 py-2 bg-white border-b border-gray-200 flex items-center justify-between shrink-0 shadow-sm">
        <div className="flex items-center gap-3">
          <span className="text-[17px] font-bold text-yellow-600">Update Expense Voucher</span>
          <span className="px-2 py-0.5 text-[11px] bg-yellow-50 border border-yellow-200 text-yellow-700 rounded font-semibold">
            Edit Mode
          </span>
        </div>

        {/* Voucher Badge */}
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-bold text-[#005fb8] uppercase tracking-wide">VOUCHER NO</span>
          {!voucherEditMode ? (
            <div className="flex items-center gap-1.5">
              <span className="px-3 h-[26px] flex items-center border border-[#005fb8] rounded-[3px] text-[14px] font-extrabold font-mono bg-blue-50 text-blue-800">
                {voucherNo}
              </span>
              <button
                type="button"
                onClick={openVoucherEdit}
                className="text-[11px] text-[#005fb8] hover:underline font-semibold"
              >
                Edit
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <div className="flex items-center h-[26px] border border-blue-400 rounded overflow-hidden bg-white shadow-sm">
                <input
                  type="text"
                  value={voucherPrefix}
                  onChange={(e) => setVoucherPrefix(e.target.value)}
                  className="w-16 bg-blue-50 border-r border-blue-300 text-[13px] font-mono font-bold text-[#005fb8] outline-none px-1 h-full"
                />
                <input
                  type="text"
                  value={voucherSeq}
                  onChange={(e) => setVoucherSeq(e.target.value)}
                  className="w-20 text-[14px] font-mono font-extrabold text-gray-800 outline-none px-2 h-full"
                  placeholder="0000"
                  autoFocus
                />
                <button
                  type="button"
                  onClick={saveVoucherNo}
                  className="bg-blue-100 hover:bg-[#005fb8] hover:text-white text-[#005fb8] px-2 h-full flex items-center border-l border-blue-300 transition-colors"
                >
                  ✓
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-hidden flex flex-col">
        {/* Top Form Strip */}
        <div className="bg-white px-4 py-3 border-b border-gray-200 shrink-0 flex gap-4">
          <div className="w-[14%]">
            <label className="block text-[11px] font-semibold text-[#005fb8] mb-1">Expense Date *</label>
            <input
              type="date"
              value={expDate}
              onChange={(e) => setExpDate(e.target.value)}
              className="w-full h-[26px] border border-gray-300 rounded-[3px] px-2 text-[13px] outline-none focus:border-[#005fb8] bg-white"
            />
          </div>

          <div className="w-[30%] relative" ref={vendorRef}>
            <label className="block text-[11px] font-semibold text-gray-700 mb-1">
              Paid To / Vendor / Beneficiary
            </label>
            <input
              type="text"
              placeholder="Search or select vendor..."
              value={vendorSearch}
              onChange={(e) => {
                setVendorSearch(e.target.value)
                setVendorOpen(true)
              }}
              onFocus={() => setVendorOpen(true)}
              className="w-full h-[26px] border border-gray-300 rounded-[3px] px-2 text-[13px] outline-none focus:border-[#005fb8] bg-white"
            />
            {vendorOpen && (
              <div className="absolute left-0 right-0 top-full mt-1 bg-white border border-gray-300 rounded shadow-lg z-50 max-h-48 overflow-y-auto">
                {filteredVendors.map((v) => (
                  <div
                    key={v.id}
                    className="px-3 py-1.5 hover:bg-blue-50 cursor-pointer text-[12px] flex justify-between"
                    onMouseDown={() => {
                      setVendorSearch(v.name)
                      setVendorLedgerId(v.id)
                      setVendorOpen(false)
                    }}
                  >
                    <span className="font-medium text-gray-800">{v.name}</span>
                    <span className="text-[10px] text-gray-400">{v.group}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="w-[18%]">
            <label className="block text-[11px] font-semibold text-gray-700 mb-1">
              Vendor Bill / Ref. No.
            </label>
            <input
              type="text"
              placeholder="e.g. INV-9981"
              value={billNo}
              onChange={(e) => setBillNo(e.target.value)}
              className="w-full h-[26px] border border-gray-300 rounded-[3px] px-2 text-[13px] outline-none focus:border-[#005fb8] bg-white"
            />
          </div>

          <div className="flex-1">
            <label className="block text-[11px] font-semibold text-gray-700 mb-1">Remarks / Note</label>
            <input
              type="text"
              placeholder="Internal memo / reference note"
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              className="w-full h-[26px] border border-gray-300 rounded-[3px] px-2 text-[13px] outline-none focus:border-[#005fb8] bg-white"
            />
          </div>
        </div>

        {/* 2 Grid Sections */}
        <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-4">
          {/* SECTION 1: EXPENSE PARTICULARS */}
          <div className="bg-white border border-gray-200 rounded shadow-sm overflow-hidden flex flex-col">
            <div className="px-4 py-2 bg-[#f8f9fa] border-b border-gray-200 flex justify-between items-center">
              <span className="text-[13px] font-bold text-gray-800">1. Expense Particulars & Classification</span>
              <button
                type="button"
                onClick={addExpRow}
                className="h-[22px] px-2.5 text-[11px] bg-blue-50 border border-blue-200 text-[#005fb8] font-bold rounded hover:bg-blue-100 transition-colors"
              >
                + Add Expense Line
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-[12px]">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-200 text-gray-600 font-semibold">
                    <th className="py-2 px-3 w-10 text-center">#</th>
                    <th className="py-2 px-3 min-w-[200px]">Expense Ledger Category *</th>
                    <th className="py-2 px-3 min-w-[200px]">Item / Description Particulars</th>
                    <th className="py-2 px-3 w-28 text-right">Taxable Amt (₹) *</th>
                    <th className="py-2 px-3 w-24 text-center">GST Rate</th>
                    <th className="py-2 px-3 w-32 text-right">Total (Inc. Tax)</th>
                    <th className="py-2 px-3 w-12 text-center">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {expRows.map((row, idx) => {
                    const total = rowTotal(row)
                    return (
                      <tr key={row.id} className="hover:bg-blue-50/20">
                        <td className="py-1.5 px-3 text-center text-gray-400 font-medium">{idx + 1}</td>
                        <td className="py-1.5 px-3">
                          <select
                            value={row.ledger}
                            onChange={(e) => updateExpRow(row.id, 'ledger', e.target.value)}
                            className="w-full h-[26px] border border-gray-300 rounded px-1.5 text-[12px] font-medium text-gray-800 outline-none focus:border-[#005fb8] bg-white"
                          >
                            {expenseLedgers.map((l) => (
                              <option key={l.id} value={l.name}>
                                {l.name}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="py-1.5 px-3">
                          <input
                            type="text"
                            placeholder="Description / details..."
                            value={row.particulars}
                            onChange={(e) => updateExpRow(row.id, 'particulars', e.target.value)}
                            className="w-full h-[26px] border border-gray-300 rounded px-2 text-[12px] outline-none focus:border-[#005fb8]"
                          />
                        </td>
                        <td className="py-1.5 px-3 text-right">
                          <input
                            type="number"
                            placeholder="0.00"
                            value={row.baseAmt}
                            onChange={(e) => updateExpRow(row.id, 'baseAmt', e.target.value)}
                            className="w-full h-[26px] border border-gray-300 rounded px-2 text-[12px] font-bold text-right outline-none focus:border-[#005fb8]"
                          />
                        </td>
                        <td className="py-1.5 px-3 text-center">
                          <select
                            value={row.gst}
                            onChange={(e) => updateExpRow(row.id, 'gst', e.target.value)}
                            className="w-full h-[26px] border border-gray-300 rounded px-1 text-[12px] text-center outline-none focus:border-[#005fb8] bg-white"
                          >
                            {GST_OPTIONS.map((g) => (
                              <option key={g} value={g}>
                                {g}% GST
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="py-1.5 px-3 text-right font-bold text-[#005fb8]">
                          {fmt(total)}
                        </td>
                        <td className="py-1.5 px-3 text-center">
                          <button
                            type="button"
                            onClick={() => removeExpRow(row.id)}
                            className="text-gray-400 hover:text-red-500 text-xs px-1"
                            title="Remove Line"
                          >
                            ✕
                          </button>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* SECTION 2: PAYMENT / SETTLEMENT DETAILS */}
          <div className="bg-white border border-gray-200 rounded shadow-sm overflow-hidden flex flex-col">
            <div className="px-4 py-2 bg-[#f8f9fa] border-b border-gray-200 flex justify-between items-center">
              <div>
                <span className="text-[13px] font-bold text-gray-800">2. Payment & Settlement (Paid Out)</span>
                <span className="text-[11px] text-gray-500 ml-2">
                  (Leave blank if unpaid / credit payable)
                </span>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={handlePayFull}
                  className="h-[22px] px-2.5 text-[11px] bg-emerald-50 border border-emerald-200 text-emerald-700 font-bold rounded hover:bg-emerald-100 transition-colors"
                >
                  Pay Full in 1-Click
                </button>
                <button
                  type="button"
                  onClick={addPmtRow}
                  className="h-[22px] px-2.5 text-[11px] bg-blue-50 border border-blue-200 text-[#005fb8] font-bold rounded hover:bg-blue-100 transition-colors"
                >
                  + Add Payment Line
                </button>
              </div>
            </div>

            {pmtRows.length === 0 ? (
              <div className="py-4 text-center text-gray-400 text-xs italic">
                No immediate payment recorded — voucher will be booked as Unpaid / Payable.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-[12px]">
                  <thead>
                    <tr className="bg-gray-50 border-b border-gray-200 text-gray-600 font-semibold">
                      <th className="py-2 px-3 w-10 text-center">#</th>
                      <th className="py-2 px-3 w-36">Payment Mode</th>
                      <th className="py-2 px-3 min-w-[200px]">Paid From (Cash / Bank Ledger)</th>
                      <th className="py-2 px-3 w-36">Ref. / UTR / Cheque #</th>
                      <th className="py-2 px-3 w-36 text-right">Amount Paid (₹)</th>
                      <th className="py-2 px-3 w-12 text-center">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {pmtRows.map((pm, idx) => (
                      <tr key={pm.id} className="hover:bg-blue-50/20">
                        <td className="py-1.5 px-3 text-center text-gray-400 font-medium">{idx + 1}</td>
                        <td className="py-1.5 px-3">
                          <select
                            value={pm.mode}
                            onChange={(e) => updatePmtRow(pm.id, 'mode', e.target.value)}
                            className="w-full h-[26px] border border-gray-300 rounded px-1.5 text-[12px] font-medium text-gray-800 outline-none focus:border-[#005fb8] bg-white"
                          >
                            {PMT_MODES.map((m) => (
                              <option key={m} value={m}>
                                {m}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="py-1.5 px-3">
                          <select
                            value={pm.bankLedger}
                            onChange={(e) => updatePmtRow(pm.id, 'bankLedger', e.target.value)}
                            className="w-full h-[26px] border border-gray-300 rounded px-1.5 text-[12px] font-medium text-gray-800 outline-none focus:border-[#005fb8] bg-white"
                          >
                            {bankCashLedgers.map((b) => (
                              <option key={b.id} value={b.name}>
                                {b.name}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="py-1.5 px-3">
                          <input
                            type="text"
                            placeholder="Optional ref #"
                            value={pm.refNo}
                            onChange={(e) => updatePmtRow(pm.id, 'refNo', e.target.value)}
                            className="w-full h-[26px] border border-gray-300 rounded px-2 text-[12px] outline-none focus:border-[#005fb8]"
                          />
                        </td>
                        <td className="py-1.5 px-3 text-right">
                          <input
                            type="number"
                            placeholder="0.00"
                            value={pm.amount}
                            onChange={(e) => updatePmtRow(pm.id, 'amount', e.target.value)}
                            className="w-full h-[26px] border border-gray-300 rounded px-2 text-[12px] font-bold text-right outline-none focus:border-[#005fb8] text-green-700"
                          />
                        </td>
                        <td className="py-1.5 px-3 text-center">
                          <button
                            type="button"
                            onClick={() => removePmtRow(pm.id)}
                            className="text-gray-400 hover:text-red-500 text-xs px-1"
                            title="Remove Line"
                          >
                            ✕
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="bg-white border-t border-gray-300 shrink-0 flex h-[72px]">
          {/* Left - Status */}
          <div className="w-1/2 p-3 border-r border-gray-200 flex flex-col justify-center">
            <div className="flex justify-between items-center text-[13px]">
              <span className="text-gray-600 font-medium">Accounting Status:</span>
              <div
                className={`px-3 py-1 rounded border font-bold flex items-center gap-2 text-[12px] transition-colors ${statusBlock.cls}`}
              >
                <span>{statusBlock.label}</span>
                <span>{statusBlock.amt}</span>
              </div>
            </div>
          </div>

          {/* Right - Totals + Actions */}
          <div className="w-1/2 px-4 py-2 bg-gray-50 flex items-center justify-between">
            <div className="flex flex-col gap-1">
              <div className="flex items-center gap-2 text-[12px] text-gray-600">
                <span>Total Expense (Inc. Tax):</span>
                <span className="font-bold text-[#005fb8] w-28 text-right text-[14px]">
                  {fmt(totals.totalExpense)}
                </span>
              </div>
              <div className="flex items-center gap-2 text-[12px] text-gray-600">
                <span>Total Amount Paid:</span>
                <span className="font-bold text-green-700 w-28 text-right">{fmt(totals.totalPaid)}</span>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onClose}
                className="h-[28px] px-4 text-[12px] font-semibold text-gray-600 bg-white border border-gray-300 rounded-[3px] hover:bg-gray-100 shadow-sm transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isSaving}
                onClick={handleUpdateExpense}
                className="h-[28px] px-6 text-[12px] font-semibold text-white bg-yellow-600 hover:bg-yellow-700 rounded-[3px] shadow-sm transition-colors disabled:opacity-50"
              >
                {isSaving ? 'Updating...' : 'Update (F2)'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default ExpenseMasterUpdate
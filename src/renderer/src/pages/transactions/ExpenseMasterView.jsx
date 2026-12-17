import React, { useEffect } from 'react'

const STATUS_BADGE = {
  'Paid - Bank': 'bg-emerald-50 text-emerald-700 border-emerald-200',
  'Paid - Cash': 'bg-purple-50 text-purple-700 border-purple-200',
  'Unpaid / Payable': 'bg-amber-50 text-amber-700 border-amber-200',
}

const fmt = (n) => '₹ ' + Number(n || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })

const ExpenseMasterView = ({ record, onClose }) => {

  useEffect(() => {
    const handler = (e) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [onClose])

  if (!record) return null

  const expRows = record.items && record.items.length > 0
    ? record.items.map((it, idx) => ({
        id: it.id || idx,
        ledger: it.itemName || record.primaryLedger,
        particulars: it.itemRemark || '—',
        baseAmt: it.itemRate || record.totalAmt,
        gst: it.itemTaxrate || 0,
        total: it.itemTotal || record.totalAmt,
      }))
    : [
        {
          id: 1,
          ledger: record.primaryLedger,
          particulars: '—',
          baseAmt: record.totalAmt,
          gst: 0,
          total: record.totalAmt,
        }
      ]

  const pmtRows = record.paymentModes && record.paymentModes.length > 0
    ? record.paymentModes.map((pm, idx) => ({
        id: pm.id || idx,
        mode: pm.mode,
        amount: pm.amount,
        refNo: pm.refNo || '—',
        bankLedger: pm.bankName || 'Cash In Hand',
      }))
    : (record.paymentStatus !== 'Unpaid / Payable'
        ? [{
            id: 1,
            mode: record.paymentStatus === 'Paid - Cash' ? 'Cash' : 'Bank Transfer',
            amount: record.totalAmt,
            refNo: '—',
            bankLedger: record.paymentStatus === 'Paid - Cash' ? 'Cash In Hand' : 'Bank Account',
          }]
        : [])

  return (
    <div className="flex flex-col h-full bg-[#f0f2f5]">

      {/* Header */}
      <div className="px-4 py-2 bg-white border-b border-gray-200 flex items-center justify-between shrink-0 shadow-sm">
        <div className="flex items-center gap-3">
          <span className="text-[17px] font-bold text-[#005fb8]">View Expense</span>
          <span className="px-2 py-0.5 text-[11px] bg-blue-50 border border-blue-200 text-blue-700 rounded font-semibold">
            Read Only
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-bold text-[#005fb8] uppercase tracking-wide">VOUCHER NO</span>
          <span className="px-3 h-[26px] flex items-center border border-[#005fb8] rounded-[3px] text-[14px] font-extrabold font-mono bg-blue-50 text-blue-800">
            {record.voucherNo}
          </span>
        </div>
      </div>

      {/* Body */}
      <div className="flex-1 overflow-hidden flex flex-col">

        {/* Info Strip */}
        <div className="bg-white px-4 py-3 border-b border-gray-200 shrink-0 flex flex-wrap gap-6 items-start">

          <div className="flex flex-col gap-0.5">
            <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wide">Expense Date</span>
            <span className="text-[13px] font-medium text-gray-800">{record.date || '—'}</span>
          </div>

          <div className="flex flex-col gap-0.5">
            <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wide">Paid To / Vendor</span>
            <span className="text-[13px] font-medium text-gray-800">{record.vendor || <span className="text-gray-400 italic text-[12px]">—</span>}</span>
          </div>

          <div className="flex flex-col gap-0.5">
            <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wide">Payment Status</span>
            <span className={`px-2 py-0.5 text-[10px] border rounded-full font-bold uppercase tracking-wide w-fit ${STATUS_BADGE[record.paymentStatus] || 'bg-gray-100 text-gray-600'}`}>
              {record.paymentStatus}
            </span>
          </div>

          <div className="flex flex-col gap-0.5">
            <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wide">Total Amount</span>
            <span className="text-[14px] font-extrabold text-[#005fb8]">{fmt(record.totalAmt)}</span>
          </div>

          <div className="flex flex-col gap-0.5">
            <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wide">Vendor Bill / Ref No.</span>
            <span className="text-[13px] font-medium text-gray-700">{record.billNo || '—'}</span>
          </div>

          <div className="flex flex-col gap-0.5">
            <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wide">Internal Remarks</span>
            <span className="text-[13px] font-medium text-gray-700">{record.remarks || '—'}</span>
          </div>

        </div>

        {/* Grids */}
        <div className="flex-1 overflow-y-auto p-3 flex flex-col gap-4">

          {/* 1. Expense Details Grid */}
          <div className="bg-white border border-gray-300 rounded shadow-sm flex flex-col shrink-0">
            <div className="bg-[#f0f2f5] px-3 py-1.5 border-b border-gray-300 flex items-center gap-2 rounded-t">
              <svg className="w-4 h-4 text-[#005fb8]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" />
              </svg>
              <span className="font-semibold text-[13px] text-gray-800">1. Expense Details / Ledgers</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse whitespace-nowrap">
                <thead>
                  <tr className="bg-[#f0f0f0]">
                    <th className="text-center text-xs font-semibold text-gray-700 px-2 py-1.5 border-b border-r border-gray-300 w-10">#</th>
                    <th className="text-left text-xs font-semibold text-gray-700 px-3 py-1.5 border-b border-r border-gray-300 w-56">Expense Ledger / Head</th>
                    <th className="text-left text-xs font-semibold text-gray-700 px-3 py-1.5 border-b border-r border-gray-300 min-w-[200px]">Particulars / Item Description</th>
                    <th className="text-right text-xs font-semibold text-gray-700 px-3 py-1.5 border-b border-r border-gray-300 w-32">Amount (Base)</th>
                    <th className="text-center text-xs font-semibold text-gray-700 px-3 py-1.5 border-b border-r border-gray-300 w-20">GST %</th>
                    <th className="text-right text-xs font-semibold text-[#005fb8] px-3 py-1.5 border-b border-gray-300 w-32 bg-blue-50">Total Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {expRows.map((row, idx) => (
                    <tr key={row.id} className={`border-b border-gray-200 ${idx % 2 === 0 ? 'bg-white' : 'bg-gray-50'}`}>
                      <td className="text-center text-[11px] font-bold text-gray-400 px-2 py-2 border-r border-gray-200">{idx + 1}</td>
                      <td className="px-3 py-2 border-r border-gray-200 text-[12px] font-medium text-gray-800">{row.ledger}</td>
                      <td className="px-3 py-2 border-r border-gray-200 text-[12px] text-gray-600">{row.particulars}</td>
                      <td className="px-3 py-2 border-r border-gray-200 text-[12px] text-right font-semibold text-gray-700">{Number(row.baseAmt).toFixed(2)}</td>
                      <td className="px-3 py-2 border-r border-gray-200 text-[12px] text-center text-gray-600">{row.gst}%</td>
                      <td className="px-3 py-2 border-gray-200 text-[12px] text-right font-bold text-[#005fb8] bg-blue-50/50">{Number(row.total).toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* 2. Payment Details Grid */}
          <div className="bg-white border border-gray-300 rounded shadow-sm flex flex-col shrink-0">
            <div className="bg-[#f0f2f5] px-3 py-1.5 border-b border-gray-300 flex items-center gap-2 rounded-t">
              <svg className="w-4 h-4 text-green-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <span className="font-semibold text-[13px] text-gray-800">2. Payment Details</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse whitespace-nowrap">
                <thead>
                  <tr className="bg-[#f0f0f0]">
                    <th className="text-center text-xs font-semibold text-gray-700 px-2 py-1.5 border-b border-r border-gray-300 w-10">#</th>
                    <th className="text-left text-xs font-semibold text-gray-700 px-3 py-1.5 border-b border-r border-gray-300 w-44">Payment Mode</th>
                    <th className="text-right text-xs font-semibold text-green-800 px-3 py-1.5 border-b border-r border-gray-300 w-36 bg-green-50">Amount Paid</th>
                    <th className="text-left text-xs font-semibold text-gray-700 px-3 py-1.5 border-b border-r border-gray-300 w-44">Ref / UPI No.</th>
                    <th className="text-left text-xs font-semibold text-gray-700 px-3 py-1.5 border-b border-gray-300 min-w-[180px]">Bank Account / Cash Ledger</th>
                  </tr>
                </thead>
                <tbody>
                  {pmtRows.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-4 text-center text-[12px] text-amber-600 font-medium">
                        No payment issued — recorded as Unpaid / Payable.
                      </td>
                    </tr>
                  ) : (
                    pmtRows.map((row, idx) => (
                      <tr key={row.id} className={`border-b border-gray-200 ${idx % 2 === 0 ? 'bg-white' : 'bg-gray-50'}`}>
                        <td className="text-center text-[11px] font-bold text-gray-400 px-2 py-2 border-r border-gray-200">{idx + 1}</td>
                        <td className="px-3 py-2 border-r border-gray-200 text-[12px] font-medium text-green-700">{row.mode}</td>
                        <td className="px-3 py-2 border-r border-gray-200 text-[12px] text-right font-bold text-green-700 bg-green-50/30">{fmt(row.amount)}</td>
                        <td className="px-3 py-2 border-r border-gray-200 text-[12px] text-gray-600 uppercase">{row.refNo}</td>
                        <td className="px-3 py-2 border-gray-200 text-[12px] text-gray-600">{row.bankLedger}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

        </div>{/* end grids */}

        {/* Bottom Bar */}
        <div className="bg-white border-t border-gray-300 shrink-0 flex h-[72px]">
          <div className="w-1/2 p-3 border-r border-gray-200 flex flex-col justify-center">
            <div className="flex justify-between items-center text-[13px]">
              <span className="text-gray-600 font-medium">Payment Status:</span>
              <span className={`px-3 py-1 rounded border font-bold text-[12px] w-fit ${STATUS_BADGE[record.paymentStatus] || 'bg-gray-100 text-gray-600'}`}>
                {record.paymentStatus}
              </span>
            </div>
          </div>
          <div className="w-1/2 px-4 py-2 bg-gray-50 flex items-center justify-between">
            <div className="flex flex-col gap-1">
              <div className="flex items-center gap-2 text-[12px] text-gray-600">
                <span>Total Expense Amount:</span>
                <span className="font-bold text-[#005fb8] w-28 text-right text-[14px]">{fmt(record.totalAmt)}</span>
              </div>
              <div className="flex items-center gap-2 text-[12px] text-gray-600">
                <span>Total Amount Paid:</span>
                <span className="font-bold text-green-700 w-28 text-right">
                  {record.paymentStatus === 'Unpaid / Payable' ? '₹ 0.00' : fmt(record.totalAmt)}
                </span>
              </div>
            </div>
            <button
              onClick={onClose}
              className="h-[28px] px-6 text-[12px] font-semibold text-white bg-[#005fb8] hover:bg-[#004a91] rounded-[3px] shadow-sm transition-colors"
            >
              Close
            </button>
          </div>
        </div>

      </div>{/* end body */}
    </div>
  )
}

export default ExpenseMasterView
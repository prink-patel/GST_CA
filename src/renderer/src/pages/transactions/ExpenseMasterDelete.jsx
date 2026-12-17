import React, { useEffect } from 'react'
import DeleteConfirmSection from '../../components/common/DeleteConfirmSection'

const STATUS_BADGE = {
  'Paid - Bank': 'bg-emerald-50 text-emerald-700 border-emerald-200',
  'Paid - Cash': 'bg-purple-50 text-purple-700 border-purple-200',
  'Unpaid / Payable': 'bg-amber-50 text-amber-700 border-amber-200',
}

const fmt = (n) => '₹ ' + Number(n || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })

const ExpenseMasterDelete = ({ record, onClose, onConfirm }) => {

  useEffect(() => {
    const handler = (e) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [onClose])

  if (!record) return null

  return (
    <div className="flex flex-col h-full bg-[#f0f2f5]">

      {/* Header */}
      <div className="px-4 py-2 bg-white border-b border-gray-200 flex items-center justify-between shrink-0 shadow-sm">
        <div className="flex items-center gap-3">
          <span className="text-[17px] font-bold text-red-600">Delete Expense</span>
          <span className="px-2 py-0.5 text-[11px] bg-red-50 border border-red-200 text-red-600 rounded font-semibold">
            Irreversible Action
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
      <div className="flex-1 overflow-y-auto flex flex-col">

        {/* Warning Banner */}
        <DeleteConfirmSection
          title="Delete Expense Voucher"
          message="This expense voucher will be permanently moved to the deleted records list and cannot be recovered easily."
        />

        {/* Record Summary Card */}
        <div className="mx-4 mt-4 bg-white border border-gray-300 rounded shadow-sm overflow-hidden">
          <div className="bg-[#f0f2f5] px-4 py-2 border-b border-gray-300">
            <span className="font-semibold text-[13px] text-gray-700">Expense Record Summary</span>
          </div>
          <div className="p-4 grid grid-cols-2 gap-x-8 gap-y-4">

            <div className="flex flex-col gap-0.5">
              <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wide">Voucher No.</span>
              <span className="text-[13px] font-extrabold font-mono text-[#005fb8]">{record.voucherNo}</span>
            </div>

            <div className="flex flex-col gap-0.5">
              <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wide">Expense Date</span>
              <span className="text-[13px] font-medium text-gray-800">{record.date}</span>
            </div>

            <div className="flex flex-col gap-0.5">
              <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wide">Primary Ledger / Category</span>
              <span className="text-[13px] font-medium text-gray-800">{record.primaryLedger}</span>
            </div>

            <div className="flex flex-col gap-0.5">
              <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wide">Paid To / Vendor</span>
              <span className="text-[13px] font-medium text-gray-800">{record.vendor || <span className="text-gray-400 italic">— (No vendor)</span>}</span>
            </div>

            <div className="flex flex-col gap-0.5">
              <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wide">Total Amount</span>
              <span className="text-[16px] font-extrabold text-red-600">{fmt(record.totalAmt)}</span>
            </div>

            <div className="flex flex-col gap-0.5">
              <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wide">Payment Status</span>
              <span className={`px-2 py-0.5 text-[10px] border rounded-full font-bold uppercase tracking-wide w-fit ${STATUS_BADGE[record.paymentStatus] || 'bg-gray-100 text-gray-600'}`}>
                {record.paymentStatus}
              </span>
            </div>

          </div>
        </div>

        {/* Spacer */}
        <div className="flex-1" />

      </div>

      {/* Bottom Bar */}
      <div className="bg-white border-t border-gray-300 shrink-0 px-4 py-3 flex items-center justify-between">
        <p className="text-[12px] text-gray-500">
          Are you sure you want to delete voucher <span className="font-bold text-gray-700">{record.voucherNo}</span>?
        </p>
        <div className="flex items-center gap-3">
          <button
            onClick={onClose}
            className="h-[28px] px-4 text-[12px] font-semibold text-gray-600 bg-white border border-gray-300 rounded-[3px] hover:bg-gray-100 shadow-sm transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            className="h-[28px] px-5 text-[12px] font-semibold text-white bg-red-600 hover:bg-red-700 rounded-[3px] shadow-sm transition-colors flex items-center gap-1.5"
          >
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
            Confirm Delete
          </button>
        </div>
      </div>

    </div>
  )
}

export default ExpenseMasterDelete
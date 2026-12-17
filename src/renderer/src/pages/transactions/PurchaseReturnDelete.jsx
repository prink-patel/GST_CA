import React from 'react'
import DeleteConfirmSection from '../../components/common/DeleteConfirmSection'

const PurchaseReturnDelete = ({ record, onClose, onConfirm }) => {
  if (!record) return null

  const fmt = (n) => Number(n || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })

  return (
    <div
      className="fixed inset-0 z-[50] flex items-center justify-center"
      style={{ backgroundColor: 'rgba(0,0,0,0.4)', backdropFilter: 'blur(2px)' }}
    >
      <div className="bg-white rounded-md shadow-2xl w-[420px] flex flex-col">

        {/* Header */}
        <div className="px-5 py-3 border-b border-gray-200 flex justify-between items-center bg-gray-50 rounded-t-md">
          <h3 className="font-bold text-red-600 flex items-center gap-2 text-[14px]">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
            Delete Purchase Return
          </h3>
          <button
            className="text-gray-400 hover:text-gray-700 p-1 rounded hover:bg-gray-100"
            onClick={onClose}
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Record Info */}
        <div className="px-5 py-4">
          <div className="bg-gray-50 border border-gray-200 rounded-[4px] p-3 mb-3 text-[13px] flex flex-col gap-1.5">
            <div className="flex justify-between">
              <span className="text-gray-500 font-medium">Debit Note No:</span>
              <span className="font-bold text-gray-800">{record.docNo || record.debitNoteNo || '—'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500 font-medium">Original Inv No:</span>
              <span className="font-semibold text-gray-800">{record.origInvNo || record.inwardNo || '—'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500 font-medium">Party Ledger:</span>
              <span className="font-semibold text-[#005fb8]">{record.ledger || record.crLedger?.name || '—'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500 font-medium">Return Date:</span>
              <span className="font-semibold text-gray-800">{record.transDate || record.returnDate || '—'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500 font-medium">Return Amount:</span>
              <span className="font-bold text-red-600">- ₹ {fmt(record.netAmount || record.returnAmt)}</span>
            </div>
          </div>

          <DeleteConfirmSection
            title="Move to Deleted Returns"
            message="This return record will be moved to the deleted list. You can restore or clear it permanently from there."
          />
        </div>

        {/* Items count */}
        {(record.transItems || record.items || []).length > 0 && (
          <div className="mx-5 mb-3 px-4 py-2.5 bg-amber-50 border border-amber-200 rounded-[4px]">
            <p className="text-[12px] text-amber-700">
              <span className="font-bold">{(record.transItems || record.items || []).length} item(s)</span> linked to this return will also be removed.
            </p>
          </div>
        )}

        {/* Actions */}
        <div className="px-5 py-3 border-t border-gray-200 bg-gray-50 rounded-b-md flex justify-end gap-2">
          <button
            className="px-3.5 py-1 text-xs rounded-[3px] cursor-pointer font-medium inline-flex items-center gap-1.5 h-[28px] border bg-white text-gray-600 border-gray-300 hover:bg-gray-100 transition-colors"
            onClick={onClose}
          >
            Cancel
          </button>
          <button
            className="px-3.5 py-1 text-xs rounded-[3px] cursor-pointer font-medium inline-flex items-center gap-1.5 h-[28px] border bg-red-600 text-white border-transparent hover:bg-red-700 transition-colors"
            onClick={() => onConfirm(record.id)}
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

export default PurchaseReturnDelete

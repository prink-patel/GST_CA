


import React from 'react'
import DeleteConfirmSection from '../../components/common/DeleteConfirmSection'

const SalesMasterDelete = ({ record, onDelete, onClose }) => {
  if (!record) return null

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

  return (
    <div className="flex flex-col h-full bg-white">
      {/* Header */}
      <div className="px-4 py-3 bg-white border-b border-[var(--color-input-border)] flex items-center gap-3 shrink-0 shadow-sm">
        <span className="text-[16px] font-bold text-[var(--color-status-error-text)]">Delete Sale</span>
        <span className="text-[13px] text-[var(--color-text-muted)]">— {record.docNo || 'Unknown Invoice'}</span>
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto">
        <DeleteConfirmSection
          title="Delete Sale Record"
          message="This sale will be moved to the deleted list. You can view or permanently clear it from there."
        />

        {/* Record Summary */}
        <div className="mx-4 mt-4 border border-[var(--color-border)] rounded-[4px] overflow-hidden">
          <div className="px-4 py-2 bg-[var(--color-sidebar)] border-b border-[var(--color-border)]">
            <h4 className="text-[12px] font-bold text-[var(--color-text-tertiary)] uppercase tracking-wide">Sale Summary</h4>
          </div>

          <div className="divide-y divide-gray-100">
            <div className="flex items-center px-4 py-2.5">
              <span className="text-[12px] text-gray-500 font-medium w-40 shrink-0">Invoice No.</span>
              <span className="text-[13px] font-semibold text-[#005fb8]">{record.docNo || '—'}</span>
            </div>
            <div className="flex items-center px-4 py-2.5">
              <span className="text-[12px] text-gray-500 font-medium w-40 shrink-0">Date</span>
              <span className="text-[13px] text-gray-800">{formatDate(record.transDate)}</span>
            </div>
            <div className="flex items-center px-4 py-2.5">
              <span className="text-[12px] text-gray-500 font-medium w-40 shrink-0">Customer</span>
              <span className="text-[13px] font-medium text-gray-800">{record.customerName || '—'}</span>
            </div>
            <div className="flex items-center px-4 py-2.5">
              <span className="text-[12px] text-gray-500 font-medium w-40 shrink-0">Sales Ledger</span>
              <span className="text-[13px] text-gray-800">{record.salesLedger || record.drLedger?.name || '—'}</span>
            </div>
            {record.referenceNo && (
              <div className="flex items-center px-4 py-2.5">
                <span className="text-[12px] text-gray-500 font-medium w-40 shrink-0">Reference / PO No.</span>
                <span className="text-[13px] text-gray-800">{record.referenceNo}</span>
              </div>
            )}
            <div className="flex items-center px-4 py-2.5">
              <span className="text-[12px] text-gray-500 font-medium w-40 shrink-0">Total Items</span>
              <span className="text-[13px] text-gray-800">{record.transItems?.length || record.items?.length || 0} item(s)</span>
            </div>
            <div className="flex items-center px-4 py-2.5 bg-[var(--color-status-error-bg)]">
              <span className="text-[12px] text-[var(--color-status-error-text)] font-semibold w-40 shrink-0">Net Amount</span>
              <span className="text-[15px] font-bold text-[var(--color-status-error-text)]">{formatAmount(record.netAmount)}</span>
            </div>
          </div>
        </div>

        {/* Items Table Preview */}
        {((record.transItems && record.transItems.length > 0) || (record.items && record.items.length > 0)) && (
          <div className="mx-4 mt-4 border border-gray-200 rounded-[4px] overflow-hidden mb-4">
            <div className="px-4 py-2 bg-gray-50 border-b border-gray-200">
              <h4 className="text-[12px] font-bold text-gray-600 uppercase tracking-wide">Items in this Sale</h4>
            </div>
            <table className="w-full">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-200">
                  <th className="px-3 py-1.5 text-[11px] font-semibold text-gray-500 text-left">#</th>
                  <th className="px-3 py-1.5 text-[11px] font-semibold text-gray-500 text-left">Item Name</th>
                  <th className="px-3 py-1.5 text-[11px] font-semibold text-gray-500 text-right">Qty</th>
                  <th className="px-3 py-1.5 text-[11px] font-semibold text-gray-500 text-right">Rate</th>
                  <th className="px-3 py-1.5 text-[11px] font-semibold text-gray-500 text-right">Amount</th>
                </tr>
              </thead>
              <tbody>
                {(record.transItems || record.items || []).map((item, idx) => (
                  <tr key={idx} className="border-b border-gray-100">
                    <td className="px-3 py-1.5 text-[12px] text-gray-400">{idx + 1}</td>
                    <td className="px-3 py-1.5 text-[12px] text-gray-800 font-medium">{item.itemName || item.name || '—'}</td>
                    <td className="px-3 py-1.5 text-[12px] text-gray-700 text-right">{item.itemQty || item.qty} {item.itemUom || item.unit}</td>
                    <td className="px-3 py-1.5 text-[12px] text-gray-700 text-right">{parseFloat(item.itemRate || item.rate || 0).toFixed(2)}</td>
                    <td className="px-3 py-1.5 text-[12px] text-gray-800 font-medium text-right">{parseFloat(item.itemTotal || item.total || 0).toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {(record.transRemark || record.referenceNo) && (
          <div className="mx-4 mt-2 mb-4 px-4 py-2 bg-yellow-50 border border-yellow-200 rounded-[4px]">
            <span className="text-[11px] font-semibold text-yellow-700 uppercase tracking-wide">Remark: </span>
            <span className="text-[12px] text-yellow-800">{record.transRemark || record.referenceNo}</span>
          </div>
        )}
      </div>

      {/* Action Buttons */}
      <div className="px-4 py-3 border-t border-[var(--color-input-border)] bg-white flex justify-end items-center gap-3 shrink-0">
        <button
          type="button"
          onClick={onClose}
          className="px-4 py-1.5 text-[13px] font-semibold text-[var(--color-text-tertiary)] bg-white border border-[var(--color-input-border)] rounded-[3px] hover:bg-[var(--color-bg)] transition-colors h-[30px] cursor-pointer"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={() => onDelete(record.id)}
          className="px-6 py-1.5 text-[13px] font-semibold text-white bg-[var(--color-status-error-text)] border border-transparent rounded-[3px] hover:opacity-90 transition-colors h-[30px] cursor-pointer flex items-center gap-1.5"
        >
          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
          </svg>
          Confirm Delete
        </button>
      </div>
    </div>
  )
}

export default SalesMasterDelete
import React from 'react'

const formatINR = (n) => {
  const num = parseFloat(n) || 0
  return '₹ ' + num.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

const EwayBillPreviewModal = ({ isOpen, onClose, ewayBillData, ewayData }) => {
  const activeData = ewayBillData || ewayData
  if (!isOpen || !activeData) return null

  const bills = activeData.billLists || []
  const bill = bills[0] || {}
  const items = bill.itemList || []

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 overflow-y-auto">
      <div className="bg-white rounded-lg shadow-2xl max-w-3xl w-full my-auto flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-6 py-3 border-b border-gray-200 flex justify-between items-center bg-gray-50 shrink-0">
          <div className="flex items-center gap-2">
            <span className="font-bold text-gray-800 text-sm">NIC E-Way Bill Preview (JSON Imported)</span>
            <span className="px-2 py-0.5 text-[11px] bg-green-50 border border-green-200 text-green-700 rounded font-semibold">
              Schema v{ewayBillData.version || '1.0'} Validated
            </span>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 text-sm px-2 py-1"
          >
            ✕
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto flex-1 text-[12px] flex flex-col gap-4">
          {/* Top Banner */}
          <div className="bg-blue-50/70 border border-blue-200 rounded p-3 grid grid-cols-4 gap-3 text-center">
            <div>
              <div className="text-[10px] text-gray-500 uppercase font-bold">Doc No / Type</div>
              <div className="text-[14px] font-bold text-[#005fb8] font-mono mt-0.5">
                {bill.docNo} ({bill.docType || 'INV'})
              </div>
            </div>
            <div>
              <div className="text-[10px] text-gray-500 uppercase font-bold">Document Date</div>
              <div className="text-[14px] font-bold text-gray-800 mt-0.5">{bill.docDate}</div>
            </div>
            <div>
              <div className="text-[10px] text-gray-500 uppercase font-bold">Vehicle No.</div>
              <div className="text-[14px] font-bold font-mono text-gray-800 mt-0.5">
                {bill.vehicleNo || 'Not Assigned'}
              </div>
            </div>
            <div>
              <div className="text-[10px] text-gray-500 uppercase font-bold">Total Invoice Value</div>
              <div className="text-[14px] font-bold text-green-700 mt-0.5">{formatINR(bill.totInvValue)}</div>
            </div>
          </div>

          {/* Supplier & Consignee */}
          <div className="grid grid-cols-2 gap-3">
            <div className="border border-gray-200 rounded p-3 bg-gray-50/30">
              <div className="text-[10px] font-bold text-gray-500 uppercase mb-1">From (Supplier)</div>
              <div className="font-bold text-gray-900 text-[13px]">{bill.fromTrdName}</div>
              <div className="text-gray-600 text-[11px] mt-0.5">{bill.fromAddr1}</div>
              <div className="text-gray-600 text-[11px]">
                {bill.fromPlace} - {bill.fromPincode}
              </div>
              <div className="mt-2 text-[11px] font-mono">
                <span className="font-semibold text-gray-500">GSTIN:</span> {bill.fromGstin}
              </div>
            </div>

            <div className="border border-gray-200 rounded p-3 bg-gray-50/30">
              <div className="text-[10px] font-bold text-gray-500 uppercase mb-1">To (Recipient)</div>
              <div className="font-bold text-gray-900 text-[13px]">{bill.toTrdName}</div>
              <div className="text-gray-600 text-[11px] mt-0.5">{bill.toAddr1}</div>
              <div className="text-gray-600 text-[11px]">
                {bill.toPlace} - {bill.toPincode}
              </div>
              <div className="mt-2 text-[11px] font-mono">
                <span className="font-semibold text-gray-500">GSTIN:</span> {bill.toGstin}
              </div>
            </div>
          </div>

          {/* Item List */}
          <div>
            <div className="font-bold text-gray-700 text-xs mb-1.5 uppercase">Items Included in Consignment</div>
            <div className="border border-gray-200 rounded overflow-hidden">
              <table className="w-full text-left border-collapse text-[11px]">
                <thead>
                  <tr className="bg-gray-100 border-b border-gray-200 text-gray-700 font-semibold">
                    <th className="py-2 px-2.5 w-8 text-center">#</th>
                    <th className="py-2 px-2.5">Product Name</th>
                    <th className="py-2 px-2.5 w-20 text-center">HSN</th>
                    <th className="py-2 px-2.5 w-20 text-right">Quantity</th>
                    <th className="py-2 px-2.5 w-16 text-center">Unit</th>
                    <th className="py-2 px-2.5 w-24 text-right">Taxable Amt</th>
                    <th className="py-2 px-2.5 w-20 text-center">Tax %</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {items.map((it, idx) => (
                    <tr key={idx} className="hover:bg-blue-50/20">
                      <td className="py-1.5 px-2.5 text-center text-gray-400">{it.itemNo || idx + 1}</td>
                      <td className="py-1.5 px-2.5 font-medium text-gray-900">{it.productName}</td>
                      <td className="py-1.5 px-2.5 text-center font-mono text-gray-600">{it.hsnCode}</td>
                      <td className="py-1.5 px-2.5 text-right font-mono">{it.quantity}</td>
                      <td className="py-1.5 px-2.5 text-center font-bold text-[#005fb8]">{it.qtyUnit}</td>
                      <td className="py-1.5 px-2.5 text-right font-mono">{formatINR(it.taxableAmount)}</td>
                      <td className="py-1.5 px-2.5 text-center font-mono">
                        {(it.cgstRate || 0) + (it.sgstRate || 0) + (it.igstRate || 0)}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-gray-200 bg-gray-50 flex justify-end shrink-0">
          <button
            onClick={onClose}
            className="px-4 py-1.5 bg-[#005fb8] text-white rounded text-xs font-semibold hover:bg-[#004a91]"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  )
}

export default EwayBillPreviewModal

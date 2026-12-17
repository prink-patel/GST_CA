import React from 'react'

const inputClass = 'w-full border border-gray-300 rounded-[3px] px-2 py-1 text-[13px] outline-none bg-gray-100 text-gray-500 cursor-not-allowed'
const labelClass = 'block text-[12px] text-gray-700 mb-[3px] font-medium'
const sectionTitleClass = 'text-[11px] font-semibold text-gray-500 uppercase mb-1.5 pb-1 border-b border-gray-200 mt-2.5 first:mt-0'
const btnClass = 'px-3.5 py-1.5 text-xs rounded-[3px] cursor-pointer font-medium inline-flex items-center gap-1.5 transition-all border shadow-sm'
const checkboxWrapClass = 'flex items-center gap-1.5 text-[12px] text-gray-800 cursor-not-allowed font-medium'

const ItemsMasterView = ({ data, onClose, formatCurrency, companyRegType = 'Regular' }) => {
  return (
    <>
      {/* Drawer Header */}
      <div className="px-4 py-3 border-b border-gray-300 bg-white flex justify-between items-center shrink-0 shadow-sm">
        <h2 className="text-[14px] font-semibold text-[#005fb8]">View Item: {data.sku || data.name}</h2>
        <span className={`px-1.5 py-0.5 text-[10px] rounded-full font-semibold uppercase border ${data.status === 'active' ? 'bg-green-100 text-green-800 border-green-200' : 'bg-red-100 text-red-800 border-red-200'}`}>
          {data.status}
        </span>
      </div>

      {/* Drawer Body */}
      <div className="px-4 py-3 flex-1 overflow-y-auto flex flex-col gap-2">
        <div className={`${sectionTitleClass} mt-0`}>Basic Details & Categorization</div>
        <div className="grid grid-cols-3 gap-3">
          <div className="col-span-2">
            <label className={`${labelClass} text-[#005fb8]`}>Item Name</label>
            <input type="text" className={inputClass} value={data.name} disabled />
          </div>
          <div>
            <label className={labelClass}>Short Name</label>
            <input type="text" className={inputClass} value={data.shortName || '—'} disabled />
          </div>
          <div>
            <label className={labelClass}>Alias / SKU</label>
            <input type="text" className={`${inputClass} uppercase`} value={data.sku || '—'} disabled />
          </div>

          <div>
            <label className={labelClass}>Item Group</label>
            <input type="text" className={inputClass} value={data.group || '—'} disabled />
          </div>

          <div>
            <label className={`${labelClass} text-[#005fb8]`}>UOM (Unit)</label>
            <input type="text" className={inputClass} value={data.uom || '—'} disabled />
          </div>
        </div>

        <div className={sectionTitleClass}>Tax & Pricing</div>
        <div className="grid grid-cols-3 gap-3 mb-1">
          {companyRegType !== 'Unregistered' && (
            <div>
              <label className={`${labelClass} text-[#005fb8]`}>HSN Code</label>
              <input type="text" className={inputClass} value={data.hsn || '—'} disabled />
            </div>
          )}
          {companyRegType === 'Regular' && (
            <div>
              <label className={labelClass}>GST Rate %</label>
              <input type="text" className={inputClass} value={data.gst ? `${parseFloat(data.gst)}%` : '—'} disabled />
            </div>
          )}
          {companyRegType === 'Composition' && (
            <div>
              <label className={labelClass}>Composition Rate %</label>
              <input type="text" className={inputClass} value={data.gst ? `${parseFloat(data.gst)}%` : '—'} disabled />
            </div>
          )}
          {companyRegType === 'Unregistered' && (
            <div className="col-span-3 py-1">
              <span className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded px-2.5 py-1 inline-block">
                GST Rate % and HSN Code are not applicable for Unregistered Business.
              </span>
            </div>
          )}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="bg-blue-50/40 p-2 border border-blue-100 rounded-[3px]">
            <label className={`${labelClass} text-[#005fb8]`}>Min. Sales Price</label>
            <input type="text" className={inputClass} value={formatCurrency(data.salesPrice)} disabled />
            <label className={`${checkboxWrapClass} mt-2 !text-[11px] text-gray-700`}>
              <input type="checkbox" className="w-[14px] h-[14px] accent-[#005fb8]" checked={data.salesInc} disabled />{' '}
              Sales Price is Tax Inclusive
            </label>
          </div>
          <div className="bg-gray-50 p-2 border border-gray-200 rounded-[3px]">
            <label className={labelClass}>Purchase Price</label>
            <input type="text" className={inputClass} value={formatCurrency(data.purchasePrice)} disabled />
            <label className={`${checkboxWrapClass} mt-2 !text-[11px] text-gray-600`}>
              <input type="checkbox" className="w-[14px] h-[14px] accent-[#005fb8]" checked={data.purchInc} disabled />{' '}
              Purchase Price is Tax Inclusive
            </label>
          </div>
        </div>

        <div className={sectionTitleClass}>Opening Stock & Controls</div>
        <div className="grid grid-cols-3 gap-3">
          <div>
            <label className={labelClass}>Opening Qty</label>
            <input type="text" className={inputClass} value={data.opQty || '0'} disabled />
          </div>
          <div>
            <label className={labelClass}>Valuation Rate</label>
            <input type="text" className={inputClass} value={formatCurrency(data.valRate)} disabled />
          </div>
          <div>
            <label className={labelClass}>Reorder Level</label>
            <input type="text" className={inputClass} value={data.reorder || '0'} disabled />
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3 mt-2 bg-gray-50 p-2 border border-gray-200 rounded-[3px]">
          <label className={checkboxWrapClass}>
            <input type="checkbox" className="w-[14px] h-[14px] accent-[#005fb8]" checked={data.mBatch} disabled /> Maintain Batch
          </label>
          <label className={checkboxWrapClass}>
            <input type="checkbox" className="w-[14px] h-[14px] accent-[#005fb8]" checked={data.mExp} disabled /> Maintain Expiry
          </label>
        </div>
      </div>

      {/* Drawer Footer */}
      <div className="p-3 border-t border-gray-300 bg-white flex justify-between items-center shrink-0 shadow-[0_-2px_10px_rgba(0,0,0,0.02)]">
        <div className="flex gap-2">
          <button className={`${btnClass} bg-[#fbfbfb] border-gray-300 text-gray-800 hover:bg-[#e5e5e5]`} onClick={onClose}>
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
            Back
          </button>
        </div>
      </div>
    </>
  )
}

export default ItemsMasterView

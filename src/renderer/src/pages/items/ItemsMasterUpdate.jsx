import React, { useRef, useState } from 'react'
import VariantGeneratorPanel from '../../components/common/VariantGeneratorPanel'
import { useSettingsStore } from '../../store/settingsStore'

const inputClass = 'w-full border border-gray-300 rounded-[3px] px-2 py-1 text-[13px] outline-none transition-colors bg-white focus:border-[#005fb8] focus:ring-1 focus:ring-[#005fb8]/20 disabled:bg-gray-100 disabled:text-gray-500 disabled:cursor-not-allowed'
const labelClass = 'block text-[12px] text-gray-700 mb-[3px] font-medium'
const sectionTitleClass = 'text-[11px] font-semibold text-gray-500 uppercase mb-1.5 pb-1 border-b border-gray-200 mt-2.5 first:mt-0'
const btnClass = 'px-3.5 py-1.5 text-xs rounded-[3px] cursor-pointer font-medium inline-flex items-center gap-1.5 transition-all border shadow-sm'
const checkboxWrapClass = 'flex items-center gap-1.5 text-[12px] text-gray-800 cursor-pointer font-medium'

const ItemsMasterAdd = ({
  data,
  onChange,
  onSave,
  onClose,
  isSaving,
  isLoadingGroups,
  itemGroupOptions,
  uomOptions,
  SearchableSelect,
  onGroupSelect,
  companyRegType = 'Regular',
  companyId,
  manufacturerName = ''
}) => {
  const [touched, setTouched] = useState({ name: false, groupId: false, uom: false, hsn: false })
  const enableSeriesMode = useSettingsStore((s) => s.config.enableItemDisplayAndSeries)

  const nameRef = useRef(null)
  const shortNameRef = useRef(null)
  const skuRef = useRef(null)
  const groupRef = useRef(null)
  const uomRef = useRef(null)
  const hsnRef = useRef(null)
  const salesPriceRef = useRef(null)
  const purchasePriceRef = useRef(null)
  const opQtyRef = useRef(null)
  const valRateRef = useRef(null)
  const reorderRef = useRef(null)

  const handleBlur = (field) => setTouched((prev) => ({ ...prev, [field]: true }))

  const handleEnter = (e, nextRef) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      if (nextRef && nextRef.current) nextRef.current.focus()
    }
  }

  return (
    <>
      {/* Drawer Header */}
      <div className="px-4 py-3 border-b border-gray-300 bg-white flex justify-between items-center shrink-0 shadow-sm">
        <h2 className="text-[14px] font-semibold text-[#005fb8]">Add New Item</h2>
        <span className="px-1.5 py-0.5 text-[10px] rounded-full font-semibold uppercase border bg-green-100 text-green-800 border-green-200">
          {data.status}
        </span>
      </div>

      {/* Drawer Body */}
      <div className="px-4 py-3 flex-1 overflow-y-auto flex flex-col gap-2">
        <div className={`${sectionTitleClass} mt-0`}>Basic Details & Categorization</div>
        <div className="grid grid-cols-3 gap-3">
          <div className="col-span-2">
            <label className={`${labelClass} ${touched.name && !data.name.trim() ? 'text-red-500' : 'text-[#005fb8]'}`}>
              Item Name *
            </label>
            <input
              ref={nameRef}
              type="text"
              className={`${inputClass} ${touched.name && !data.name.trim() ? 'border-red-400 focus:border-red-500 focus:ring-red-200' : ''}`}
              placeholder="e.g., Wireless Mouse"
              value={data.name}
              onChange={(e) => onChange('name', e.target.value)}
              onBlur={() => handleBlur('name')}
              onKeyDown={(e) => handleEnter(e, shortNameRef)}
              autoFocus
            />
          </div>
          <div>
            <label className={labelClass}>Short Name</label>
            <input
              ref={shortNameRef}
              type="text"
              className={inputClass}
              placeholder="For POS print"
              value={data.shortName}
              onChange={(e) => onChange('shortName', e.target.value)}
              onKeyDown={(e) => handleEnter(e, skuRef)}
            />
          </div>
          <div>
            <label className={labelClass}>Alias / SKU</label>
            <input
              ref={skuRef}
              type="text"
              className={`${inputClass} uppercase`}
              placeholder="Barcode/SKU"
              value={data.sku}
              onChange={(e) => onChange('sku', e.target.value)}
              onKeyDown={(e) => handleEnter(e, groupRef)}
            />
          </div>

          <div>
            <label className={`${labelClass} ${touched.groupId && !data.groupId ? 'text-red-500' : 'text-[#005fb8]'}`}>
              Item Group *
            </label>
            {isLoadingGroups ? (
              <div className="flex items-center gap-2 h-[28px] px-2 border border-gray-300 rounded-[3px] bg-gray-50">
                <svg className="animate-spin w-3 h-3 text-[#005fb8]" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                </svg>
                <span className="text-[11px] text-gray-500">Loading groups...</span>
              </div>
            ) : (
              <SearchableSelect
                ref={groupRef}
                options={itemGroupOptions}
                value={data.groupId}
                onChange={(value) => { onChange('groupId', value); setTouched((prev) => ({ ...prev, groupId: true })) }}
                placeholder="-- Select Group --"
                disabled={false}
                className={`${inputClass} ${touched.groupId && !data.groupId ? 'border-red-400' : ''}`}
                onSelect={onGroupSelect}
              />
            )}
          </div>

          <div>
            <label className={`${labelClass} ${touched.uom && !data.uom ? 'text-red-500' : 'text-[#005fb8]'}`}>
              UOM (Unit) *
            </label>
            <SearchableSelect
              ref={uomRef}
              options={uomOptions}
              value={data.uom}
              onChange={(value) => { onChange('uom', value); setTouched((prev) => ({ ...prev, uom: true })) }}
              placeholder="-- Select UOM --"
              disabled={false}
              className={`${inputClass} ${touched.uom && !data.uom ? 'border-red-400' : ''}`}
            />
          </div>
        </div>

        <div className={sectionTitleClass}>Tax & Pricing</div>
        <div className="grid grid-cols-3 gap-3 mb-1">
          {companyRegType !== 'Unregistered' && (
            <div>
              <label className={labelClass}>HSN Code {companyRegType === 'Composition' ? '(Optional)' : ''}</label>
              <input
                ref={hsnRef}
                type="text"
                className={inputClass}
                placeholder="Auto-fills from group"
                value={data.hsn}
                onChange={(e) => onChange('hsn', e.target.value)}
                onKeyDown={(e) => handleEnter(e, salesPriceRef)}
              />
            </div>
          )}

          {companyRegType === 'Regular' && (
            <div>
              <label className={labelClass}>GST Rate %</label>
              <select className={inputClass} value={data.gst} onChange={(e) => onChange('gst', e.target.value)}>
                <option value="0.00">0%</option>
                <option value="0.25">0.25%</option>
                <option value="3.00">3%</option>
                <option value="5.00">5%</option>
                <option value="18.00">18%</option>
                <option value="40.00">40%</option>
                {(data.gst === '12.00' || data.gst === '12') && (
                  <option value="12.00">12% (Legacy Pre-Sep 2025 - Needs Review)</option>
                )}
                {(data.gst === '28.00' || data.gst === '28') && (
                  <option value="28.00">28% (Legacy Pre-Sep 2025 - Needs Review)</option>
                )}
              </select>
            </div>
          )}

          {companyRegType === 'Composition' && (
            <div>
              <label className={labelClass}>Composition Rate %</label>
              <select className={inputClass} value={data.gst} onChange={(e) => onChange('gst', e.target.value)}>
                <option value="0.00">0% (Exempt)</option>
                <option value="1.00">1% (Trader / Manufacturer)</option>
                <option value="5.00">5% (Restaurant)</option>
                <option value="6.00">6% (Service Provider)</option>
              </select>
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
            <input
              ref={salesPriceRef}
              type="number"
              className={inputClass}
              placeholder="0.00"
              step="0.01"
              value={data.salesPrice}
              onChange={(e) => onChange('salesPrice', e.target.value)}
              onKeyDown={(e) => handleEnter(e, purchasePriceRef)}
            />
            <label className={`${checkboxWrapClass} mt-2 !text-[11px] text-gray-700`}>
              <input
                type="checkbox"
                className="w-[14px] h-[14px] accent-[#005fb8]"
                checked={data.salesInc}
                onChange={(e) => onChange('salesInc', e.target.checked)}
              />{' '}
              Sales Price is Tax Inclusive
            </label>
          </div>
          <div className="bg-gray-50 p-2 border border-gray-200 rounded-[3px]">
            <label className={labelClass}>Purchase Price</label>
            <input
              ref={purchasePriceRef}
              type="number"
              className={inputClass}
              placeholder="0.00"
              step="0.01"
              value={data.purchasePrice}
              onChange={(e) => onChange('purchasePrice', e.target.value)}
              onKeyDown={(e) => handleEnter(e, opQtyRef)}
            />
            <label className={`${checkboxWrapClass} mt-2 !text-[11px] text-gray-600`}>
              <input
                type="checkbox"
                className="w-[14px] h-[14px] accent-[#005fb8]"
                checked={data.purchInc}
                onChange={(e) => onChange('purchInc', e.target.checked)}
              />{' '}
              Purchase Price is Tax Inclusive
            </label>
          </div>
        </div>

        <div className={sectionTitleClass}>Opening Stock & Controls</div>
        <div className="grid grid-cols-3 gap-3">
          <div>
            <label className={labelClass}>Opening Qty</label>
            <input
              ref={opQtyRef}
              type="number"
              className={inputClass}
              placeholder="0"
              step="1"
              value={data.opQty}
              onChange={(e) => onChange('opQty', e.target.value)}
              onKeyDown={(e) => handleEnter(e, valRateRef)}
            />
          </div>
          <div>
            <label className={labelClass}>Valuation Rate</label>
            <input
              ref={valRateRef}
              type="number"
              className={inputClass}
              placeholder="Cost Price"
              step="0.01"
              value={data.valRate}
              onChange={(e) => onChange('valRate', e.target.value)}
              onKeyDown={(e) => handleEnter(e, reorderRef)}
            />
          </div>
          <div>
            <label className={labelClass}>Reorder Level</label>
            <input
              ref={reorderRef}
              type="number"
              className={inputClass}
              placeholder="Alert at"
              step="1"
              value={data.reorder}
              onChange={(e) => onChange('reorder', e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); onSave() } }}
            />
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3 mt-2 bg-gray-50 p-2 border border-gray-200 rounded-[3px]">
          <label className={checkboxWrapClass}>
            <input
              type="checkbox"
              className="w-[14px] h-[14px] accent-[#005fb8]"
              checked={data.mBatch}
              onChange={(e) => onChange('mBatch', e.target.checked)}
            />{' '}
            Maintain Batch
          </label>
          <label className={checkboxWrapClass}>
            <input
              type="checkbox"
              className="w-[14px] h-[14px] accent-[#005fb8]"
              checked={data.mExp}
              onChange={(e) => onChange('mExp', e.target.checked)}
            />{' '}
            Maintain Expiry
          </label>
        </div>

        {enableSeriesMode && (
          <VariantGeneratorPanel
            companyId={companyId}
            itemName={data.name}
            manufacturerName={manufacturerName}
            baseSku={data.baseSku || data.sku}
            specification={data.specification}
            image={data.image}
            hasVariants={data.hasVariants}
            variants={data.variants || []}
            defaultSalesPrice={data.salesPrice}
            defaultPurchasePrice={data.purchasePrice}
            onChange={onChange}
          />
        )}
      </div>

      {/* Drawer Footer */}
      <div className="p-3 border-t border-gray-300 bg-white flex justify-between items-center shrink-0 shadow-[0_-2px_10px_rgba(0,0,0,0.02)]">
        <div className="flex gap-2">
          <button
            className={`${btnClass} bg-[#005fb8] text-white hover:bg-[#004a91] border-[#00509e] ${isSaving ? 'opacity-60 cursor-not-allowed' : ''}`}
            onClick={onSave}
            disabled={isSaving}
          >
            {isSaving ? 'Saving...' : 'Save (F2)'}
          </button>
          <button className={`${btnClass} bg-[#fbfbfb] border-gray-300 text-gray-800 hover:bg-[#e5e5e5]`} onClick={onClose} disabled={isSaving}>
            Cancel
          </button>
        </div>
      </div>
    </>
  )
}

export default ItemsMasterAdd

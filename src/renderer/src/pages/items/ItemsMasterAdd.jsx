import React, { useRef, useState } from 'react'
import VariantGeneratorPanel from '../../components/common/VariantGeneratorPanel'
import { useSettingsStore } from '../../store/settingsStore'

const DEFAULT_SERIES_CHIPS = ['MAIN', '2P', 'AUX-A', 'AUX-B', '3', '4', '5', '6', '7', '8', '9', '10']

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
  const [touched, setTouched] = useState({ name: false, groupId: false, uom: false })
  const [customSeriesInput, setCustomSeriesInput] = useState('')
  const enableSeriesMode = useSettingsStore((s) => s.config.enableItemDisplayAndSeries)

  const seriesRows = Array.isArray(data.seriesRows) ? data.seriesRows : []
  const baseSkuClean = String(data.baseSku || data.sku || '').trim()

  const toggleSeriesChip = (seriesName) => {
    const exists = seriesRows.some((r) => r.series === seriesName)
    let next
    if (exists) {
      next = seriesRows.filter((r) => r.series !== seriesName)
    } else {
      const autoSku = baseSkuClean ? `${baseSkuClean}-${seriesName}` : ''
      next = [
        ...seriesRows,
        {
          series: seriesName,
          sku: autoSku,
          purchasePrice: data.purchasePrice || '',
          salesPrice: data.salesPrice || '',
          opQty: data.opQty || '0'
        }
      ]
    }
    onChange('useSeriesMultiCreate', next.length > 0)
    onChange('seriesRows', next)
  }

  const addCustomSeries = () => {
    const val = customSeriesInput.trim().toUpperCase()
    if (!val) return
    if (!seriesRows.some((r) => r.series === val)) {
      toggleSeriesChip(val)
    }
    setCustomSeriesInput('')
  }

  const updateSeriesRow = (idx, field, val) => {
    const next = seriesRows.map((r, i) => (i === idx ? { ...r, [field]: val } : r))
    onChange('seriesRows', next)
  }

  const activeSeriesCount = seriesRows.filter(
    (r) => Number(r.purchasePrice) > 0 || Number(r.salesPrice) > 0 || Number(r.opQty) > 0
  ).length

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
          <div className="mt-2 border border-purple-200 bg-purple-50/40 rounded-[4px] p-3 space-y-2">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <label className="flex items-center gap-2 text-xs font-semibold text-purple-800 cursor-pointer">
                <input
                  type="checkbox"
                  className="w-3.5 h-3.5 accent-purple-700"
                  checked={Boolean(data.useSeriesMultiCreate)}
                  onChange={(e) => onChange('useSeriesMultiCreate', e.target.checked)}
                />
                Series-Wise Multi-Item Entry (Select Series &amp; Enter Price + Stock per Series)
              </label>
              {data.useSeriesMultiCreate && (
                <span className="text-[11px] font-semibold text-purple-700 bg-purple-100 px-2 py-0.5 rounded-full">
                  {activeSeriesCount} series ready → {activeSeriesCount} items will be added
                </span>
              )}
            </div>

            {data.useSeriesMultiCreate && (
              <>
                <div className="flex flex-wrap items-center gap-1.5">
                  {DEFAULT_SERIES_CHIPS.map((s) => {
                    const selected = seriesRows.some((r) => r.series === s)
                    return (
                      <button
                        key={s}
                        type="button"
                        onClick={() => toggleSeriesChip(s)}
                        className={`px-2 py-0.5 text-[11px] font-semibold rounded border cursor-pointer transition-colors ${
                          selected
                            ? 'bg-purple-700 text-white border-purple-700'
                            : 'bg-white text-gray-700 border-gray-300 hover:border-purple-400'
                        }`}
                      >
                        {selected ? `✓ ${s}` : `+ ${s}`}
                      </button>
                    )
                  })}
                  <div className="flex items-center gap-1 ml-1">
                    <input
                      type="text"
                      value={customSeriesInput}
                      onChange={(e) => setCustomSeriesInput(e.target.value)}
                      onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addCustomSeries() } }}
                      placeholder="Custom series..."
                      className="w-28 border border-gray-300 rounded px-1.5 py-0.5 text-[11px] bg-white"
                    />
                    <button
                      type="button"
                      onClick={addCustomSeries}
                      className="px-2 py-0.5 text-[11px] font-semibold bg-purple-600 text-white rounded hover:bg-purple-700 cursor-pointer"
                    >
                      + Add
                    </button>
                  </div>
                </div>

                {seriesRows.length > 0 && (
                  <div className="border border-purple-200 rounded bg-white overflow-x-auto">
                    <table className="w-full text-[11px]">
                      <thead className="bg-purple-100/70 text-purple-900">
                        <tr>
                          <th className="px-2 py-1 text-left">Series</th>
                          <th className="px-2 py-1 text-left">Generated Item Name</th>
                          <th className="px-2 py-1 text-left w-28">SKU</th>
                          <th className="px-2 py-1 text-right w-24">Purchase ₹</th>
                          <th className="px-2 py-1 text-right w-24">Sales ₹</th>
                          <th className="px-2 py-1 text-right w-20">Stock Qty</th>
                          <th className="px-2 py-1 w-7"></th>
                        </tr>
                      </thead>
                      <tbody>
                        {seriesRows.map((row, idx) => (
                          <tr key={row.series} className="border-t border-gray-100">
                            <td className="px-2 py-1 font-bold text-purple-800">{row.series}</td>
                            <td className="px-2 py-1 text-gray-800 font-medium">
                              {`${data.name || 'Item'} ${row.series}`.trim()}
                            </td>
                            <td className="p-1">
                              <input
                                type="text"
                                value={row.sku}
                                onChange={(e) => updateSeriesRow(idx, 'sku', e.target.value)}
                                placeholder="Auto/SKU"
                                className="w-full border border-gray-200 rounded px-1.5 py-0.5 text-[11px] font-mono"
                              />
                            </td>
                            <td className="p-1">
                              <input
                                type="number"
                                step="0.01"
                                value={row.purchasePrice}
                                onChange={(e) => updateSeriesRow(idx, 'purchasePrice', e.target.value)}
                                placeholder="0.00"
                                className="w-full border border-gray-200 rounded px-1.5 py-0.5 text-[11px] text-right"
                              />
                            </td>
                            <td className="p-1">
                              <input
                                type="number"
                                step="0.01"
                                value={row.salesPrice}
                                onChange={(e) => updateSeriesRow(idx, 'salesPrice', e.target.value)}
                                placeholder="0.00"
                                className="w-full border border-gray-200 rounded px-1.5 py-0.5 text-[11px] text-right"
                              />
                            </td>
                            <td className="p-1">
                              <input
                                type="number"
                                step="1"
                                value={row.opQty}
                                onChange={(e) => updateSeriesRow(idx, 'opQty', e.target.value)}
                                placeholder="0"
                                className="w-full border border-gray-200 rounded px-1.5 py-0.5 text-[11px] text-right"
                              />
                            </td>
                            <td className="p-1 text-center">
                              <button
                                type="button"
                                onClick={() => toggleSeriesChip(row.series)}
                                className="text-red-500 hover:text-red-700 font-bold cursor-pointer"
                                title="Remove series"
                              >
                                ×
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {enableSeriesMode && !data.useSeriesMultiCreate && (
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
import React, { useState, useEffect } from 'react'
import { getVariantOptions, createVariantOption } from '../../services/itemApi'

const DEFAULT_VARIANT_PRESETS = ['MAIN', '2P', 'AUX-A', 'AUX-B', '3', '4', '5']

function buildVariantSku(base, variantName) {
  const b = String(base || 'ITEM')
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 18)
  const v = String(variantName || '')
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '')
  return `${b}-${v}`
}

export default function VariantGeneratorPanel({
  companyId,
  itemName = '',
  manufacturerName = '',
  baseSku = '',
  specification = '',
  image = '',
  hasVariants = false,
  variants = [],
  defaultSalesPrice = '',
  defaultPurchasePrice = '',
  onChange
}) {
  const [availableOptions, setAvailableOptions] = useState(DEFAULT_VARIANT_PRESETS)
  const [selectedOptions, setSelectedOptions] = useState(() =>
    variants.length > 0 ? variants.map((v) => v.variantName) : []
  )
  const [customOption, setCustomOption] = useState('')

  useEffect(() => {
    if (!companyId) return
    getVariantOptions(companyId)
      .then((opts) => {
        if (Array.isArray(opts) && opts.length > 0) {
          const merged = Array.from(new Set([...DEFAULT_VARIANT_PRESETS, ...opts.map((o) => o.name)]))
          setAvailableOptions(merged)
        }
      })
      .catch(() => {})
  }, [companyId])

  useEffect(() => {
    if (variants.length > 0 && selectedOptions.length === 0) {
      setSelectedOptions(variants.map((v) => v.variantName))
    }
  }, [variants])

  const handleImageUpload = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => onChange('image', reader.result)
    reader.readAsDataURL(file)
  }

  const toggleOption = (opt) => {
    setSelectedOptions((prev) =>
      prev.includes(opt) ? prev.filter((o) => o !== opt) : [...prev, opt]
    )
  }

  const handleAddCustomOption = async () => {
    const clean = customOption.trim().toUpperCase()
    if (!clean) return
    if (!availableOptions.includes(clean)) {
      setAvailableOptions((prev) => [...prev, clean])
      if (companyId) {
        createVariantOption(companyId, clean).catch(() => {})
      }
    }
    if (!selectedOptions.includes(clean)) {
      setSelectedOptions((prev) => [...prev, clean])
    }
    setCustomOption('')
  }

  const handleGenerateVariants = () => {
    if (selectedOptions.length === 0) return
    const existingByName = new Map(variants.map((v) => [v.variantName.toUpperCase(), v]))
    const next = selectedOptions.map((opt) => {
      const prev = existingByName.get(opt.toUpperCase())
      const displayName = [manufacturerName, itemName, opt].filter(Boolean).join(' ').replace(/\s+/g, ' ').trim()
      if (prev) {
        return { ...prev, displayName: prev.displayName || displayName }
      }
      return {
        variantName: opt,
        displayName,
        sku: buildVariantSku(baseSku || itemName, opt),
        barcode: '',
        purchasePrice: defaultPurchasePrice || '',
        salesPrice: defaultSalesPrice || '',
        opQty: '0',
        active: true
      }
    })
    onChange('hasVariants', true)
    onChange('variants', next)
  }

  const updateVariantField = (idx, field, value) => {
    const next = variants.map((v, i) => (i === idx ? { ...v, [field]: value } : v))
    onChange('variants', next)
  }

  const removeVariant = (idx) => {
    const next = variants.filter((_, i) => i !== idx)
    onChange('variants', next)
    if (next.length === 0) onChange('hasVariants', false)
  }

  return (
    <div className="mt-2 border border-blue-200 bg-blue-50/30 rounded-[3px] p-2.5 space-y-2.5">
      <div className="flex items-center justify-between border-b border-blue-100 pb-1.5">
        <span className="text-[11px] font-semibold text-[#005fb8] uppercase">
          Specification, Shared Image &amp; Dynamic Variant Engine
        </span>
        <label className="flex items-center gap-1.5 text-[11px] font-medium text-gray-700 cursor-pointer">
          <input
            type="checkbox"
            checked={hasVariants}
            onChange={(e) => onChange('hasVariants', e.target.checked)}
            className="w-3.5 h-3.5 accent-[#005fb8]"
          />
          Enable Variants
        </label>
      </div>

      {/* Specification & Shared Base Image */}
      <div className="grid grid-cols-3 gap-2 items-end">
        <div>
          <label className="block text-[11px] text-gray-700 font-medium mb-0.5">
            Specification / Section
          </label>
          <input
            type="text"
            value={specification || ''}
            onChange={(e) => onChange('specification', e.target.value)}
            placeholder="e.g., 70X11 or 6.1-inch"
            className="w-full border border-gray-300 rounded-[3px] px-2 py-1 text-xs bg-white"
          />
        </div>
        <div>
          <label className="block text-[11px] text-gray-700 font-medium mb-0.5">
            Base SKU
          </label>
          <input
            type="text"
            value={baseSku || ''}
            onChange={(e) => onChange('baseSku', e.target.value)}
            placeholder="e.g., TATA-1109"
            className="w-full border border-gray-300 rounded-[3px] px-2 py-1 text-xs bg-white uppercase"
          />
        </div>
        <div>
          <label className="block text-[11px] text-gray-700 font-medium mb-0.5">
            Shared Product Image
          </label>
          <div className="flex items-center gap-2">
            <input
              type="file"
              accept="image/*"
              onChange={handleImageUpload}
              className="text-[11px] w-full file:mr-2 file:py-1 file:px-2 file:rounded-[3px] file:border file:border-gray-300 file:bg-white file:text-[11px]"
            />
            {image && (
              <img src={image} alt="Product" className="w-7 h-7 object-cover rounded border border-gray-300 shrink-0" />
            )}
          </div>
        </div>
      </div>

      {hasVariants && (
        <div className="space-y-2 pt-1">
          <div className="flex flex-wrap items-center gap-1.5">
            {availableOptions.map((opt) => {
              const active = selectedOptions.includes(opt)
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => toggleOption(opt)}
                  className={`px-2 py-0.5 text-[11px] rounded-[3px] border cursor-pointer ${
                    active
                      ? 'bg-[#005fb8] text-white border-[#00509e]'
                      : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
                  }`}
                >
                  {opt}
                </button>
              )
            })}
            <div className="flex items-center gap-1 ml-auto">
              <input
                type="text"
                value={customOption}
                onChange={(e) => setCustomOption(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    handleAddCustomOption()
                  }
                }}
                placeholder="Custom (128GB, XL...)"
                className="border border-gray-300 rounded-[3px] px-2 py-0.5 text-[11px] w-28 bg-white"
              />
              <button
                type="button"
                onClick={handleAddCustomOption}
                className="px-2 py-0.5 text-[11px] bg-white border border-gray-300 rounded-[3px] hover:bg-gray-100 cursor-pointer"
              >
                + Add
              </button>
              <button
                type="button"
                onClick={handleGenerateVariants}
                disabled={selectedOptions.length === 0}
                className="px-2.5 py-0.5 text-[11px] bg-emerald-600 text-white rounded-[3px] hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
              >
                Generate ({selectedOptions.length})
              </button>
            </div>
          </div>

          {variants.length > 0 && (
            <div className="border border-gray-300 rounded-[3px] bg-white overflow-x-auto max-h-48">
              <table className="w-full text-[11px] border-collapse">
                <thead className="bg-gray-100 border-b border-gray-200 sticky top-0">
                  <tr>
                    <th className="p-1.5 text-left">Generated Display Name</th>
                    <th className="p-1.5 text-left w-24">SKU</th>
                    <th className="p-1.5 text-right w-16">Purch ₹</th>
                    <th className="p-1.5 text-right w-16">Sales ₹</th>
                    <th className="p-1.5 text-right w-14">Op.Qty</th>
                    <th className="p-1.5 text-center w-10">Act</th>
                    <th className="p-1.5 w-6"></th>
                  </tr>
                </thead>
                <tbody>
                  {variants.map((v, idx) => (
                    <tr key={`${v.variantName}-${idx}`} className="border-b border-gray-100">
                      <td className="p-1">
                        <input
                          type="text"
                          value={v.displayName || ''}
                          onChange={(e) => updateVariantField(idx, 'displayName', e.target.value)}
                          className="w-full border border-gray-200 rounded px-1 py-0.5 text-[11px]"
                        />
                      </td>
                      <td className="p-1">
                        <input
                          type="text"
                          value={v.sku || ''}
                          onChange={(e) => updateVariantField(idx, 'sku', e.target.value)}
                          className="w-full border border-gray-200 rounded px-1 py-0.5 text-[11px] uppercase"
                        />
                      </td>
                      <td className="p-1">
                        <input
                          type="number"
                          value={v.purchasePrice ?? ''}
                          onChange={(e) => updateVariantField(idx, 'purchasePrice', e.target.value)}
                          className="w-full border border-gray-200 rounded px-1 py-0.5 text-[11px] text-right"
                        />
                      </td>
                      <td className="p-1">
                        <input
                          type="number"
                          value={v.salesPrice ?? ''}
                          onChange={(e) => updateVariantField(idx, 'salesPrice', e.target.value)}
                          className="w-full border border-gray-200 rounded px-1 py-0.5 text-[11px] text-right"
                        />
                      </td>
                      <td className="p-1">
                        <input
                          type="number"
                          value={v.opQty ?? 0}
                          onChange={(e) => updateVariantField(idx, 'opQty', e.target.value)}
                          className="w-full border border-gray-200 rounded px-1 py-0.5 text-[11px] text-right"
                        />
                      </td>
                      <td className="p-1 text-center">
                        <input
                          type="checkbox"
                          checked={v.active !== false}
                          onChange={(e) => updateVariantField(idx, 'active', e.target.checked)}
                        />
                      </td>
                      <td className="p-1 text-center">
                        <button
                          type="button"
                          onClick={() => removeVariant(idx)}
                          className="text-red-500 hover:text-red-700 cursor-pointer"
                          title="Remove variant"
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
      )}
    </div>
  )
}

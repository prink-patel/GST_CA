import React, { useState, useMemo } from 'react'
import { toast } from 'react-toastify'
import { bulkImportItems } from '../../services/itemApi'

export default function StockJsonUploadModal({
  isOpen,
  onClose,
  companyId,
  itemGroups = [],
  onImported
}) {
  const [fileName, setFileName] = useState('')
  const [meta, setMeta] = useState(null)
  const [rows, setRows] = useState([])
  const [groupMode, setGroupMode] = useState('dynamic') // 'dynamic' | 'manual'
  const [manualGroupId, setManualGroupId] = useState('')
  const [manualGroupName, setManualGroupName] = useState('')
  const [updateExisting, setUpdateExisting] = useState(false)
  const [isImporting, setIsImporting] = useState(false)

  const selectedCount = useMemo(() => rows.filter((r) => r.selected && r.name?.trim()).length, [rows])

  if (!isOpen) return null

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    setFileName(file.name)
    try {
      const text = await file.text()
      const parsed = JSON.parse(text)
      const rawItems = Array.isArray(parsed) ? parsed : (Array.isArray(parsed.items) ? parsed.items : [])
      if (rawItems.length === 0) {
        toast.error('JSON file has no items.')
        return
      }
      setMeta({
        businessType: parsed.businessType || 'General',
        sourceFile: parsed.sourceFile || file.name,
        discounts: parsed.discounts || { purchaseDiscountPct: 0, salesDiscountPct: 0 },
        series: Array.isArray(parsed.series) ? parsed.series : []
      })
      setRows(
        rawItems.map((it, idx) => ({
          id: idx + 1,
          selected: true,
          name: it.name || it.item_name || '',
          specification: it.specification || it.section || '',
          mainGroupName: it.mainGroupName || it.main_group || 'General',
          innerGroupName: it.innerGroupName || it.inner_group || '',
          hsn: it.hsn || '',
          gst: it.gst || '',
          uom: it.uom || '',
          mrp: it.mrp ?? null,
          purchasePrice: it.purchasePrice ?? it.purchase_price ?? null,
          salesPrice: it.salesPrice ?? it.sales_price ?? null,
          page: it.page || 1,
          variants: Array.isArray(it.variants) ? it.variants : []
        }))
      )
      toast.success(`Loaded ${rawItems.length} item models from JSON.`)
    } catch (err) {
      toast.error(`Invalid JSON file: ${err.message}`)
    }
  }

  const updateField = (id, field, val) => {
    setRows((prev) => prev.map((r) => (r.id === id ? { ...r, [field]: val } : r)))
  }

  const handleImport = async () => {
    const selected = rows.filter((r) => r.selected && r.name.trim())
    if (selected.length === 0) {
      toast.error('Select at least one item to import.')
      return
    }
    if (groupMode === 'manual' && !manualGroupId && !manualGroupName.trim()) {
      toast.error('Select an existing group or enter a new group name.')
      return
    }

    setIsImporting(true)
    try {
      const res = await bulkImportItems({
        companyId,
        fileName: fileName || meta?.sourceFile || 'JSON Stock Import',
        engineUsed: 'json_import',
        totalExtractedCount: rows.length,
        groupMode,
        manualGroupId: manualGroupId || null,
        manualGroupName: manualGroupName.trim() || null,
        updateExisting,
        items: selected.map((r) => ({
          name: r.name.trim(),
          specification: r.specification || null,
          mainGroupName: r.mainGroupName || null,
          innerGroupName: r.innerGroupName || null,
          hsn: r.hsn || null,
          gst: r.gst || undefined,
          uom: r.uom || undefined,
          mrp: r.mrp ?? null,
          purchasePrice: r.purchasePrice ?? null,
          salesPrice: r.salesPrice ?? null,
          page: r.page || 1,
          confidence: 100,
          validationStatus: 'APPROVED',
          variants: r.variants || []
        }))
      })
      toast.success(
        `Imported ${res.createdCount} items, ${res.variantsCreated || 0} series prices, ${res.groupsCreated} groups.`
      )
      if (onImported) onImported(res)
      onClose()
    } catch (err) {
      toast.error(err.message || 'JSON import failed.')
    } finally {
      setIsImporting(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
      <div className="bg-white w-full max-w-[1120px] max-h-[90vh] rounded-[4px] shadow-2xl border border-gray-300 flex flex-col overflow-hidden">
        <div className="px-5 py-3 bg-[#f5f7fa] border-b border-gray-300 flex items-center justify-between shrink-0">
          <div>
            <h3 className="text-[15px] font-semibold text-gray-800">
              Upload Stock JSON (Generated from PDF Extractor Desktop)
            </h3>
            <p className="text-[11px] text-gray-500">
              Import structured Item Groups, Item Models, Series &amp; MRP/Purchase/Sales prices from a `.json` file.
            </p>
          </div>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-800 px-2 py-1 text-sm cursor-pointer">
            ✕ Close
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          <div className="border border-gray-200 rounded-[4px] p-3.5 bg-[#fafafa] flex items-center justify-between flex-wrap gap-3">
            <input
              type="file"
              accept=".json,application/json"
              onChange={handleFileChange}
              className="text-xs file:mr-3 file:py-1.5 file:px-3 file:rounded-[3px] file:border file:border-gray-300 file:bg-white file:text-xs file:font-medium"
            />
            {meta && (
              <div className="text-xs text-gray-700 flex flex-wrap gap-3">
                <span>Business: <strong>{meta.businessType}</strong></span>
                <span>Purch Disc: <strong>{meta.discounts?.purchaseDiscountPct ?? 0}%</strong></span>
                <span>Sales Disc: <strong>{meta.discounts?.salesDiscountPct ?? 0}%</strong></span>
                <span>Models: <strong>{rows.length}</strong></span>
              </div>
            )}
          </div>

          {rows.length > 0 && (
            <>
              <div className="border border-gray-200 rounded-[4px] p-3 bg-white flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-4">
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input type="radio" checked={groupMode === 'dynamic'} onChange={() => setGroupMode('dynamic')} />
                    Auto Create Groups from JSON
                  </label>
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input type="radio" checked={groupMode === 'manual'} onChange={() => setGroupMode('manual')} />
                    Manual Group
                  </label>
                  {groupMode === 'manual' && (
                    <>
                      <select value={manualGroupId} onChange={(e) => setManualGroupId(e.target.value)} className="border border-gray-300 rounded px-2 py-1 text-xs">
                        <option value="">-- Existing Group --</option>
                        {itemGroups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
                      </select>
                      <input type="text" value={manualGroupName} onChange={(e) => setManualGroupName(e.target.value)} placeholder="Or new group name" disabled={Boolean(manualGroupId)} className="border border-gray-300 rounded px-2 py-1 text-xs" />
                    </>
                  )}
                </div>
                <label className="flex items-center gap-1.5 cursor-pointer text-gray-600">
                  <input type="checkbox" checked={updateExisting} onChange={(e) => setUpdateExisting(e.target.checked)} />
                  Overwrite existing items
                </label>
              </div>

              <div className="border border-gray-300 rounded-[4px] overflow-x-auto max-h-[380px]">
                <table className="w-full text-xs border-collapse">
                  <thead className="bg-[#f0f3f7] sticky top-0 border-b border-gray-300">
                    <tr>
                      <th className="p-2 w-8">
                        <input
                          type="checkbox"
                          checked={rows.length > 0 && rows.every((r) => r.selected)}
                          onChange={(e) => setRows((prev) => prev.map((r) => ({ ...r, selected: e.target.checked })))}
                        />
                      </th>
                      <th className="p-2 text-left">Main Group</th>
                      <th className="p-2 text-left">Item Model</th>
                      <th className="p-2 text-left w-24">Section</th>
                      <th className="p-2 text-left">Series Prices (MRP / Purch / Sales)</th>
                      <th className="p-2 text-left w-20">HSN</th>
                      <th className="p-2 text-left w-16">GST</th>
                      <th className="p-2 text-left w-16">UOM</th>
                      <th className="p-2 w-8">Del</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((r) => (
                      <tr key={r.id} className="border-b border-gray-200 hover:bg-blue-50/20">
                        <td className="p-1.5">
                          <input type="checkbox" checked={r.selected} onChange={(e) => updateField(r.id, 'selected', e.target.checked)} />
                        </td>
                        <td className="p-1">
                          <input value={r.mainGroupName} onChange={(e) => updateField(r.id, 'mainGroupName', e.target.value)} className="w-full border border-gray-200 rounded px-1.5 py-1 text-xs" />
                        </td>
                        <td className="p-1">
                          <input value={r.name} onChange={(e) => updateField(r.id, 'name', e.target.value)} className="w-full border border-gray-200 rounded px-1.5 py-1 text-xs font-medium" />
                        </td>
                        <td className="p-1">
                          <input value={r.specification} onChange={(e) => updateField(r.id, 'specification', e.target.value)} className="w-full border border-gray-200 rounded px-1.5 py-1 text-xs" />
                        </td>
                        <td className="p-1 max-w-[320px]">
                          <div className="flex flex-wrap gap-1">
                            {(r.variants || []).map((v, i) => (
                              <span key={i} className="px-1.5 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-[10px]">
                                <strong>{v.variantName}</strong>: MRP ₹{v.mrp ?? v.salesPrice} (P:₹{v.purchasePrice} / S:₹{v.salesPrice})
                              </span>
                            ))}
                          </div>
                        </td>
                        <td className="p-1"><input value={r.hsn} onChange={(e) => updateField(r.id, 'hsn', e.target.value)} className="w-full border border-gray-200 rounded px-1 py-1 text-xs" /></td>
                        <td className="p-1"><input value={r.gst} onChange={(e) => updateField(r.id, 'gst', e.target.value)} className="w-full border border-gray-200 rounded px-1 py-1 text-xs" /></td>
                        <td className="p-1"><input value={r.uom} onChange={(e) => updateField(r.id, 'uom', e.target.value)} className="w-full border border-gray-200 rounded px-1 py-1 text-xs" /></td>
                        <td className="p-1 text-center">
                          <button type="button" onClick={() => setRows((prev) => prev.filter((x) => x.id !== r.id))} className="text-red-500 cursor-pointer">✕</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>

        <div className="px-5 py-3 bg-[#f5f7fa] border-t border-gray-300 flex items-center justify-between shrink-0">
          <span className="text-xs text-gray-600">{selectedCount} item models selected</span>
          <div className="flex items-center gap-2">
            <button type="button" onClick={onClose} className="px-4 py-1.5 text-xs border border-gray-300 bg-white rounded-[3px] cursor-pointer">Cancel</button>
            <button
              type="button"
              onClick={handleImport}
              disabled={isImporting || selectedCount === 0}
              className="px-4 py-1.5 text-xs bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-medium rounded-[3px] cursor-pointer"
            >
              {isImporting ? 'Importing...' : `Import ${selectedCount} Items to GST App`}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

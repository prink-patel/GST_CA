import React, { useState, useMemo, useEffect } from 'react'
import { toast } from 'react-toastify'
import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs'
import pdfWorkerUrl from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url'
import {
  auditStockCatalog,
  bulkImportItems,
  getOllamaModels,
  getImportHistory
} from '../../services/itemApi'

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl

const GST_SLABS = ['0.00', '0.25', '3.00', '5.00', '18.00', '40.00']
const GEMINI_KEY_STORAGE = 'gst_gemini_api_key'

async function renderPdfPagesLegacy(file, onProgress) {
  const buffer = await file.arrayBuffer()
  const pdf = await pdfjsLib.getDocument({ data: buffer }).promise
  const pageImages = []
  for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
    if (onProgress) onProgress(`Rendering PDF page ${pageNum} of ${pdf.numPages} (fallback OCR)...`)
    const page = await pdf.getPage(pageNum)
    const viewport = page.getViewport({ scale: 2.0 })
    const canvas = document.createElement('canvas')
    canvas.width = Math.floor(viewport.width)
    canvas.height = Math.floor(viewport.height)
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    await page.render({ canvasContext: ctx, viewport }).promise
    pageImages.push(canvas.toDataURL('image/png'))
  }
  return pageImages
}

function readFileAsBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result)
    reader.onerror = () => reject(new Error('Failed to read selected file.'))
    reader.readAsDataURL(file)
  })
}

export default function StockPdfUploadModal({
  isOpen,
  onClose,
  companyId,
  itemGroups = [],
  uomOptions = [],
  onImported
}) {
  const [inputMode, setInputMode] = useState('file') // 'file' | 'text' | 'history'
  const [importHistory, setImportHistory] = useState([])
  const [ocrEngine, setOcrEngine] = useState('auto') // 'auto' | 'local' | 'ollama' | 'vision'
  const [ollamaModels, setOllamaModels] = useState([])
  const [selectedOllamaModel, setSelectedOllamaModel] = useState('qwen2.5:7b')
  const [selectedFile, setSelectedFile] = useState(null)
  const [rawText, setRawText] = useState('')
  const [apiKey, setApiKey] = useState(() => localStorage.getItem(GEMINI_KEY_STORAGE) || '')
  const [showApiKey, setShowApiKey] = useState(false)

  const [isAuditing, setIsAuditing] = useState(false)
  const [auditProgress, setAuditProgress] = useState('')
  const [elapsedSec, setElapsedSec] = useState(0)
  const [isImporting, setIsImporting] = useState(false)
  const [auditResult, setAuditResult] = useState(null)
  const [auditError, setAuditError] = useState('')
  const [showRawText, setShowRawText] = useState(false)

  // Top-level group & series matrix state
  const [groupMode, setGroupMode] = useState('dynamic') // 'dynamic' | 'manual'
  const [manualMainGroupId, setManualMainGroupId] = useState('')
  const [manualInnerGroupId, setManualInnerGroupId] = useState('')
  const [manualGroupName, setManualGroupName] = useState('')
  const [updateExisting, setUpdateExisting] = useState(false)

  // Dynamic Series columns on top-right
  const [seriesCols, setSeriesCols] = useState([])
  const [newSeriesInput, setNewSeriesInput] = useState('')
  const [editingSeriesIdx, setEditingSeriesIdx] = useState(null)
  const [editingSeriesName, setEditingSeriesName] = useState('')

  // Optional admin defaults (never invented!) + MRP Discount %
  const [bulkDefaults, setBulkDefaults] = useState({
    hsn: '',
    gst: '',
    uom: ''
  })
  const [purchaseDiscountPct, setPurchaseDiscountPct] = useState('')
  const [salesDiscountPct, setSalesDiscountPct] = useState('')

  // Matrix rows: 1 row per Item Model (never duplicated per series!)
  const [matrixRows, setMatrixRows] = useState([])

  const mainGroups = useMemo(
    () => itemGroups.filter((g) => !g.parentId && g.status !== 'deleted'),
    [itemGroups]
  )
  const innerGroups = useMemo(() => {
    if (!manualMainGroupId) return itemGroups.filter((g) => g.parentId && g.status !== 'deleted')
    return itemGroups.filter((g) => String(g.parentId) === String(manualMainGroupId) && g.status !== 'deleted')
  }, [itemGroups, manualMainGroupId])

  const matrixStats = useMemo(() => {
    const selected = matrixRows.filter((r) => r.selected)
    let priceCells = 0
    for (const r of selected) {
      for (const s of seriesCols) {
        if (r.prices?.[s] !== '' && r.prices?.[s] !== null && r.prices?.[s] !== undefined) {
          priceCells++
        }
      }
    }
    return {
      totalSelected: selected.length,
      priceCells,
      uncertainRows: selected.filter((r) => (r.uncertainCells?.length || 0) > 0).length
    }
  }, [matrixRows, seriesCols])

  useEffect(() => {
    if (!isAuditing) {
      setElapsedSec(0)
      return undefined
    }
    const timer = setInterval(() => setElapsedSec((s) => s + 1), 1000)
    return () => clearInterval(timer)
  }, [isAuditing])

  useEffect(() => {
    if (ocrEngine === 'ollama') {
      getOllamaModels()
        .then((res) => {
          if (res?.running && Array.isArray(res.models) && res.models.length > 0) {
            setOllamaModels(res.models)
            setSelectedOllamaModel(res.models[0])
          } else {
            setOllamaModels([])
          }
        })
        .catch(() => setOllamaModels([]))
    }
  }, [ocrEngine])

  useEffect(() => {
    if (inputMode === 'history' && companyId) {
      getImportHistory(companyId)
        .then((rows) => setImportHistory(Array.isArray(rows) ? rows : []))
        .catch(() => setImportHistory([]))
    }
  }, [inputMode, companyId])

  if (!isOpen) return null

  const buildMatrixRowsFromResult = (res) => {
    // Prefer canonical matrix from backend
    if (res?.matrix && Array.isArray(res.matrix.items)) {
      const detectedSeries = Array.isArray(res.matrix.series) ? res.matrix.series : []
      setSeriesCols(detectedSeries)
      return res.matrix.items.map((it, idx) => {
        const prices = {}
        for (const s of detectedSeries) {
          const val = it.prices?.[s]
          prices[s] = val === null || val === undefined ? '' : String(val)
        }
        return {
          id: idx + 1,
          selected: true,
          page: it.page || 1,
          mainGroupName: it.main_group || res.matrix.main_group || res.header?.title || 'General',
          innerGroupName: '',
          itemName: it.item_name || '',
          section: it.section || '',
          hsn: '',
          gst: '',
          uom: '',
          textConf: it.text_confidence ?? 90,
          structConf: it.structure_confidence ?? 85,
          mapConf: it.mapping_confidence ?? 90,
          uncertainCells: Array.isArray(it.uncertain_cells) ? it.uncertain_cells : [],
          prices
        }
      })
    }

    // Fallback from GST_INVOICE or flat rows
    if (res?.document_type === 'GST_INVOICE' && res.invoice?.items) {
      setSeriesCols(['Rate'])
      return res.invoice.items.map((it, idx) => ({
        id: idx + 1,
        selected: true,
        page: 1,
        mainGroupName: res.supplier?.name || 'Imported Invoice',
        innerGroupName: '',
        itemName: it.product_name || '',
        section: '',
        hsn: it.hsn_sac || '',
        gst: '',
        uom: it.unit || '',
        textConf: 92,
        structConf: 90,
        mapConf: 90,
        uncertainCells: [],
        prices: { Rate: it.rate != null ? String(it.rate) : '' }
      }))
    }

    const cols = Array.isArray(res?.columns) ? res.columns : []
    const nameCol = cols.find((c) => /particular|item|model|product|desc/i.test(c)) || cols[0] || 'Particulars'
    const secCol = cols.find((c) => /section|size|spec/i.test(c)) || null
    const series = cols.filter((c) => c !== nameCol && c !== secCol)
    setSeriesCols(series)

    return (res?.rows || []).map((r, idx) => {
      const vals = r.values || {}
      const prices = {}
      for (const s of series) {
        const raw = String(vals[s] || '').trim()
        prices[s] = /^[-–—]+$/.test(raw) ? '' : raw
      }
      return {
        id: idx + 1,
        selected: true,
        page: r.page || 1,
        mainGroupName: r.category || res.header?.title || 'General',
        innerGroupName: '',
        itemName: String(vals[nameCol] || '').trim(),
        section: secCol ? String(vals[secCol] || '').trim() : '',
        hsn: '',
        gst: '',
        uom: '',
        textConf: r.text_confidence ?? 90,
        structConf: r.structure_confidence ?? 85,
        mapConf: r.mapping_confidence ?? 90,
        uncertainCells: r.uncertain_cells || [],
        prices
      }
    }).filter((r) => r.itemName)
  }

  const handleRunAudit = async () => {
    if (!companyId) {
      toast.error('Please select an active company first.')
      return
    }
    if (inputMode === 'file' && !selectedFile) {
      toast.error('Please choose a PDF or image file first.')
      return
    }
    if (inputMode === 'text' && !rawText.trim()) {
      toast.error('Please paste CSV or tabular stock text first.')
      return
    }
    if (apiKey.trim()) {
      localStorage.setItem(GEMINI_KEY_STORAGE, apiKey.trim())
    }

    setIsAuditing(true)
    setAuditProgress('')
    setAuditResult(null)
    setAuditError('')
    setMatrixRows([])
    setSeriesCols([])

    try {
      let payload
      if (inputMode === 'text') {
        payload = { companyId, mode: 'text', rawText }
      } else if (ocrEngine === 'auto' || ocrEngine === 'local' || ocrEngine === 'ollama') {
        setAuditProgress(
          ocrEngine === 'auto'
            ? 'Running Smart Auto (PyMuPDF + OpenCV + RapidOCR → Ollama if needed)...'
            : ocrEngine === 'ollama'
              ? `Running PyMuPDF + RapidOCR + Ollama (${selectedOllamaModel})...`
              : 'Running PyMuPDF + RapidOCR + OpenCV...'
        )
        const fileBase64 = await readFileAsBase64(selectedFile)
        payload = {
          companyId,
          mode: ocrEngine,
          model: ocrEngine === 'ollama' ? selectedOllamaModel : undefined,
          fileBase64,
          mimeType: selectedFile.type || (selectedFile.name.toLowerCase().endsWith('.pdf') ? 'application/pdf' : 'image/png')
        }
      } else {
        const fileBase64 = await readFileAsBase64(selectedFile)
        payload = {
          companyId,
          mode: 'vision',
          fileBase64,
          mimeType: selectedFile.type || (selectedFile.name.toLowerCase().endsWith('.pdf') ? 'application/pdf' : 'image/png'),
          apiKey: apiKey.trim() || undefined
        }
      }

      let res = await auditStockCatalog(payload)
      if (res?.needs_page_images && selectedFile) {
        const pageImages = await renderPdfPagesLegacy(selectedFile, setAuditProgress)
        setAuditProgress(`Running Tesseract OCR on ${pageImages.length} page(s)...`)
        res = await auditStockCatalog({
          companyId,
          mode: ocrEngine === 'ollama' ? 'ollama' : 'auto',
          model: ocrEngine === 'ollama' ? selectedOllamaModel : undefined,
          pageImages,
          mimeType: 'application/pdf'
        })
      }

      setAuditResult(res)
      if (res.status === 'REJECTED') {
        toast.error(res.rejection_reason || 'Document rejected by quality gate.')
        return
      }

      const built = buildMatrixRowsFromResult(res)
      setMatrixRows(built)
      toast.success(`Extracted ${built.length} unique item models across ${res.matrix?.series?.length || 0} series.`)
    } catch (err) {
      const msg = err.message || 'Audit failed.'
      setAuditError(msg)
      if (msg.includes('GEMINI_API_KEY')) setShowApiKey(true)
      toast.error(msg)
    } finally {
      setIsAuditing(false)
      setAuditProgress('')
    }
  }

  // Dynamic Series Management (add, rename, remove, reorder)
  const handleAddSeries = () => {
    const clean = newSeriesInput.trim()
    if (!clean) return
    if (seriesCols.some((s) => s.toLowerCase() === clean.toLowerCase())) {
      toast.warn(`Series "${clean}" already exists.`)
      return
    }
    setSeriesCols((prev) => [...prev, clean])
    setNewSeriesInput('')
  }

  const handleMoveSeries = (idx, dir) => {
    const target = idx + dir
    if (target < 0 || target >= seriesCols.length) return
    setSeriesCols((prev) => {
      const next = [...prev]
      const [moved] = next.splice(idx, 1)
      next.splice(target, 0, moved)
      return next
    })
  }

  const handleRemoveSeries = (sName) => {
    setSeriesCols((prev) => prev.filter((s) => s !== sName))
  }

  const handleCommitRenameSeries = (idx) => {
    const oldName = seriesCols[idx]
    const nextName = editingSeriesName.trim()
    if (!nextName || nextName === oldName) {
      setEditingSeriesIdx(null)
      return
    }
    setSeriesCols((prev) => prev.map((s, i) => (i === idx ? nextName : s)))
    setMatrixRows((prev) =>
      prev.map((r) => {
        const nextPrices = { ...r.prices }
        nextPrices[nextName] = nextPrices[oldName] ?? ''
        delete nextPrices[oldName]
        return { ...r, prices: nextPrices }
      })
    )
    setEditingSeriesIdx(null)
  }

  const updateRowField = (rowId, field, value) => {
    setMatrixRows((prev) => prev.map((r) => (r.id === rowId ? { ...r, [field]: value } : r)))
  }

  const updateRowPrice = (rowId, seriesName, value) => {
    setMatrixRows((prev) =>
      prev.map((r) =>
        r.id === rowId
          ? {
              ...r,
              prices: { ...r.prices, [seriesName]: value },
              uncertainCells: (r.uncertainCells || []).filter((c) => c !== seriesName)
            }
          : r
      )
    )
  }

  const applyAdminDefaults = (overwriteAll = false) => {
    if (!bulkDefaults.hsn && !bulkDefaults.gst && !bulkDefaults.uom) {
      toast.info('Enter at least one default (HSN, GST %, or UOM) to apply.')
      return
    }
    setMatrixRows((prev) =>
      prev.map((r) => ({
        ...r,
        hsn: bulkDefaults.hsn && (overwriteAll || !r.hsn) ? bulkDefaults.hsn : r.hsn,
        gst: bulkDefaults.gst && (overwriteAll || !r.gst) ? bulkDefaults.gst : r.gst,
        uom: bulkDefaults.uom && (overwriteAll || !r.uom) ? bulkDefaults.uom : r.uom
      }))
    )
    toast.info(overwriteAll ? 'Applied configured defaults to all rows.' : 'Filled blank fields with configured defaults.')
  }

  const handleImport = async () => {
    const selected = matrixRows.filter((r) => r.selected && r.itemName.trim())
    if (selected.length === 0) {
      toast.error('Select at least one item model to import.')
      return
    }
    if (groupMode === 'manual' && !manualMainGroupId && !manualInnerGroupId && !manualGroupName.trim()) {
      toast.error('Select an existing Main/Inner Group or enter a new Group Name.')
      return
    }

    const invalidHsnRow = selected.find(
      (r) => r.hsn && !/^\d{4}$|^\d{6}$|^\d{8}$/.test(String(r.hsn).trim())
    )
    if (invalidHsnRow) {
      toast.error(`Row "${invalidHsnRow.itemName}": HSN must be 4, 6, or 8 digits (or leave blank).`)
      return
    }

    setIsImporting(true)
    try {
      const purchDisc = Number(purchaseDiscountPct) || 0
      const salesDisc = Number(salesDiscountPct) || 0
      const calcDisc = (mrpNum, discPct) => Math.round(mrpNum * (1 - discPct / 100) * 100) / 100

      const manualGroupIdToUse = manualInnerGroupId || manualMainGroupId || null
      const res = await bulkImportItems({
        companyId,
        fileName: selectedFile?.name || 'Manual / Text Price List',
        engineUsed: auditResult?.engine_used || ocrEngine,
        totalExtractedCount: matrixRows.length,
        groupMode,
        manualGroupId: manualGroupIdToUse,
        manualGroupName: manualGroupName.trim() || null,
        updateExisting,
        items: selected.map((r) => {
          const variants = seriesCols
            .map((sName) => {
              const rawP = String(r.prices?.[sName] ?? '').trim()
              if (!rawP || /^[-–—]+$/.test(rawP)) return null
              const mrpNum = Number(rawP)
              if (!Number.isFinite(mrpNum)) return null
              return {
                variantName: sName,
                displayName: `${r.itemName} ${sName}`.trim(),
                mrp: mrpNum,
                purchasePrice: calcDisc(mrpNum, purchDisc),
                salesPrice: calcDisc(mrpNum, salesDisc),
                opQty: 0,
                active: true
              }
            })
            .filter(Boolean)

          return {
            name: r.itemName.trim(),
            specification: r.section || null,
            hsn: r.hsn || null,
            gst: r.gst || undefined,
            uom: r.uom || undefined,
            mrp: variants[0]?.mrp ?? null,
            purchasePrice: variants[0]?.purchasePrice ?? null,
            salesPrice: variants[0]?.salesPrice ?? null,
            mainGroupName: r.mainGroupName || null,
            innerGroupName: r.innerGroupName || null,
            groupId: groupMode === 'manual' ? manualGroupIdToUse : null,
            page: r.page || 1,
            confidence: r.textConf || 90,
            validationStatus: (r.uncertainCells?.length || 0) > 0 ? 'REVIEW_REQUIRED' : 'APPROVED',
            variants
          }
        })
      })

      toast.success(
        `Saved ${res.createdCount} item models, ${res.variantsCreated || 0} series-price mappings, ${res.groupsCreated} groups (Import #${res.importId}).`
      )
      if (onImported) onImported(res)
      onClose()
    } catch (err) {
      toast.error(err.message || 'Bulk import failed.')
    } finally {
      setIsImporting(false)
    }
  }

  const statusBadgeClass =
    auditResult?.status === 'VERIFIED'
      ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
      : auditResult?.status === 'REVIEW_REQUIRED'
        ? 'bg-amber-100 text-amber-800 border-amber-300'
        : 'bg-red-100 text-red-800 border-red-300'

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-3">
      <div className="bg-white w-full max-w-[1280px] max-h-[94vh] rounded-[4px] shadow-2xl border border-gray-300 flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-5 py-3 bg-[#f5f7fa] border-b border-gray-300 flex items-center justify-between shrink-0">
          <div>
            <h3 className="text-[15px] font-semibold text-gray-800">
              Price List OCR &amp; Item Matrix Importer
            </h3>
            <p className="text-[11px] text-gray-500">
              Document: <strong>{selectedFile?.name || 'None selected'}</strong> · Date: <strong>{new Date().toLocaleDateString()}</strong>
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-gray-800 px-2 py-1 text-sm font-medium cursor-pointer"
          >
            ✕ Close
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {/* Source & Engine Controls */}
          <div className="border border-gray-200 rounded-[4px] p-3.5 bg-[#fafafa] space-y-2.5">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setInputMode('file')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-[3px] border cursor-pointer ${
                    inputMode === 'file' ? 'bg-[#005fb8] text-white border-[#00509e]' : 'bg-white text-gray-700 border-gray-300'
                  }`}
                >
                  PDF / Image Upload
                </button>
                <button
                  type="button"
                  onClick={() => setInputMode('text')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-[3px] border cursor-pointer ${
                    inputMode === 'text' ? 'bg-[#005fb8] text-white border-[#00509e]' : 'bg-white text-gray-700 border-gray-300'
                  }`}
                >
                  Paste CSV / Text
                </button>
                <button
                  type="button"
                  onClick={() => setInputMode('history')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-[3px] border cursor-pointer ${
                    inputMode === 'history' ? 'bg-[#005fb8] text-white border-[#00509e]' : 'bg-white text-gray-700 border-gray-300'
                  }`}
                >
                  Import History
                </button>
              </div>

              {inputMode === 'file' && (
                <div className="flex flex-wrap items-center gap-3 text-xs">
                  <label className="flex items-center gap-1 cursor-pointer">
                    <input type="radio" checked={ocrEngine === 'auto'} onChange={() => { setOcrEngine('auto'); setShowApiKey(false) }} />
                    <span className="font-semibold text-emerald-700">Auto Hybrid (Local OCR + Ollama)</span>
                  </label>
                  <label className="flex items-center gap-1 cursor-pointer">
                    <input type="radio" checked={ocrEngine === 'local'} onChange={() => { setOcrEngine('local'); setShowApiKey(false) }} />
                    <span className="text-gray-700">Local OCR Only</span>
                  </label>
                  <label className="flex items-center gap-1 cursor-pointer">
                    <input type="radio" checked={ocrEngine === 'ollama'} onChange={() => { setOcrEngine('ollama'); setShowApiKey(false) }} />
                    <span className="text-blue-700 font-medium">Ollama LLM</span>
                  </label>
                  <label className="flex items-center gap-1 cursor-pointer">
                    <input type="radio" checked={ocrEngine === 'vision'} onChange={() => { setOcrEngine('vision'); setShowApiKey(true) }} />
                    <span className="text-gray-600">Gemini (Optional)</span>
                  </label>
                </div>
              )}
            </div>

            {inputMode === 'file' && ocrEngine === 'ollama' && (
              <div className="flex items-center gap-2 bg-blue-50/70 p-2 border border-blue-200 rounded-[3px] text-xs">
                <span className="font-medium text-blue-900">Ollama Model:</span>
                {ollamaModels.length > 0 ? (
                  <select value={selectedOllamaModel} onChange={(e) => setSelectedOllamaModel(e.target.value)} className="border border-blue-300 rounded px-2 py-0.5 bg-white text-xs">
                    {ollamaModels.map((m) => <option key={m} value={m}>{m}</option>)}
                  </select>
                ) : (
                  <input type="text" value={selectedOllamaModel} onChange={(e) => setSelectedOllamaModel(e.target.value)} className="border border-blue-300 rounded px-2 py-0.5 bg-white text-xs w-40" />
                )}
                <span className="text-[11px] text-blue-800">
                  {ollamaModels.length > 0 ? `Connected (${ollamaModels.length} models)` : 'Run Ollama on http://localhost:11434'}
                </span>
              </div>
            )}

            {inputMode === 'file' && showApiKey && (
              <div className="flex items-center gap-2 bg-white p-2 border border-gray-200 rounded-[3px]">
                <label className="text-[11px] font-medium text-gray-700">Gemini API Key:</label>
                <input type="password" value={apiKey} onChange={(e) => setApiKey(e.target.value)} placeholder="Optional" className="flex-1 border border-gray-300 rounded-[3px] px-2 py-1 text-xs" />
              </div>
            )}

            {inputMode === 'history' ? (
              <div className="bg-white border border-gray-200 rounded-[3px] overflow-x-auto max-h-60">
                <table className="w-full text-xs border-collapse">
                  <thead className="bg-gray-100 border-b border-gray-200">
                    <tr>
                      <th className="p-2 text-left">ID</th>
                      <th className="p-2 text-left">File Name</th>
                      <th className="p-2 text-left">Date</th>
                      <th className="p-2 text-left">Engine</th>
                      <th className="p-2 text-right">Models</th>
                      <th className="p-2 text-right">Saved</th>
                    </tr>
                  </thead>
                  <tbody>
                    {importHistory.length === 0 ? (
                      <tr><td colSpan={6} className="p-4 text-center text-gray-400">No import history yet.</td></tr>
                    ) : importHistory.map((h) => (
                      <tr key={h.id} className="border-b border-gray-100">
                        <td className="p-2">#{h.id}</td>
                        <td className="p-2 font-medium">{h.fileName}</td>
                        <td className="p-2">{new Date(h.importDate).toLocaleString()}</td>
                        <td className="p-2 font-mono text-[11px]">{h.engineUsed || '-'}</td>
                        <td className="p-2 text-right">{h.totalRecords}</td>
                        <td className="p-2 text-right font-semibold text-emerald-700">{h.approvedRecords}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : inputMode === 'file' ? (
              <div className="flex items-center gap-3 flex-wrap">
                <input
                  type="file"
                  accept=".pdf,image/png,image/jpeg,image/webp"
                  onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                  className="text-xs file:mr-3 file:py-1.5 file:px-3 file:rounded-[3px] file:border file:border-gray-300 file:bg-white file:text-xs file:font-medium"
                />
                {selectedFile && (
                  <span className="text-xs text-gray-600">
                    <strong>{selectedFile.name}</strong> ({Math.round(selectedFile.size / 1024)} KB)
                  </span>
                )}
                <button
                  type="button"
                  onClick={handleRunAudit}
                  disabled={isAuditing || !selectedFile}
                  className="ml-auto px-4 py-1.5 bg-[#005fb8] hover:bg-[#004a91] disabled:opacity-50 text-white text-xs font-medium rounded-[3px] cursor-pointer"
                >
                  {isAuditing ? (auditProgress || 'Extracting Matrix...') : 'Extract & Audit Price Matrix'}
                </button>
              </div>
            ) : (
              <div className="space-y-2">
                <textarea
                  rows={4}
                  value={rawText}
                  onChange={(e) => setRawText(e.target.value)}
                  placeholder="Paste CSV or tab-separated price list..."
                  className="w-full border border-gray-300 rounded-[3px] p-2 text-xs font-mono"
                />
                <div className="flex justify-end">
                  <button type="button" onClick={handleRunAudit} disabled={isAuditing || !rawText.trim()} className="px-4 py-1.5 bg-[#005fb8] text-white text-xs font-medium rounded-[3px] cursor-pointer">
                    Parse Matrix
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Loading Bar */}
          {isAuditing && (
            <div className="border border-blue-200 bg-blue-50/80 rounded-[4px] p-3 space-y-1.5">
              <div className="flex items-center justify-between text-xs text-blue-900 font-medium">
                <span>{auditProgress || 'Extracting & auditing price matrix...'}</span>
                <span className="tabular-nums text-[11px] text-blue-700">{elapsedSec}s elapsed</span>
              </div>
              <div className="w-full h-2.5 bg-blue-100 rounded-full overflow-hidden border border-blue-200">
                <div className="h-full bg-gradient-to-r from-[#005fb8] via-emerald-500 to-[#005fb8] transition-all duration-700 animate-pulse" style={{ width: `${Math.min(94, 18 + elapsedSec * 5)}%` }} />
              </div>
            </div>
          )}

          {auditError && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-[4px] text-xs text-red-800">
              <strong>Audit Error:</strong> {auditError}
            </div>
          )}

          {auditResult && (
            <div className="border border-gray-200 rounded-[4px] p-3 bg-white flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-2">
                <span className={`px-2 py-0.5 text-xs font-semibold border rounded-[3px] ${statusBadgeClass}`}>{auditResult.status}</span>
                {auditResult.header?.company && <span className="text-xs font-medium text-gray-800">{auditResult.header.company}</span>}
                {auditResult.warnings?.length > 0 && (
                  <span className="text-[11px] text-amber-800">{auditResult.warnings[0]}</span>
                )}
              </div>
              {auditResult.raw_text?.length > 0 && (
                <button type="button" onClick={() => setShowRawText((v) => !v)} className="text-xs text-[#005fb8] hover:underline cursor-pointer">
                  {showRawText ? 'Hide Raw OCR' : `View Raw OCR (${auditResult.raw_text.length} pages)`}
                </button>
              )}
            </div>
          )}

          {showRawText && auditResult?.raw_text && (
            <pre className="max-h-36 overflow-y-auto bg-gray-900 text-gray-100 p-2.5 rounded-[3px] text-[11px] font-mono whitespace-pre-wrap">
              {auditResult.raw_text.map((p) => `--- Page ${p.page} ---\n${(p.lines || []).join('\n')}`).join('\n\n')}
            </pre>
          )}

          {/* Top Section: Group Selection (Left) + Dynamic Series Configuration (Right) */}
          {matrixRows.length > 0 && (
            <>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                {/* Left: Main Group & Inner Group Selection */}
                <div className="border border-gray-200 rounded-[4px] p-3 bg-white space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-gray-800">Group Assignment</span>
                    <div className="flex items-center gap-3 text-xs">
                      <label className="flex items-center gap-1 cursor-pointer">
                        <input type="radio" checked={groupMode === 'dynamic'} onChange={() => setGroupMode('dynamic')} />
                        Auto from PDF Headings
                      </label>
                      <label className="flex items-center gap-1 cursor-pointer">
                        <input type="radio" checked={groupMode === 'manual'} onChange={() => setGroupMode('manual')} />
                        Manual Group
                      </label>
                    </div>
                  </div>

                  {groupMode === 'manual' && (
                    <div className="grid grid-cols-3 gap-2">
                      <select value={manualMainGroupId} onChange={(e) => { setManualMainGroupId(e.target.value); setManualInnerGroupId('') }} className="border border-gray-300 rounded-[3px] px-2 py-1 text-xs bg-white">
                        <option value="">-- Main Group --</option>
                        {mainGroups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
                      </select>
                      <select value={manualInnerGroupId} onChange={(e) => setManualInnerGroupId(e.target.value)} className="border border-gray-300 rounded-[3px] px-2 py-1 text-xs bg-white">
                        <option value="">-- Inner Group (Opt.) --</option>
                        {innerGroups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
                      </select>
                      <input type="text" value={manualGroupName} onChange={(e) => setManualGroupName(e.target.value)} placeholder="Or new group name" disabled={Boolean(manualMainGroupId || manualInnerGroupId)} className="border border-gray-300 rounded-[3px] px-2 py-1 text-xs disabled:bg-gray-100" />
                    </div>
                  )}

                  {/* MRP Discount % Controls (Purchase & Sales Price from List MRP) */}
                  <div className="grid grid-cols-2 gap-2 pt-1 bg-emerald-50/70 border border-emerald-200 rounded-[3px] p-2">
                    <div>
                      <label className="block text-[10px] font-semibold text-emerald-900 mb-0.5">
                        Purchase Discount % (from MRP)
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        max="100"
                        value={purchaseDiscountPct}
                        onChange={(e) => setPurchaseDiscountPct(e.target.value)}
                        placeholder="e.g. 40 (0% = MRP)"
                        className="w-full border border-emerald-300 rounded-[3px] px-2 py-1 text-xs bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold text-emerald-900 mb-0.5">
                        Sales Discount % (from MRP)
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        max="100"
                        value={salesDiscountPct}
                        onChange={(e) => setSalesDiscountPct(e.target.value)}
                        placeholder="e.g. 25 (0% = MRP)"
                        className="w-full border border-emerald-300 rounded-[3px] px-2 py-1 text-xs bg-white"
                      />
                    </div>
                    <div className="col-span-2 text-[10px] text-emerald-800">
                      Example for MRP ₹1,000 → Purchase: <strong>₹{Math.round(1000 * (1 - (Number(purchaseDiscountPct) || 0) / 100) * 100) / 100}</strong> · Sales: <strong>₹{Math.round(1000 * (1 - (Number(salesDiscountPct) || 0) / 100) * 100) / 100}</strong>
                    </div>
                  </div>

                  {/* Optional Admin Defaults (never auto-filled!) */}
                  <div className="grid grid-cols-5 gap-1.5 pt-1 items-center">
                    <input type="text" value={bulkDefaults.hsn} onChange={(e) => setBulkDefaults((d) => ({ ...d, hsn: e.target.value }))} placeholder="Opt. HSN" className="border border-gray-300 rounded-[3px] px-2 py-1 text-xs" />
                    <select value={bulkDefaults.gst} onChange={(e) => setBulkDefaults((d) => ({ ...d, gst: e.target.value }))} className="border border-gray-300 rounded-[3px] px-1.5 py-1 text-xs bg-white">
                      <option value="">Opt. GST %</option>
                      {GST_SLABS.map((s) => <option key={s} value={s}>{s}%</option>)}
                    </select>
                    <input type="text" list="matrix-uom-list" value={bulkDefaults.uom} onChange={(e) => setBulkDefaults((d) => ({ ...d, uom: e.target.value }))} placeholder="Opt. UOM" className="border border-gray-300 rounded-[3px] px-2 py-1 text-xs" />
                    <datalist id="matrix-uom-list">
                      {uomOptions.map((u) => <option key={u.value} value={u.value} />)}
                    </datalist>
                    <button type="button" onClick={() => applyAdminDefaults(false)} className="px-2 py-1 text-[11px] bg-white border border-gray-300 rounded-[3px] hover:bg-gray-50 cursor-pointer">
                      Fill Blank
                    </button>
                    <button type="button" onClick={() => applyAdminDefaults(true)} className="px-2 py-1 text-[11px] bg-gray-800 text-white rounded-[3px] hover:bg-gray-900 cursor-pointer">
                      Apply All
                    </button>
                  </div>

                  <label className="flex items-center gap-2 text-[11px] text-gray-600 cursor-pointer">
                    <input type="checkbox" checked={updateExisting} onChange={(e) => setUpdateExisting(e.target.checked)} />
                    Overwrite existing item prices if model name already exists (otherwise keep existing prices)
                  </label>
                </div>

                {/* Right: Dynamic Series Configuration */}
                <div className="border border-blue-200 rounded-[4px] p-3 bg-blue-50/30 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#005fb8]">
                      Detected Series Columns ({seriesCols.length}) — Add, Rename, Reorder, Remove
                    </span>
                    <div className="flex items-center gap-1">
                      <input
                        type="text"
                        value={newSeriesInput}
                        onChange={(e) => setNewSeriesInput(e.target.value)}
                        onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleAddSeries() } }}
                        placeholder="New series..."
                        className="border border-gray-300 rounded-[3px] px-2 py-0.5 text-xs w-28 bg-white"
                      />
                      <button type="button" onClick={handleAddSeries} className="px-2 py-0.5 text-xs bg-[#005fb8] text-white rounded-[3px] cursor-pointer">
                        + Add
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {seriesCols.map((sName, idx) => (
                      <div key={`${sName}-${idx}`} className="inline-flex items-center gap-1 bg-white border border-blue-200 rounded-[3px] px-1.5 py-0.5 text-[11px]">
                        <button type="button" onClick={() => handleMoveSeries(idx, -1)} disabled={idx === 0} className="text-gray-400 hover:text-gray-700 disabled:opacity-30 cursor-pointer" title="Move left">‹</button>
                        {editingSeriesIdx === idx ? (
                          <input
                            type="text"
                            value={editingSeriesName}
                            onChange={(e) => setEditingSeriesName(e.target.value)}
                            onBlur={() => handleCommitRenameSeries(idx)}
                            onKeyDown={(e) => { if (e.key === 'Enter') handleCommitRenameSeries(idx) }}
                            autoFocus
                            className="w-16 border border-blue-400 rounded px-1 text-[11px]"
                          />
                        ) : (
                          <span
                            onDoubleClick={() => { setEditingSeriesIdx(idx); setEditingSeriesName(sName) }}
                            className="font-semibold text-gray-800 cursor-pointer"
                            title="Double-click to rename"
                          >
                            {sName}
                          </span>
                        )}
                        <button type="button" onClick={() => handleMoveSeries(idx, 1)} disabled={idx === seriesCols.length - 1} className="text-gray-400 hover:text-gray-700 disabled:opacity-30 cursor-pointer" title="Move right">›</button>
                        <button type="button" onClick={() => handleRemoveSeries(sName)} className="text-red-400 hover:text-red-700 ml-0.5 cursor-pointer" title="Remove series">✕</button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Price Matrix Table */}
              <div className="border border-gray-300 rounded-[4px] overflow-x-auto max-h-[360px]">
                <table className="w-full text-xs border-collapse">
                  <thead className="bg-[#f0f3f7] sticky top-0 z-10 border-b border-gray-300">
                    <tr>
                      <th className="p-2 text-left w-7">
                        <input
                          type="checkbox"
                          checked={matrixRows.length > 0 && matrixRows.every((r) => r.selected)}
                          onChange={(e) => setMatrixRows((prev) => prev.map((r) => ({ ...r, selected: e.target.checked })))}
                        />
                      </th>
                      <th className="p-2 text-left min-w-[140px]">Main Group</th>
                      <th className="p-2 text-left min-w-[150px]">Item Model *</th>
                      <th className="p-2 text-left w-20">Section</th>
                      {seriesCols.map((sName) => (
                        <th key={sName} className="p-2 text-right min-w-[74px] bg-blue-50/70 text-[#005fb8] font-semibold">
                          {sName}
                        </th>
                      ))}
                      <th className="p-2 text-left w-20">HSN</th>
                      <th className="p-2 text-left w-20">GST %</th>
                      <th className="p-2 text-left w-16">UOM</th>
                      <th className="p-2 text-center w-16">Conf</th>
                      <th className="p-2 text-center w-8">Del</th>
                    </tr>
                  </thead>
                  <tbody>
                    {matrixRows.map((row) => (
                      <tr key={row.id} className="border-b border-gray-200 hover:bg-blue-50/20">
                        <td className="p-1.5">
                          <input type="checkbox" checked={row.selected} onChange={(e) => updateRowField(row.id, 'selected', e.target.checked)} />
                        </td>
                        <td className="p-1">
                          <input
                            type="text"
                            value={row.mainGroupName}
                            onChange={(e) => updateRowField(row.id, 'mainGroupName', e.target.value)}
                            disabled={groupMode === 'manual'}
                            className="w-full border border-gray-200 rounded-[2px] px-1.5 py-1 text-xs disabled:bg-gray-100"
                          />
                        </td>
                        <td className="p-1">
                          <input
                            type="text"
                            value={row.itemName}
                            onChange={(e) => updateRowField(row.id, 'itemName', e.target.value)}
                            className={`w-full border rounded-[2px] px-1.5 py-1 text-xs font-medium ${!row.itemName ? 'border-red-400 bg-red-50' : 'border-gray-200'}`}
                          />
                        </td>
                        <td className="p-1">
                          <input
                            type="text"
                            value={row.section}
                            onChange={(e) => updateRowField(row.id, 'section', e.target.value)}
                            className="w-full border border-gray-200 rounded-[2px] px-1.5 py-1 text-xs"
                          />
                        </td>
                        {seriesCols.map((sName) => {
                          const isUncertain = row.uncertainCells?.includes(sName)
                          return (
                            <td key={sName} className="p-1">
                              <input
                                type="text"
                                value={row.prices?.[sName] ?? ''}
                                onChange={(e) => updateRowPrice(row.id, sName, e.target.value)}
                                placeholder="-"
                                className={`w-full border rounded-[2px] px-1.5 py-1 text-xs text-right tabular-nums ${
                                  isUncertain ? 'border-amber-400 bg-amber-50 font-semibold' : 'border-gray-200'
                                }`}
                              />
                            </td>
                          )
                        })}
                        <td className="p-1">
                          <input type="text" value={row.hsn} onChange={(e) => updateRowField(row.id, 'hsn', e.target.value)} placeholder="-" className="w-full border border-gray-200 rounded-[2px] px-1 py-1 text-xs" />
                        </td>
                        <td className="p-1">
                          <select value={row.gst} onChange={(e) => updateRowField(row.id, 'gst', e.target.value)} className="w-full border border-gray-200 rounded-[2px] px-1 py-1 text-xs">
                            <option value="">-</option>
                            {GST_SLABS.map((s) => <option key={s} value={s}>{s}%</option>)}
                          </select>
                        </td>
                        <td className="p-1">
                          <input type="text" value={row.uom} onChange={(e) => updateRowField(row.id, 'uom', e.target.value)} placeholder="-" className="w-full border border-gray-200 rounded-[2px] px-1 py-1 text-xs" />
                        </td>
                        <td className="p-1 text-center text-[10px] text-gray-600" title={`Text ${row.textConf}% / Struct ${row.structConf}% / Map ${row.mapConf}%`}>
                          {row.textConf}% / {row.structConf}%
                        </td>
                        <td className="p-1 text-center">
                          <button type="button" onClick={() => setMatrixRows((prev) => prev.filter((x) => x.id !== row.id))} className="text-red-500 hover:text-red-700 cursor-pointer">
                            ✕
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 bg-[#f5f7fa] border-t border-gray-300 flex items-center justify-between shrink-0">
          <span className="text-xs text-gray-600">
            {matrixRows.length > 0
              ? `${matrixStats.totalSelected} unique item models · ${matrixStats.priceCells} series prices · ${matrixStats.uncertainRows} rows flagged for review`
              : 'Upload a price-list PDF/Image to extract the matrix.'}
          </span>
          <div className="flex items-center gap-2">
            <button type="button" onClick={onClose} className="px-4 py-1.5 text-xs border border-gray-300 bg-white rounded-[3px] hover:bg-gray-50 cursor-pointer">
              Cancel
            </button>
            <button
              type="button"
              onClick={handleImport}
              disabled={isImporting || matrixStats.totalSelected === 0}
              className="px-4 py-1.5 text-xs bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-medium rounded-[3px] cursor-pointer"
            >
              {isImporting ? 'Saving Matrix...' : `Import ${matrixStats.totalSelected} Items (${matrixStats.priceCells} Prices)`}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

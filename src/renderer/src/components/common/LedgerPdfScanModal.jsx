import React, { useState, useEffect } from 'react'
import { toast } from 'react-toastify'
import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs'
import pdfWorkerUrl from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url'
import { scanPartyDocument, createLedger } from '../../services/ledgerApi'
import { getOllamaModels } from '../../services/itemApi'

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl

async function renderPdfPagesLegacy(file) {
  const buffer = await file.arrayBuffer()
  const pdf = await pdfjsLib.getDocument({ data: buffer }).promise
  const pageImages = []
  for (let pageNum = 1; pageNum <= Math.min(pdf.numPages, 3); pageNum++) {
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

export default function LedgerPdfScanModal({
  isOpen,
  onClose,
  companyId,
  onApplyToForm,
  onSaved
}) {
  const [selectedFile, setSelectedFile] = useState(null)
  const [defaultGroup, setDefaultGroup] = useState('Sundry Creditors')
  const [ocrEngine, setOcrEngine] = useState('auto')
  const [ollamaModels, setOllamaModels] = useState([])
  const [selectedOllamaModel, setSelectedOllamaModel] = useState('qwen2.5:7b')
  const [isScanning, setIsScanning] = useState(false)
  const [elapsedSec, setElapsedSec] = useState(0)
  const [isSaving, setIsSaving] = useState(false)
  const [scanResult, setScanResult] = useState(null)
  const [fields, setFields] = useState(null)
  const [showRaw, setShowRaw] = useState(false)

  useEffect(() => {
    if (!isScanning) {
      setElapsedSec(0)
      return undefined
    }
    const timer = setInterval(() => setElapsedSec((s) => s + 1), 1000)
    return () => clearInterval(timer)
  }, [isScanning])

  useEffect(() => {
    if (ocrEngine === 'ollama') {
      getOllamaModels()
        .then((res) => {
          if (res?.running && res.models?.length > 0) {
            setOllamaModels(res.models)
            setSelectedOllamaModel(res.models[0])
          }
        })
        .catch(() => {})
    }
  }, [ocrEngine])

  if (!isOpen) return null

  const handleScan = async () => {
    if (!companyId || !selectedFile) {
      toast.error('Please select a PDF or image file.')
      return
    }
    setIsScanning(true)
    setScanResult(null)
    setFields(null)

    try {
      const fileBase64 = await readFileAsBase64(selectedFile)
      const mimeType = selectedFile.type || (selectedFile.name.toLowerCase().endsWith('.pdf') ? 'application/pdf' : 'image/png')

      let res = await scanPartyDocument({
        companyId,
        fileBase64,
        mimeType,
        defaultGroup,
        mode: ocrEngine,
        model: ocrEngine === 'ollama' ? selectedOllamaModel : undefined
      })

      if (res?.needs_page_images) {
        const pageImages = await renderPdfPagesLegacy(selectedFile)
        res = await scanPartyDocument({
          companyId,
          pageImages,
          mimeType: 'application/pdf',
          defaultGroup,
          mode: ocrEngine,
          model: ocrEngine === 'ollama' ? selectedOllamaModel : undefined
        })
      }

      if (res.status === 'REJECTED') {
        toast.error(res.rejection_reason || 'Could not read document clearly.')
        return
      }

      setScanResult(res)
      setFields({ ...res.extracted, group: defaultGroup })
      toast.success(`Party details extracted (${res.engine_used || ocrEngine}).`)
    } catch (err) {
      toast.error(err.message || 'Party PDF scan failed.')
    } finally {
      setIsScanning(false)
    }
  }

  const updateField = (key, value) => {
    setFields((prev) => ({ ...prev, [key]: value }))
  }

  const handleSaveDirectly = async () => {
    if (!fields?.name?.trim()) {
      toast.warn('Party / Ledger Name is required.')
      return
    }
    setIsSaving(true)
    try {
      const created = await createLedger({
        companyId,
        name: fields.name.trim(),
        shortName: fields.shortName || null,
        group: fields.group || defaultGroup,
        regType: fields.regType || (fields.gstin ? 'Regular' : 'Unregistered'),
        gstin: fields.gstin || null,
        pan: fields.pan || null,
        address: fields.address || null,
        city: fields.city || null,
        state: fields.state || null,
        mobile: fields.mobile || null,
        contactPerson: fields.contactPerson || null,
        email: fields.email || null,
        accountNo: fields.accountNo || null,
        ifscCode: fields.ifscCode || null,
        upiCode: fields.upiCode || null,
        status: 'active'
      })
      toast.success(`Saved ${created.name} under ${created.group}!`)
      if (onSaved) onSaved(created)
      onClose()
    } catch (err) {
      toast.error(err.message || 'Failed to save ledger.')
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
      <div className="bg-white w-full max-w-[900px] max-h-[90vh] rounded-[4px] shadow-2xl border border-gray-300 flex flex-col overflow-hidden">
        <div className="px-5 py-3 bg-[#f5f7fa] border-b border-gray-300 flex items-center justify-between shrink-0">
          <div>
            <h3 className="text-[15px] font-semibold text-gray-800">
              Scan Party PDF / Image (Sundry Creditor &amp; Debtor Auto-Fill)
            </h3>
            <p className="text-[11px] text-gray-500">
              Uses Local OCR (PyMuPDF + RapidOCR) + Ollama to extract GSTIN, PAN, Address, Contact &amp; Bank details.
            </p>
          </div>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-800 px-2 py-1 text-sm cursor-pointer">
            ✕ Close
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          <div className="border border-gray-200 rounded-[4px] p-3.5 bg-[#fafafa] space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 text-xs">
                <label className="font-semibold text-gray-700">Party Type:</label>
                <select
                  value={defaultGroup}
                  onChange={(e) => {
                    setDefaultGroup(e.target.value)
                    if (fields) updateField('group', e.target.value)
                  }}
                  className="border border-gray-300 rounded-[3px] px-2 py-1 text-xs bg-white font-medium"
                >
                  <option value="Sundry Creditors">Sundry Creditors (Supplier / Purchase Party)</option>
                  <option value="Sundry Debtors">Sundry Debtors (Customer / Sales Party)</option>
                </select>
              </div>

              <div className="flex items-center gap-3 text-xs">
                <label className="flex items-center gap-1 cursor-pointer">
                  <input type="radio" checked={ocrEngine === 'auto'} onChange={() => setOcrEngine('auto')} />
                  <span className="font-semibold text-emerald-700">Auto Hybrid (OCR + Ollama)</span>
                </label>
                <label className="flex items-center gap-1 cursor-pointer">
                  <input type="radio" checked={ocrEngine === 'local'} onChange={() => setOcrEngine('local')} />
                  <span>Local OCR</span>
                </label>
                <label className="flex items-center gap-1 cursor-pointer">
                  <input type="radio" checked={ocrEngine === 'ollama'} onChange={() => setOcrEngine('ollama')} />
                  <span className="text-blue-700">Ollama</span>
                </label>
                {ocrEngine === 'ollama' && ollamaModels.length > 0 && (
                  <select value={selectedOllamaModel} onChange={(e) => setSelectedOllamaModel(e.target.value)} className="border border-blue-300 rounded px-1.5 py-0.5 text-xs bg-white">
                    {ollamaModels.map((m) => <option key={m} value={m}>{m}</option>)}
                  </select>
                )}
              </div>
            </div>

            <div className="flex items-center gap-3 flex-wrap">
              <input
                type="file"
                accept=".pdf,image/png,image/jpeg,image/webp"
                onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                className="text-xs file:mr-3 file:py-1.5 file:px-3 file:rounded-[3px] file:border file:border-gray-300 file:bg-white file:text-xs file:font-medium"
              />
              <button
                type="button"
                onClick={handleScan}
                disabled={isScanning || !selectedFile}
                className="ml-auto px-4 py-1.5 bg-[#005fb8] hover:bg-[#004a91] disabled:opacity-50 text-white text-xs font-medium rounded-[3px] cursor-pointer"
              >
                {isScanning ? `Scanning (${elapsedSec}s)...` : 'Scan & Auto-Fill Party'}
              </button>
            </div>
          </div>

          {isScanning && (
            <div className="border border-blue-200 bg-blue-50/80 rounded-[4px] p-3 space-y-1.5">
              <div className="flex justify-between text-xs text-blue-900 font-medium">
                <span>Extracting Party Details (PyMuPDF + RapidOCR + Ollama)...</span>
                <span>{elapsedSec}s</span>
              </div>
              <div className="w-full h-2 bg-blue-100 rounded-full overflow-hidden">
                <div className="h-full bg-[#005fb8] animate-pulse transition-all" style={{ width: `${Math.min(94, 20 + elapsedSec * 8)}%` }} />
              </div>
            </div>
          )}

          {fields && (
            <div className="border border-gray-200 rounded-[4px] p-4 bg-white space-y-3">
              <div className="flex items-center justify-between border-b border-gray-200 pb-2">
                <div className="flex items-center gap-2 text-xs">
                  <span className={`px-2 py-0.5 font-semibold rounded border ${
                    fields.gstinValid ? 'bg-emerald-100 text-emerald-800 border-emerald-300' : 'bg-amber-100 text-amber-800 border-amber-300'
                  }`}>
                    {fields.gstinValid ? 'GSTIN Mod-36 Verified' : (fields.gstin ? `GSTIN Warning: ${fields.gstinError}` : 'No GSTIN Detected')}
                  </span>
                  <span className="text-gray-500">Engine: {scanResult?.engine_used} · Conf: {scanResult?.confidence}%</span>
                </div>
                <button type="button" onClick={() => setShowRaw((v) => !v)} className="text-xs text-[#005fb8] hover:underline cursor-pointer">
                  {showRaw ? 'Hide Raw OCR' : 'View Raw OCR'}
                </button>
              </div>

              {showRaw && (
                <pre className="max-h-32 overflow-y-auto bg-gray-900 text-gray-100 p-2 rounded text-[11px] font-mono whitespace-pre-wrap">
                  {scanResult?.raw_text}
                </pre>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-medium text-gray-700 mb-0.5">Party / Ledger Name *</label>
                  <input value={fields.name || ''} onChange={(e) => updateField('name', e.target.value)} className="w-full border border-gray-300 rounded px-2 py-1" />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-gray-700 mb-0.5">Short Name</label>
                  <input value={fields.shortName || ''} onChange={(e) => updateField('shortName', e.target.value)} className="w-full border border-gray-300 rounded px-2 py-1" />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-gray-700 mb-0.5">GSTIN</label>
                  <input value={fields.gstin || ''} onChange={(e) => updateField('gstin', e.target.value.toUpperCase())} className="w-full border border-gray-300 rounded px-2 py-1 uppercase font-mono" />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-gray-700 mb-0.5">PAN</label>
                  <input value={fields.pan || ''} onChange={(e) => updateField('pan', e.target.value.toUpperCase())} className="w-full border border-gray-300 rounded px-2 py-1 uppercase font-mono" />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-gray-700 mb-0.5">State</label>
                  <input value={fields.state || ''} onChange={(e) => updateField('state', e.target.value)} className="w-full border border-gray-300 rounded px-2 py-1" />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-gray-700 mb-0.5">Mobile</label>
                  <input value={fields.mobile || ''} onChange={(e) => updateField('mobile', e.target.value)} className="w-full border border-gray-300 rounded px-2 py-1" />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-gray-700 mb-0.5">Email</label>
                  <input value={fields.email || ''} onChange={(e) => updateField('email', e.target.value)} className="w-full border border-gray-300 rounded px-2 py-1" />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-gray-700 mb-0.5">City</label>
                  <input value={fields.city || ''} onChange={(e) => updateField('city', e.target.value)} className="w-full border border-gray-300 rounded px-2 py-1" />
                </div>
                <div className="sm:col-span-3">
                  <label className="block text-[11px] font-medium text-gray-700 mb-0.5">Address</label>
                  <input value={fields.address || ''} onChange={(e) => updateField('address', e.target.value)} className="w-full border border-gray-300 rounded px-2 py-1" />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-gray-700 mb-0.5">Bank Account No</label>
                  <input value={fields.accountNo || ''} onChange={(e) => updateField('accountNo', e.target.value)} className="w-full border border-gray-300 rounded px-2 py-1" />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-gray-700 mb-0.5">IFSC Code</label>
                  <input value={fields.ifscCode || ''} onChange={(e) => updateField('ifscCode', e.target.value.toUpperCase())} className="w-full border border-gray-300 rounded px-2 py-1 uppercase" />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-gray-700 mb-0.5">UPI ID</label>
                  <input value={fields.upiCode || ''} onChange={(e) => updateField('upiCode', e.target.value)} className="w-full border border-gray-300 rounded px-2 py-1" />
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="px-5 py-3 bg-[#f5f7fa] border-t border-gray-300 flex items-center justify-between shrink-0">
          <span className="text-xs text-gray-600">
            {fields ? `Ready for ${fields.group || defaultGroup}` : 'Upload a GST certificate, invoice, or party card.'}
          </span>
          <div className="flex items-center gap-2">
            <button type="button" onClick={onClose} className="px-4 py-1.5 text-xs border border-gray-300 bg-white rounded-[3px] cursor-pointer">
              Cancel
            </button>
            {fields && onApplyToForm && (
              <button
                type="button"
                onClick={() => {
                  onApplyToForm(fields)
                  onClose()
                }}
                className="px-4 py-1.5 text-xs border border-[#005fb8] text-[#005fb8] bg-white hover:bg-blue-50 font-medium rounded-[3px] cursor-pointer"
              >
                Auto-Fill Add Ledger Form
              </button>
            )}
            <button
              type="button"
              onClick={handleSaveDirectly}
              disabled={isSaving || !fields?.name?.trim()}
              className="px-4 py-1.5 text-xs bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-medium rounded-[3px] cursor-pointer"
            >
              {isSaving ? 'Saving...' : 'Save Ledger Now'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

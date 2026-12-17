import React, { useState, useEffect } from 'react'
import { scanPurchaseBill } from '../../services/purchaseApi'
import { createLedger } from '../../services/ledgerApi'
import { toast } from 'react-toastify'

const readFileAsBase64 = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      const res = String(reader.result || '')
      resolve(res.includes(',') ? res.split(',')[1] : res)
    }
    reader.onerror = reject
    reader.readAsDataURL(file)
  })

const renderPdfPagesInBrowser = async (file) => {
  const pdfjsLib = await import('pdfjs-dist/legacy/build/pdf.mjs')
  pdfjsLib.GlobalWorkerOptions.workerSrc = ''
  const buf = await file.arrayBuffer()
  const pdf = await pdfjsLib.getDocument({ data: buf }).promise
  const images = []
  for (let p = 1; p <= Math.min(pdf.numPages, 8); p++) {
    const page = await pdf.getPage(p)
    const viewport = page.getViewport({ scale: 2.0 })
    const canvas = document.createElement('canvas')
    canvas.width = viewport.width
    canvas.height = viewport.height
    const ctx = canvas.getContext('2d')
    await page.render({ canvasContext: ctx, viewport }).promise
    images.push(canvas.toDataURL('image/png'))
  }
  return images
}

export default function PurchaseBillScanModal({
  isOpen,
  onClose,
  companyId,
  partyLedgers = [],
  onApplyToPurchase,
  onLedgerCreated,
}) {
  const [file, setFile] = useState(null)
  const [mode, setMode] = useState('auto')
  const [scanning, setScanning] = useState(false)
  const [progress, setProgress] = useState(0)
  const [progressText, setProgressText] = useState('')
  const [error, setError] = useState('')
  const [scanResult, setScanResult] = useState(null)
  const [supplier, setSupplier] = useState(null)
  const [invoice, setInvoice] = useState(null)
  const [items, setItems] = useState([])
  const [creatingSupplier, setCreatingSupplier] = useState(false)

  useEffect(() => {
    if (!scanning) return
    setProgress(15)
    const t = setInterval(() => {
      setProgress((p) => (p < 88 ? p + Math.floor(Math.random() * 8) + 3 : p))
    }, 350)
    return () => clearInterval(t)
  }, [scanning])

  if (!isOpen) return null

  const reset = () => {
    setFile(null)
    setError('')
    setScanResult(null)
    setSupplier(null)
    setInvoice(null)
    setItems([])
    setProgress(0)
    setProgressText('')
  }

  const handleClose = () => {
    reset()
    onClose?.()
  }

  const handleScan = async () => {
    if (!file) {
      setError('Please choose a GST purchase bill PDF or image first.')
      return
    }
    setScanning(true)
    setError('')
    setProgressText('Reading purchase bill with Local OCR & Ollama...')
    try {
      const fileBase64 = await readFileAsBase64(file)
      const mimeType = file.type || (file.name.toLowerCase().endsWith('.pdf') ? 'application/pdf' : 'image/png')
      let data = await scanPurchaseBill({ fileBase64, mimeType, companyId, mode })

      if (data?.needs_page_images && mimeType.includes('pdf')) {
        setProgressText('Rendering scanned PDF pages for OCR...')
        const pageImages = await renderPdfPagesInBrowser(file)
        data = await scanPurchaseBill({ pageImages, mimeType: 'image/png', companyId, mode })
      }

      if (data?.status === 'REJECTED') {
        setError(data.rejection_reason || 'Document rejected due to low clarity.')
        return
      }

      setProgress(100)
      setProgressText('Done!')
      setScanResult(data)
      setSupplier(data.supplier || {})
      setInvoice(data.invoice || {})
      setItems(Array.isArray(data.items) ? data.items : [])
    } catch (err) {
      setError(err.message || 'Failed to scan purchase bill.')
    } finally {
      setScanning(false)
    }
  }

  const matchedLedger = supplier
    ? partyLedgers.find(
        (l) =>
          (supplier.gstin && l.gstin && l.gstin.toUpperCase() === supplier.gstin.toUpperCase()) ||
          (supplier.name && l.name && l.name.toLowerCase().trim() === supplier.name.toLowerCase().trim())
      )
    : null

  const handleCreateSupplierLedger = async () => {
    if (!supplier?.name?.trim()) {
      toast.error('Supplier Name is required to create a Sundry Creditor ledger.')
      return
    }
    setCreatingSupplier(true)
    try {
      const created = await createLedger({
        companyId,
        name: supplier.name.trim(),
        shortName: supplier.name.trim().split(/\s+/).slice(0, 2).join(' ').slice(0, 20),
        group: 'Sundry Creditors',
        regType: supplier.gstin ? 'Regular' : 'Unregistered',
        gstin: supplier.gstin || '',
        pan: supplier.pan || '',
        address: supplier.address || '',
        city: supplier.city || '',
        state: supplier.stateCode && supplier.state ? `${supplier.stateCode}-${supplier.state}` : (supplier.state || ''),
        mobile: supplier.mobile || '',
        email: supplier.email || '',
      })
      toast.success(`Supplier "${created.name}" created in Sundry Creditors!`)
      await onLedgerCreated?.(created)
    } catch (err) {
      toast.error(err.message || 'Failed to create supplier ledger.')
    } finally {
      setCreatingSupplier(false)
    }
  }

  const updateItemCell = (idx, key, val) => {
    setItems((prev) =>
      prev.map((it, i) => {
        if (i !== idx) return it
        const next = { ...it, [key]: val }
        const qty = Number(next.qty) || 0
        const rate = Number(next.rate) || 0
        const gstRate = Number(next.gstRate) || 0
        if (key === 'qty' || key === 'rate' || key === 'gstRate') {
          const base = Number((qty * rate).toFixed(2))
          next.amount = base
          next.taxAmt = Number(((base * gstRate) / 100).toFixed(2))
        }
        return next
      })
    )
  }

  const handleApply = () => {
    onApplyToPurchase?.({
      supplier,
      invoice,
      items,
      matchedLedger,
    })
    handleClose()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-3">
      <div className="bg-white rounded-md shadow-xl border border-gray-200 w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden">
        <div className="px-4 py-3 border-b border-gray-200 flex items-center justify-between bg-[#f8fafc]">
          <div>
            <h3 className="text-[14px] font-bold text-[#1e293b]">
              Upload &amp; Scan GST Purchase Bill (Auto-Fill Entry)
            </h3>
            <p className="text-[11px] text-gray-500">
              Supports any GST Tax Invoice PDF or Photo — extracts Supplier, GSTIN, Invoice No/Date &amp; Line Items locally.
            </p>
          </div>
          <button onClick={handleClose} className="text-gray-500 hover:text-gray-800 text-xs font-semibold px-2 py-1">
            ✕ Close
          </button>
        </div>

        <div className="p-4 overflow-y-auto space-y-3 flex-1">
          <div className="flex flex-wrap items-center gap-3 p-3 bg-gray-50 border border-gray-200 rounded">
            <input
              type="file"
              accept=".pdf,image/*"
              onChange={(e) => {
                setFile(e.target.files?.[0] || null)
                setError('')
              }}
              className="text-xs flex-1 min-w-[220px]"
            />
            <div className="flex items-center gap-2 text-xs">
              <label className="flex items-center gap-1 cursor-pointer">
                <input type="radio" checked={mode === 'auto'} onChange={() => setMode('auto')} />
                <span className="font-medium text-green-700">Auto Hybrid (OCR + Ollama)</span>
              </label>
              <label className="flex items-center gap-1 cursor-pointer">
                <input type="radio" checked={mode === 'local'} onChange={() => setMode('local')} />
                <span>Local OCR</span>
              </label>
              <label className="flex items-center gap-1 cursor-pointer">
                <input type="radio" checked={mode === 'ollama'} onChange={() => setMode('ollama')} />
                <span>Ollama</span>
              </label>
            </div>
            <button
              onClick={handleScan}
              disabled={scanning || !file}
              className="px-3.5 py-1.5 text-xs font-semibold rounded bg-[#005fb8] text-white hover:bg-[#004a91] disabled:opacity-50"
            >
              {scanning ? 'Scanning Bill...' : 'Scan & Extract Bill'}
            </button>
          </div>

          {scanning && (
            <div className="space-y-1">
              <div className="w-full h-2 bg-gray-200 rounded overflow-hidden">
                <div className="h-full bg-[#005fb8] transition-all duration-300" style={{ width: `${progress}%` }} />
              </div>
              <div className="text-[11px] text-gray-600">{progressText || `Scanning... ${progress}%`}</div>
            </div>
          )}

          {error && (
            <div className="p-2.5 text-xs text-red-700 bg-red-50 border border-red-200 rounded">{error}</div>
          )}

          {scanResult && supplier && invoice && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2 flex-wrap">
                  <span
                    className={`px-2 py-0.5 rounded font-semibold ${
                      supplier.gstinValid ? 'bg-green-100 text-green-800' : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {supplier.gstinValid ? 'Supplier GSTIN Mod-36 Verified' : supplier.gstinError || 'Check Supplier GSTIN'}
                  </span>
                  <span className="text-gray-500">
                    Engine: {scanResult.engine_used} · Conf: {scanResult.confidence}%
                  </span>
                </div>
                {matchedLedger ? (
                  <span className="px-2 py-0.5 rounded bg-blue-50 text-[#005fb8] border border-blue-200 font-semibold">
                    Matched Ledger: {matchedLedger.name}
                  </span>
                ) : (
                  <button
                    onClick={handleCreateSupplierLedger}
                    disabled={creatingSupplier}
                    className="px-2.5 py-1 rounded bg-amber-600 text-white hover:bg-amber-700 font-semibold text-[11px]"
                  >
                    {creatingSupplier ? 'Creating...' : '+ Save Supplier as Sundry Creditor'}
                  </button>
                )}
              </div>

              {scanResult.warnings?.length > 0 && (
                <div className="p-2 text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded">
                  {scanResult.warnings.join(' | ')}
                </div>
              )}

              <div className="grid grid-cols-4 gap-2.5 text-xs bg-gray-50 p-3 rounded border border-gray-200">
                <div className="col-span-2">
                  <label className="block text-[10px] font-semibold text-gray-600 mb-0.5">Supplier Name</label>
                  <input
                    className="w-full border border-gray-300 rounded px-2 py-1 text-xs bg-white"
                    value={supplier.name || ''}
                    onChange={(e) => setSupplier({ ...supplier, name: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold text-gray-600 mb-0.5">Supplier GSTIN</label>
                  <input
                    className="w-full border border-gray-300 rounded px-2 py-1 text-xs bg-white font-mono"
                    value={supplier.gstin || ''}
                    onChange={(e) => setSupplier({ ...supplier, gstin: e.target.value.toUpperCase() })}
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold text-gray-600 mb-0.5">State</label>
                  <input
                    className="w-full border border-gray-300 rounded px-2 py-1 text-xs bg-white"
                    value={supplier.state || ''}
                    onChange={(e) => setSupplier({ ...supplier, state: e.target.value })}
                  />
                </div>
                <div className="col-span-2">
                  <label className="block text-[10px] font-semibold text-gray-600 mb-0.5">Supplier Address</label>
                  <input
                    className="w-full border border-gray-300 rounded px-2 py-1 text-xs bg-white"
                    value={supplier.address || ''}
                    onChange={(e) => setSupplier({ ...supplier, address: e.target.value })}
                    placeholder="Supplier address..."
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold text-gray-600 mb-0.5">City</label>
                  <input
                    className="w-full border border-gray-300 rounded px-2 py-1 text-xs bg-white"
                    value={supplier.city || ''}
                    onChange={(e) => setSupplier({ ...supplier, city: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold text-gray-600 mb-0.5">Mobile / Phone</label>
                  <input
                    className="w-full border border-gray-300 rounded px-2 py-1 text-xs bg-white"
                    value={supplier.mobile || ''}
                    onChange={(e) => setSupplier({ ...supplier, mobile: e.target.value })}
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-semibold text-gray-600 mb-0.5">Invoice No</label>
                  <input
                    className="w-full border border-gray-300 rounded px-2 py-1 text-xs bg-white"
                    value={invoice.invoiceNo || ''}
                    onChange={(e) => setInvoice({ ...invoice, invoiceNo: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold text-gray-600 mb-0.5">Invoice Date</label>
                  <input
                    type="date"
                    className="w-full border border-gray-300 rounded px-2 py-1 text-xs bg-white"
                    value={invoice.invoiceDate || ''}
                    onChange={(e) => setInvoice({ ...invoice, invoiceDate: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold text-gray-600 mb-0.5">Due Date</label>
                  <input
                    type="date"
                    className="w-full border border-gray-300 rounded px-2 py-1 text-xs bg-white"
                    value={invoice.dueDate || ''}
                    onChange={(e) => setInvoice({ ...invoice, dueDate: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold text-gray-600 mb-0.5">Credit Days</label>
                  <input
                    type="number"
                    className="w-full border border-gray-300 rounded px-2 py-1 text-xs bg-white"
                    value={invoice.creditDays ?? 0}
                    onChange={(e) => setInvoice({ ...invoice, creditDays: Number(e.target.value) || 0 })}
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-semibold text-gray-600 mb-0.5">Taxable Value (₹)</label>
                  <input
                    type="number"
                    className="w-full border border-gray-300 rounded px-2 py-1 text-xs bg-white"
                    value={invoice.taxableAmount ?? ''}
                    onChange={(e) => setInvoice({ ...invoice, taxableAmount: Number(e.target.value) || 0 })}
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold text-gray-600 mb-0.5">CGST + SGST (₹)</label>
                  <input
                    type="text"
                    readOnly
                    className="w-full border border-gray-200 rounded px-2 py-1 text-xs bg-gray-100 text-gray-700"
                    value={`${Number(invoice.cgstAmount || 0).toFixed(2)} + ${Number(invoice.sgstAmount || 0).toFixed(2)}`}
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold text-gray-600 mb-0.5">IGST (₹) / Round Off</label>
                  <input
                    type="text"
                    readOnly
                    className="w-full border border-gray-200 rounded px-2 py-1 text-xs bg-gray-100 text-gray-700"
                    value={`${Number(invoice.igstAmount || 0).toFixed(2)} / ${Number(invoice.roundOff || 0).toFixed(2)}`}
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold text-gray-600 mb-0.5">Bill Grand Total (₹)</label>
                  <input
                    type="number"
                    className="w-full border border-gray-300 rounded px-2 py-1 text-xs bg-white font-semibold"
                    value={invoice.grandTotal ?? ''}
                    onChange={(e) => setInvoice({ ...invoice, grandTotal: Number(e.target.value) || 0 })}
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-bold text-gray-700">Extracted Line Items ({items.length})</span>
                  <button
                    onClick={() =>
                      setItems((prev) => [
                        ...prev,
                        { srNo: prev.length + 1, name: '', hsn: '', unit: 'NOS', qty: 1, rate: 0, gstRate: 18, taxAmt: 0, amount: 0 },
                      ])
                    }
                    className="text-[11px] text-[#005fb8] font-semibold hover:underline"
                  >
                    + Add Item Row
                  </button>
                </div>
                <div className="border border-gray-200 rounded overflow-x-auto max-h-56">
                  <table className="w-full text-xs">
                    <thead className="bg-gray-100 text-gray-700">
                      <tr>
                        <th className="px-2 py-1 text-left">Item / Particulars</th>
                        <th className="px-2 py-1 text-left w-20">HSN</th>
                        <th className="px-2 py-1 text-left w-16">Unit</th>
                        <th className="px-2 py-1 text-right w-16">Qty</th>
                        <th className="px-2 py-1 text-right w-24">Rate</th>
                        <th className="px-2 py-1 text-right w-16">GST%</th>
                        <th className="px-2 py-1 text-right w-24">Amount</th>
                        <th className="px-2 py-1 w-8"></th>
                      </tr>
                    </thead>
                    <tbody>
                      {items.length === 0 ? (
                        <tr>
                          <td colSpan={8} className="px-3 py-4 text-center text-gray-400">
                            No items auto-detected — click &quot;+ Add Item Row&quot; or enter items directly after auto-fill.
                          </td>
                        </tr>
                      ) : (
                        items.map((it, idx) => (
                          <tr key={idx} className="border-t border-gray-100">
                            <td className="p-1">
                              <input
                                className="w-full border border-gray-200 rounded px-1.5 py-0.5 text-xs"
                                value={it.name || ''}
                                onChange={(e) => updateItemCell(idx, 'name', e.target.value)}
                              />
                            </td>
                            <td className="p-1">
                              <input
                                className="w-full border border-gray-200 rounded px-1.5 py-0.5 text-xs font-mono"
                                value={it.hsn || ''}
                                onChange={(e) => updateItemCell(idx, 'hsn', e.target.value)}
                              />
                            </td>
                            <td className="p-1">
                              <input
                                className="w-full border border-gray-200 rounded px-1.5 py-0.5 text-xs"
                                value={it.unit || 'NOS'}
                                onChange={(e) => updateItemCell(idx, 'unit', e.target.value)}
                              />
                            </td>
                            <td className="p-1">
                              <input
                                type="number"
                                className="w-full border border-gray-200 rounded px-1.5 py-0.5 text-xs text-right"
                                value={it.qty ?? 1}
                                onChange={(e) => updateItemCell(idx, 'qty', e.target.value)}
                              />
                            </td>
                            <td className="p-1">
                              <input
                                type="number"
                                className="w-full border border-gray-200 rounded px-1.5 py-0.5 text-xs text-right"
                                value={it.rate ?? 0}
                                onChange={(e) => updateItemCell(idx, 'rate', e.target.value)}
                              />
                            </td>
                            <td className="p-1">
                              <input
                                type="number"
                                className="w-full border border-gray-200 rounded px-1.5 py-0.5 text-xs text-right"
                                value={it.gstRate ?? 0}
                                onChange={(e) => updateItemCell(idx, 'gstRate', e.target.value)}
                              />
                            </td>
                            <td className="p-1 text-right font-mono pr-2">
                              {Number(it.amount || 0).toFixed(2)}
                            </td>
                            <td className="p-1 text-center">
                              <button
                                onClick={() => setItems((prev) => prev.filter((_, i) => i !== idx))}
                                className="text-red-500 hover:text-red-700 font-bold"
                                title="Remove"
                              >
                                ×
                              </button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="px-4 py-2.5 border-t border-gray-200 bg-[#f8fafc] flex items-center justify-end gap-2">
          <button onClick={handleClose} className="px-3 py-1.5 text-xs border border-gray-300 rounded bg-white hover:bg-gray-100">
            Cancel
          </button>
          <button
            onClick={handleApply}
            disabled={!scanResult}
            className="px-4 py-1.5 text-xs font-semibold rounded bg-[#16a34a] text-white hover:bg-[#15803d] disabled:opacity-50"
          >
            Auto-Fill Purchase Entry
          </button>
        </div>
      </div>
    </div>
  )
}

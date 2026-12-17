import { spawn } from 'node:child_process'
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs'
import { createWorker } from 'tesseract.js'
import { validateGstinOffline } from '../../../shared/gstRules.js'

export const AUDITOR_SYSTEM_PROMPT = `You are an expert Indian GST Invoice & Stock Catalog Auditor.
Analyze the provided document (PDF pages or image/photo) and follow these exact rules:

### STEP 1: QUALITY & HANDWRITING GATE
Check image clarity and legibility before extracting:
- REJECT (status = "REJECTED") if the image is blurry, dark, cropped, or has unreadable handwriting/overwriting, or lacks basic document structure.
- Rejection message: "Please upload a properly written and clear bill/stock image." + exact reason.

### STEP 2: DOCUMENT TYPE CLASSIFICATION
Classify the document into one of:
1. "GST_INVOICE" — contains Tax Invoice / Bill of Supply markers (Invoice #, GSTIN, CGST/SGST/IGST, Grand Total).
2. "STOCK_LIST" — contains Price List / Stock List markers (Particulars, Section, Main, 2P, Aux-A/Aux-B, vehicle/category banners) without GST tax totals.

### STEP 3: STRICT EXTRACTION RULES (NEVER INVENT VALUES)
- Process EVERY non-blank page (combine multi-page tables; ignore blank/stray pages).
- Preserve original OCR text alongside normalized values.
- For "GST_INVOICE", extract:
  - supplier: {name, address, phone, gstin, bank_name, bank_account, ifsc}
  - invoice: {buyer_name, buyer_address, buyer_gstin, place_of_supply, invoice_no, invoice_date (DD/MM/YYYY), due_date (DD/MM/YYYY), taxable_amount, cgst_amount, sgst_amount, igst_amount, cess_amount, freight_charges, round_off, grand_total, bill_amount_words, items: [{sr_no, product_name, hsn_sac, qty, unit, rate, discount, amount}]}
- For "STOCK_LIST", extract:
  - header: {company, title, wef_date}
  - columns: dynamically detected column headers
  - rows: [{page, category, values: {col: val}}]
  - raw_text: complete line-by-line text per page

### STEP 4: VALIDATION & FINANCIAL VERIFICATION (DECIMAL ARITHMETIC)
1. GSTIN: 15-character format + official Mod-36 checksum. Never silently overwrite; record original_text and correction_reason if repaired.
2. HSN/SAC: 2, 4, 6, or 8 digits.
3. Financials (using exact Decimal, never float):
   - qty * rate - discount == amount (tolerance ±0.50)
   - sum(item amounts) == taxable_amount (tolerance ±1.00)
   - taxable_amount + cgst + sgst + igst + cess + freight + round_off == grand_total (tolerance ±1.00)
   - amount_in_words == grand_total
4. Never alter extracted numbers to force arithmetic reconciliation.

### STEP 5: DECISION STATUS
- "VERIFIED": All critical fields extracted, valid GSTIN checksums, and zero financial/OCR warnings.
- "REVIEW_REQUIRED": Any arithmetic mismatch, invalid/missing GSTIN, OCR disagreement, or duplicate invoice number.
- "REJECTED": Unreadable/blurry image or no valid document structure.

Return ONLY valid JSON matching this structure:
{
  "status": "VERIFIED" | "REVIEW_REQUIRED" | "REJECTED",
  "rejection_reason": string | null,
  "document_type": "GST_INVOICE" | "STOCK_LIST" | null,
  "warnings": string[],
  "gstin_repairs": [{ "field": string, "original_text": string, "normalized": string, "correction_reason": string }],
  "header": { "company": string | null, "title": string | null, "wef_date": string | null } | null,
  "columns": string[],
  "rows": [{ "page": number, "category": string | null, "values": object }],
  "raw_text": [{ "page": number, "lines": string[] }],
  "supplier": object | null,
  "invoice": object | null
}`

/**
 * Parse a decimal string/number into exact scaled integer (100 = 2 decimal places, paise)
 * without using IEEE-754 floating point arithmetic for addition/subtraction.
 */
export function toPaise(raw) {
  if (raw === null || raw === undefined || raw === '') return 0n
  const cleaned = String(raw).replace(/[₹,\s]/g, '').trim()
  if (!cleaned || !/^[+-]?\d+(\.\d+)?$/.test(cleaned)) return null

  const negative = cleaned.startsWith('-')
  const unsigned = cleaned.replace(/^[+-]/, '')
  const [wholePart = '0', fracPart = ''] = unsigned.split('.')
  const paddedFrac = (fracPart + '000').slice(0, 3)
  const base = BigInt(wholePart) * 100n + BigInt(paddedFrac.slice(0, 2))
  const roundDigit = Number(paddedFrac[2])
  const rounded = roundDigit >= 5 ? base + 1n : base
  return negative ? -rounded : rounded
}

/**
 * Exact decimal multiplication for qty * rate -> paise (rate in paise, qty up to 4 decimals).
 */
export function multiplyQtyRateToPaise(qtyRaw, rateRaw) {
  const ratePaise = toPaise(rateRaw)
  if (ratePaise === null) return null

  const qtyCleaned = String(qtyRaw ?? '0').replace(/[,\s]/g, '').trim()
  if (!qtyCleaned || !/^[+-]?\d+(\.\d+)?$/.test(qtyCleaned)) return null

  const negative = qtyCleaned.startsWith('-')
  const unsigned = qtyCleaned.replace(/^[+-]/, '')
  const [w = '0', f = ''] = unsigned.split('.')
  const scale4 = BigInt(w) * 10000n + BigInt((f + '0000').slice(0, 4))
  const prod = ratePaise * scale4
  const absProd = prod < 0n ? -prod : prod
  const rounded = (absProd + 5000n) / 10000n
  const signed = (prod < 0n) !== negative ? -rounded : rounded
  return signed
}

export function formatPaise(paise) {
  const neg = paise < 0n
  const abs = neg ? -paise : paise
  const whole = abs / 100n
  const frac = String(abs % 100n).padStart(2, '0')
  return `${neg ? '-' : ''}${whole}.${frac}`
}

export function validateHsnSac(hsnRaw) {
  if (hsnRaw === null || hsnRaw === undefined || String(hsnRaw).trim() === '') {
    return { valid: false, digits: 0, reason: 'Missing HSN/SAC' }
  }
  const clean = String(hsnRaw).trim()
  if (!/^\d{2}$|^\d{4}$|^\d{6}$|^\d{8}$/.test(clean)) {
    return { valid: false, digits: clean.length, reason: `Invalid HSN/SAC "${clean}" (must be 2, 4, 6, or 8 digits)` }
  }
  return { valid: true, digits: clean.length, clean }
}

/**
 * Step 4 deterministic financial verification using exact Decimal/BigInt paise arithmetic.
 */
export function validateInvoiceFinancials(invoice) {
  const warnings = []
  if (!invoice || typeof invoice !== 'object') {
    return { valid: false, warnings: ['Missing invoice payload'] }
  }

  const items = Array.isArray(invoice.items) ? invoice.items : []
  let sumItemPaise = 0n

  items.forEach((item, idx) => {
    const lineLabel = `Item #${item.sr_no || idx + 1} (${item.product_name || 'Unknown'})`
    const hsnCheck = validateHsnSac(item.hsn_sac)
    if (!hsnCheck.valid) warnings.push(`${lineLabel}: ${hsnCheck.reason}`)

    const qtyRate = multiplyQtyRateToPaise(item.qty, item.rate)
    const disc = toPaise(item.discount || 0)
    const amt = toPaise(item.amount)

    if (qtyRate === null || disc === null || amt === null) {
      warnings.push(`${lineLabel}: Non-numeric qty/rate/discount/amount`)
      return
    }

    const expectedAmt = qtyRate - disc
    const diff = expectedAmt > amt ? expectedAmt - amt : amt - expectedAmt
    if (diff > 50n) {
      warnings.push(
        `${lineLabel}: Line math mismatch (qty * rate - discount = ₹${formatPaise(expectedAmt)}, extracted = ₹${formatPaise(amt)})`
      )
    }
    sumItemPaise += amt
  })

  const taxablePaise = toPaise(invoice.taxable_amount)
  if (taxablePaise === null) {
    warnings.push('Taxable amount is missing or non-numeric')
  } else if (items.length > 0) {
    const taxDiff = sumItemPaise > taxablePaise ? sumItemPaise - taxablePaise : taxablePaise - sumItemPaise
    if (taxDiff > 100n) {
      warnings.push(
        `Sum of item amounts (₹${formatPaise(sumItemPaise)}) does not match taxable amount (₹${formatPaise(taxablePaise)})`
      )
    }
  }

  const cgst = toPaise(invoice.cgst_amount || 0) ?? 0n
  const sgst = toPaise(invoice.sgst_amount || 0) ?? 0n
  const igst = toPaise(invoice.igst_amount || 0) ?? 0n
  const cess = toPaise(invoice.cess_amount || 0) ?? 0n
  const freight = toPaise(invoice.freight_charges || 0) ?? 0n
  const roundOff = toPaise(invoice.round_off || 0) ?? 0n
  const grandTotal = toPaise(invoice.grand_total)

  if (taxablePaise !== null && grandTotal !== null) {
    const expectedGrand = taxablePaise + cgst + sgst + igst + cess + freight + roundOff
    const grandDiff = expectedGrand > grandTotal ? expectedGrand - grandTotal : grandTotal - expectedGrand
    if (grandDiff > 100n) {
      warnings.push(
        `Grand total mismatch (taxable + taxes + freight + round_off = ₹${formatPaise(expectedGrand)}, extracted = ₹${formatPaise(grandTotal)})`
      )
    }
  } else if (grandTotal === null) {
    warnings.push('Grand total is missing or non-numeric')
  }

  return { valid: warnings.length === 0, warnings }
}

/**
 * Post-validate AI or fallback extraction against Step 4 & Step 5 rules without mutating numbers.
 */
export function postValidateAuditResult(raw) {
  if (!raw || typeof raw !== 'object') {
    return {
      status: 'REJECTED',
      rejection_reason: 'Please upload a properly written and clear bill/stock image. Empty or invalid auditor response.',
      document_type: null,
      warnings: ['Invalid response payload'],
      columns: [],
      rows: [],
      raw_text: []
    }
  }

  if (raw.status === 'REJECTED') {
    return {
      ...raw,
      status: 'REJECTED',
      rejection_reason:
        raw.rejection_reason ||
        'Please upload a properly written and clear bill/stock image. Document lacked legible structure.',
      warnings: Array.isArray(raw.warnings) ? raw.warnings : []
    }
  }

  const warnings = Array.isArray(raw.warnings) ? [...raw.warnings] : []

  if (raw.document_type === 'GST_INVOICE') {
    const supGstin = raw.supplier?.gstin
    if (!supGstin) {
      warnings.push('Supplier GSTIN is missing')
    } else {
      const check = validateGstinOffline(supGstin)
      if (!check.valid) warnings.push(`Supplier GSTIN invalid: ${check.error}`)
    }

    const buyerGstin = raw.invoice?.buyer_gstin
    if (buyerGstin) {
      const check = validateGstinOffline(buyerGstin)
      if (!check.valid) warnings.push(`Buyer GSTIN invalid: ${check.error}`)
    }

    const finCheck = validateInvoiceFinancials(raw.invoice)
    warnings.push(...finCheck.warnings)

    const status = warnings.length > 0 ? 'REVIEW_REQUIRED' : raw.status === 'VERIFIED' ? 'VERIFIED' : 'REVIEW_REQUIRED'
    return { ...raw, status, warnings }
  }

  if (raw.document_type === 'STOCK_LIST') {
    const columns = Array.isArray(raw.columns) ? raw.columns : []
    const rows = Array.isArray(raw.rows) ? raw.rows : []
    if (rows.length === 0) {
      warnings.push('No stock rows detected in document.')
    }

    const lowerCols = columns.map((c) => String(c).toLowerCase())
    const hasHsnCol = lowerCols.some((c) => c.includes('hsn'))
    const hasGstCol = lowerCols.some((c) => c.includes('gst') || c.includes('tax'))
    const hasUomCol = lowerCols.some((c) => c.includes('uom') || c.includes('unit'))

    if (!hasHsnCol) warnings.push('HSN/SAC column not present in price list — user input or default required before GST billing.')
    if (!hasGstCol) warnings.push('GST % column not present in price list — user input or default required.')
    if (!hasUomCol) warnings.push('UOM column not present in price list — default UOM (e.g., NOS) will be applied or set manually.')

    const status =
      rows.length === 0
        ? 'REJECTED'
        : warnings.length > 0
          ? 'REVIEW_REQUIRED'
          : raw.status || 'VERIFIED'

    return {
      ...raw,
      status,
      rejection_reason:
        status === 'REJECTED'
          ? 'Please upload a properly written and clear bill/stock image. No tabular stock rows could be extracted.'
          : null,
      columns,
      rows,
      raw_text: Array.isArray(raw.raw_text) ? raw.raw_text : [],
      warnings
    }
  }

  return {
    ...raw,
    status: 'REJECTED',
    rejection_reason:
      raw.rejection_reason ||
      'Please upload a properly written and clear bill/stock image. Unrecognized document type.',
    warnings
  }
}

/**
 * Deterministic offline parser for pasted/uploaded CSV, TSV, or structured stock price list text.
 */
export function parseDelimitedStockText(rawText) {
  const lines = String(rawText || '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)

  if (lines.length < 2) {
    return postValidateAuditResult({
      status: 'REJECTED',
      rejection_reason: 'Please upload a properly written and clear bill/stock image. At least a header row and one data row are required.'
    })
  }

  const splitLine = (line) => {
    if (line.includes('\t')) return line.split('\t').map((c) => c.trim())
    if (line.includes(',')) {
      const cells = []
      let current = ''
      let inQuotes = false
      for (let i = 0; i < line.length; i++) {
        const ch = line[i]
        if (ch === '"') {
          inQuotes = !inQuotes
        } else if (ch === ',' && !inQuotes) {
          cells.push(current.trim())
          current = ''
        } else {
          current += ch
        }
      }
      cells.push(current.trim())
      return cells
    }
    return line.split(/\s{2,}/).map((c) => c.trim())
  }

  // Detect optional banner lines before header
  let headerIdx = 0
  for (let i = 0; i < Math.min(lines.length, 6); i++) {
    const cols = splitLine(lines[i])
    if (cols.length >= 2) {
      headerIdx = i
      break
    }
  }

  const headerLines = lines.slice(0, headerIdx)
  const columns = splitLine(lines[headerIdx]).filter(Boolean)
  const rows = []
  let currentCategory = null

  for (let i = headerIdx + 1; i < lines.length; i++) {
    const cells = splitLine(lines[i])
    if (cells.length === 1 && cells[0]) {
      currentCategory = cells[0]
      continue
    }
    if (cells.length >= 2 && cells.slice(1).every((c) => c === '')) {
      currentCategory = cells[0]
      continue
    }
    const values = {}
    columns.forEach((col, cIdx) => {
      values[col] = cells[cIdx] ?? ''
    })
    rows.push({
      page: 1,
      category: currentCategory,
      values
    })
  }

  return postValidateAuditResult({
    status: 'REVIEW_REQUIRED',
    document_type: 'STOCK_LIST',
    header: {
      company: headerLines[0] || null,
      title: headerLines[1] || null,
      wef_date: null
    },
    columns,
    rows,
    raw_text: [{ page: 1, lines }],
    warnings: []
  })
}

/**
 * Run the 5-step Indian GST Invoice & Stock Catalog Auditor via Gemini Vision API.
 */
export async function auditDocumentWithGemini({ fileBase64, mimeType, apiKey, model = 'gemini-2.5-flash' }) {
  const key = apiKey || process.env.GEMINI_API_KEY
  if (!key) {
    throw new Error(
      'GEMINI_API_KEY is not configured. Enter your Gemini API key in the upload modal or .env, or use the CSV / Text Import tab.'
    )
  }

  const base64Data = String(fileBase64 || '').replace(/^data:[^;]+;base64,/, '')
  if (!base64Data) {
    throw new Error('Empty file payload.')
  }

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(key)}`

  const body = {
    systemInstruction: {
      parts: [{ text: AUDITOR_SYSTEM_PROMPT }]
    },
    contents: [
      {
        role: 'user',
        parts: [
          {
            text: 'Audit and extract every non-blank page of this document strictly following Steps 1 to 5. Return ONLY valid JSON.'
          },
          {
            inlineData: {
              mimeType: mimeType || 'application/pdf',
              data: base64Data
            }
          }
        ]
      }
    ],
    generationConfig: {
      temperature: 0,
      responseMimeType: 'application/json'
    }
  }

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  })

  if (!response.ok) {
    const errText = await response.text().catch(() => '')
    throw new Error(`Gemini Vision API error (${response.status}): ${errText.slice(0, 300)}`)
  }

  const json = await response.json()
  const rawText = json?.candidates?.[0]?.content?.parts?.[0]?.text
  if (!rawText) {
    throw new Error('Gemini Vision returned an empty response.')
  }

  let parsed
  try {
    parsed = JSON.parse(rawText)
  } catch {
    const match = rawText.match(/\{[\s\S]*\}/)
    if (!match) throw new Error('Auditor response was not valid JSON.')
    parsed = JSON.parse(match[0])
  }

  return postValidateAuditResult(parsed)
}

/**
 * Normalize missing spaces from OCR/PDF word-merged strings without corrupting codes like 70X11 or SE/1109.
 * Examples:
 * - "FRONTSE/1109" -> "FRONT SE/1109"
 * - "HELPERSE" -> "HELPER SE"
 * - "FRONT1612" -> "FRONT 1612"
 * - "REARMARSHAL" -> "REAR MARSHAL"
 * - "TATA-HEAVYCOMMERCIALVEHICLES" -> "TATA - HEAVY COMMERCIAL VEHICLES"
 */
export function normalizeOcrSpacing(raw) {
  let s = String(raw || '').trim()
  if (!s) return ''

  // Split known concatenated words (longest first so e.g. COMMERCIAL matches before smaller tokens)
  const knownWords = [
    'COMMERCIAL', 'VEHICLES', 'VEHICLE', 'MAHINDRA', 'LEYLAND', 'BHARAT',
    'MARSHAL', 'PARTNER', 'TRAILER', 'CHASSIS', 'HELPER', 'SPRING', 'AGENCY',
    'PICKUP', 'BOLERO', 'MAXIMO', 'TIPPER', 'EICHER', 'ASHOK', 'FRONT',
    'HEAVY', 'LIGHT', 'SUPER', 'PRICE', 'CARGO', 'MAGIC', 'CABIN', 'TRUCK',
    'REAR', 'TATA', 'AUTO', 'LIST', 'DOST', 'MINI', 'BENZ', 'ACE', 'BUS'
  ]
  for (const w of knownWords) {
    const re = new RegExp(`(?<=[A-Za-z0-9])${w}(?=[A-Za-z0-9/\\-&]|$)`, 'gi')
    s = s.replace(re, (m) => ` ${m}`)
    const reAfter = new RegExp(`(?<=^|[\\s/\\-&.])${w}(?=[A-Za-z]{2,})`, 'gi')
    s = s.replace(reAfter, (m) => `${m} `)
  }

  // Separate trailing "SE" when glued to a word (e.g. "HELPERSE" -> "HELPER SE", "FRONTSE/1109" -> "FRONT SE/1109")
  s = s.replace(/([A-Za-z]{3,})SE(?=\b|\/)/g, '$1 SE')

  // Separate letters followed by 3+ digits (e.g. "FRONT1612" -> "FRONT 1612", keeping "70X11" / "2P" intact)
  s = s.replace(/([A-Za-z]{2,})(\d{3,})/g, '$1 $2')

  // Clean spacing around '&' and long-dash separators (without breaking AUX-A / 1210-FRONT / SE/1109)
  s = s.replace(/\s*&\s*/g, ' & ')
  s = s.replace(/([A-Za-z]{3,})\s*[-–—]\s*([A-Za-z]{4,})/g, '$1 - $2')
  s = s.replace(/\s*\.\s*(?=[A-Za-z]{3,})/g, ' - ')

  return s.replace(/\s{2,}/g, ' ').trim()
}

/**
 * Repair sequential numeric series headers misread by OCR (e.g. "3 4 5 6 7 8 6 10" -> "9").
 */
function normalizeSeriesHeaders(rawCols) {
  const cols = [...rawCols]
  const repairs = []
  for (let i = 1; i < cols.length - 1; i++) {
    const prevNum = /^\d+$/.test(cols[i - 1]) ? parseInt(cols[i - 1], 10) : null
    const nextNum = /^\d+$/.test(cols[i + 1]) ? parseInt(cols[i + 1], 10) : null
    if (prevNum !== null && nextNum !== null && nextNum === prevNum + 2) {
      const expected = String(prevNum + 1)
      if (cols[i] !== expected) {
        repairs.push(`Header "${cols[i]}" between "${prevNum}" and "${nextNum}" normalized to "${expected}"`)
        cols[i] = expected
      }
    }
  }
  return { cols, repairs }
}

/**
 * Group OCR words into visual lines using Y-coordinate clustering,
 * then reconstruct exact table cells using OpenCV column dividers or header X-centers.
 * Preserves multi-page column & group continuity.
 */
export function extractStockListFromOcrPages(ocrPages) {
  const rawTextOut = []
  let detectedHeader = { company: null, title: null, wef_date: null }
  let columns = []
  let colCenters = []
  let colIntervals = []
  const rows = []
  const headerRepairs = []
  let currentCategory = null

  const headerKeywords = /^(particulars|item|items|product|model|description|desc|section|size|main|2p|aux-a|aux-b|aux|rate|price|mrp|qty|uom|hsn|sr\.?\s*no)$/i

  for (const pageObj of ocrPages) {
    const pageNum = pageObj.page || 1
    const words = Array.isArray(pageObj.words) ? pageObj.words : []
    const colDividers = Array.isArray(pageObj.col_dividers) ? pageObj.col_dividers : []
    const fallbackLines = String(pageObj.text || '')
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean)

    // Group words into visual rows by vertical center (tighter 0.45*h prevents row shifting)
    const visualRows = []
    const sortedWords = [...words]
      .filter((w) => w.text && w.text.trim())
      .sort((a, b) => (a.bbox?.y0 ?? 0) - (b.bbox?.y0 ?? 0) || (a.bbox?.x0 ?? 0) - (b.bbox?.x0 ?? 0))

    for (const w of sortedWords) {
      const yMid = ((w.bbox?.y0 ?? 0) + (w.bbox?.y1 ?? 0)) / 2
      const h = Math.max(8, (w.bbox?.y1 ?? 0) - (w.bbox?.y0 ?? 0))
      let targetRow = visualRows.find((r) => Math.abs(r.yMid - yMid) <= h * 0.45)
      if (!targetRow) {
        targetRow = { yMid, words: [] }
        visualRows.push(targetRow)
      }
      targetRow.words.push(w)
    }

    for (const r of visualRows) {
      r.words.sort((a, b) => (a.bbox?.x0 ?? 0) - (b.bbox?.x0 ?? 0))
      r.text = r.words.map((w) => w.text.trim()).join(' ')
    }

    const pageLines = visualRows.length > 0 ? visualRows.map((r) => r.text) : fallbackLines
    rawTextOut.push({ page: pageNum, lines: pageLines })

    if (pageNum === 1) {
      for (const line of pageLines.slice(0, 6)) {
        const wefMatch = line.match(/(?:W\.?\s*E\.?\s*F\.?|WEF|EFFECTIVE\s*FROM)[:\s-]*([0-9]{1,2}[-/.][0-9]{1,2}[-/.][0-9]{2,4})/i)
        if (wefMatch && !detectedHeader.wef_date) {
          detectedHeader.wef_date = wefMatch[1]
        }
        if (!detectedHeader.company && line.length > 3 && !/price\s*list|wef/i.test(line)) {
          detectedHeader.company = normalizeOcrSpacing(line)
        } else if (!detectedHeader.title && /price\s*list|stock\s*list|catalog/i.test(line)) {
          detectedHeader.title = normalizeOcrSpacing(line)
        }
      }
    }

    for (const vRow of visualRows) {
      const tokens = vRow.words
      if (tokens.length === 0) continue

      // Check if this visual row is a table header row (e.g. Particulars | Section | Main | 2P ...)
      const keywordMatches = tokens.filter((t) => headerKeywords.test(t.text.replace(/[:.,]/g, '').trim()))
      const seriesNumMatches = tokens.filter((t) => /^(main|2p|aux-a|aux-b|[1-9]|10)$/i.test(t.text.trim()))
      if (keywordMatches.length >= 2 || (keywordMatches.length >= 1 && seriesNumMatches.length >= 3)) {
        // Keep each header token separate (do NOT merge adjacent series headers like 2P / Aux-A / Aux-B)
        const rawLabels = tokens.map((t) => t.text.trim())
        const { cols, repairs } = normalizeSeriesHeaders(rawLabels)
        headerRepairs.push(...repairs)

        columns = cols
        colCenters = tokens.map((t) => (t.bbox.x0 + t.bbox.x1) / 2)
        colIntervals = tokens.map((t, idx) => {
          const leftDiv = colDividers.filter((d) => d <= t.bbox.x0 + 4).pop()
          const rightDiv = colDividers.find((d) => d >= t.bbox.x1 - 4)
          const midLeft = idx > 0 ? (colCenters[idx - 1] + colCenters[idx]) / 2 : 0
          const midRight = idx < tokens.length - 1 ? (colCenters[idx] + colCenters[idx + 1]) / 2 : Infinity
          return [leftDiv ?? midLeft, rightDiv ?? midRight]
        })
        continue
      }

      if (columns.length === 0) continue
      if (/^(page\s*\d+|price\s*list|w\.?e\.?f)/i.test(vRow.text)) continue

      // Assign each token to its exact column using OpenCV interval or nearest X-center
      const buckets = columns.map(() => [])
      const confBuckets = columns.map(() => [])
      const uncertainCells = []

      for (const t of tokens) {
        const tx = (t.bbox.x0 + t.bbox.x1) / 2
        let bestIdx = -1

        // Try interval match first
        for (let i = 0; i < colIntervals.length; i++) {
          if (tx >= colIntervals[i][0] && tx <= colIntervals[i][1]) {
            bestIdx = i
            break
          }
        }
        if (bestIdx === -1) {
          let bestDist = Infinity
          for (let i = 0; i < colCenters.length; i++) {
            const d = Math.abs(tx - colCenters[i])
            if (d < bestDist) {
              bestDist = d
              bestIdx = i
            }
          }
        }

        const tokenText = t.text.trim()
        const conf = Number(t.confidence ?? pageObj.confidence / 100 ?? 0.9)
        buckets[bestIdx].push(tokenText)
        confBuckets[bestIdx].push(conf <= 1 ? conf * 100 : conf)

        // Flag if multiple distinct numbers landed in the same series cell (possible column bleed)
        if (bestIdx >= 2 && buckets[bestIdx].length > 1) {
          uncertainCells.push(columns[bestIdx])
        }
        if ((conf <= 1 ? conf * 100 : conf) < 75) {
          uncertainCells.push(columns[bestIdx])
        }
      }

      const cellValues = buckets.map((b) => b.join(' ').trim())
      const nonEmptyCount = cellValues.filter(Boolean).length
      const hasNumericPrice = cellValues.slice(1).some((v) => /\d{2,}/.test(v))

      // Group / category banner row (e.g. "TATA - HEAVY COMMERCIAL VEHICLES")
      if (nonEmptyCount <= 2 && !hasNumericPrice && vRow.text.length >= 3) {
        currentCategory = normalizeOcrSpacing(vRow.text)
        continue
      }

      if (nonEmptyCount >= 2 || (cellValues[0] && hasNumericPrice)) {
        const valuesObj = {}
        columns.forEach((c, i) => {
          valuesObj[c] = cellValues[i] || ''
        })
        const activeNameCol = columns.find((c) => /particular|item|model|product|desc/i.test(c)) || columns[0]
        const activeSecCol = columns.find((c) => /section|size|spec/i.test(c)) || null
        const allConfs = confBuckets.flat()
        const textConf = allConfs.length > 0
          ? Math.round(allConfs.reduce((a, b) => a + b, 0) / allConfs.length)
          : Math.round(pageObj.confidence || 90)
        const structureConf = colDividers.length >= 3 ? 96 : 85
        const mappingConf = uncertainCells.length === 0 ? 95 : Math.max(55, 90 - uncertainCells.length * 10)

        rows.push({
          page: pageNum,
          category: currentCategory,
          nameCol: activeNameCol,
          sectionCol: activeSecCol,
          values: valuesObj,
          text_confidence: textConf,
          structure_confidence: structureConf,
          mapping_confidence: mappingConf,
          uncertain_cells: [...new Set(uncertainCells)]
        })
      }
    }
  }

  return {
    header: detectedHeader,
    columns,
    rows,
    raw_text: rawTextOut,
    headerRepairs
  }
}

/**
 * Convert extracted STOCK_LIST columns & rows into the canonical Matrix JSON schema:
 * { main_group, series: [...], items: [{ item_name, section, main_group, prices: { series: number|null } }] }
 */
export function buildMatrixFromStockExtraction(extracted) {
  const columns = Array.isArray(extracted?.columns) ? extracted.columns : []
  const rows = Array.isArray(extracted?.rows) ? extracted.rows : []

  const nameCol =
    columns.find((c) => /particular|item|model|product|desc/i.test(c)) || columns[0] || 'Particulars'
  const sectionCol =
    columns.find((c) => /section|size|spec/i.test(c)) || null
  const ignoreCols = new Set(
    [nameCol, sectionCol].filter(Boolean)
  )
  const seriesSet = new Set()
  const series = []
  for (const r of rows) {
    for (const k of Object.keys(r.values || {})) {
      if (k === r.nameCol || k === r.sectionCol) continue
      if (/^(particular|item|model|product|desc|section|size|spec|sr\.?\s*no|hsn|gst|uom|qty|remark|total)$/i.test(k)) continue
      if (!seriesSet.has(k)) {
        seriesSet.add(k)
        series.push(k)
      }
    }
  }

  const items = []
  const seenNames = new Map()

  for (const r of rows) {
    const vals = r.values || {}
    const rowNameCol = r.nameCol || nameCol
    const rowSecCol = r.sectionCol || sectionCol
    const itemName = normalizeOcrSpacing(vals[rowNameCol] || Object.values(vals)[0] || '')
    if (!itemName) continue
    let section = rowSecCol ? String(vals[rowSecCol] || '').trim() : ''
    const mainGroup = normalizeOcrSpacing(r.category || extracted?.header?.title || 'General')

    // If Section cell absorbed trailing series prices (e.g. "70X11 2742 2674 ..."), split them out cleanly
    const secTokens = section.split(/\s+/).filter(Boolean)
    const overflowPricesFromSection = []
    if (secTokens.length > 1) {
      section = secTokens[0]
      for (const tok of secTokens.slice(1)) {
        const cleanNum = tok.replace(/[₹,]/g, '')
        if (/^\d+(\.\d+)?$/.test(cleanNum)) {
          overflowPricesFromSection.push(Number(cleanNum))
        }
      }
    }

    const prices = {}
    const uncertainCells = [...(r.uncertain_cells || [])]
    for (let sIdx = 0; sIdx < series.length; sIdx++) {
      const sCol = series[sIdx]
      if (prices[sCol] !== undefined) continue

      const raw = String(vals[sCol] || '').trim()
      if (!raw || /^[-–—]+$/.test(raw) || /^(n\/?a|nil|none)$/i.test(raw)) {
        prices[sCol] = null
      } else {
        const spaceParts = raw.split(/\s+/).map((p) => p.replace(/[₹,]/g, '')).filter(Boolean)
        if (spaceParts.length === 1 && /^\d+(\.\d+)?$/.test(spaceParts[0])) {
          prices[sCol] = Number(spaceParts[0])
        } else if (spaceParts.length > 1 && spaceParts.every((p) => /^\d+(\.\d+)?$/.test(p))) {
          prices[sCol] = Number(spaceParts[0])
          uncertainCells.push(sCol)
          for (let k = 1; k < spaceParts.length && sIdx + k < series.length; k++) {
            const nextCol = series[sIdx + k]
            if (!String(vals[nextCol] || '').trim() && prices[nextCol] === undefined) {
              prices[nextCol] = Number(spaceParts[k])
              uncertainCells.push(nextCol)
            }
          }
        } else {
          prices[sCol] = null
          uncertainCells.push(sCol)
        }
      }
    }

    // Fill leading empty series columns if Section cell absorbed trailing prices
    if (overflowPricesFromSection.length > 0) {
      let oIdx = 0
      for (let sIdx = 0; sIdx < series.length && oIdx < overflowPricesFromSection.length; sIdx++) {
        const sCol = series[sIdx]
        if (prices[sCol] === null) {
          prices[sCol] = overflowPricesFromSection[oIdx++]
          uncertainCells.push(sCol)
        }
      }
    }

    const dedupKey = `${mainGroup.toLowerCase()}::${itemName.toLowerCase()}`
    if (seenNames.has(dedupKey)) {
      const prev = seenNames.get(dedupKey)
      // Merge missing prices without duplicating item model
      for (const sCol of series) {
        if (prev.prices[sCol] === null && prices[sCol] !== null) {
          prev.prices[sCol] = prices[sCol]
        }
      }
      continue
    }

    const itemEntry = {
      item_name: itemName,
      section,
      main_group: mainGroup,
      page: r.page || 1,
      text_confidence: r.text_confidence ?? 90,
      structure_confidence: r.structure_confidence ?? 85,
      mapping_confidence: r.mapping_confidence ?? 90,
      uncertain_cells: [...new Set(uncertainCells)],
      prices
    }
    seenNames.set(dedupKey, itemEntry)
    items.push(itemEntry)
  }

  return {
    main_group: items[0]?.main_group || extracted?.header?.title || 'General',
    series,
    items
  }
}

/**
 * Extract digital text & word bounding boxes from PDF in pure Node.js (zero Python/RAM overhead).
 */
async function extractPdfPagesWithPdfJs(fileBase64) {
  const b64 = String(fileBase64 || '').replace(/^data:[^;]+;base64,/, '')
  const data = new Uint8Array(Buffer.from(b64, 'base64'))
  const doc = await pdfjsLib.getDocument({ data, useSystemFonts: true }).promise
  const pages = []

  for (let p = 1; p <= doc.numPages; p++) {
    const page = await doc.getPage(p)
    const viewport = page.getViewport({ scale: 1.0 })
    const tc = await page.getTextContent()
    const words = []
    for (const item of tc.items || []) {
      const txt = String(item.str || '').trim()
      if (!txt) continue
      const x0 = Number(item.transform?.[4] || 0)
      const yTop = viewport.height - Number(item.transform?.[5] || 0)
      const w = Number(item.width || txt.length * 5)
      const h = Number(item.height || 10)
      words.push({
        text: txt,
        confidence: 0.99,
        bbox: { x0, y0: yTop - h, x1: x0 + w, y1: yTop }
      })
    }
    if (words.length > 0) {
      pages.push({
        page: p,
        confidence: 99,
        text: words.map((w) => w.text).join(' '),
        words
      })
    }
  }
  return pages
}

/**
 * Run local Python PyMuPDF + OpenCV + RapidOCR pipeline (scripts/ocr_auditor.py).
 */
async function runPythonRapidOcr({ fileBase64, mimeType }) {
  const b64 = String(fileBase64 || '').replace(/^data:[^;]+;base64,/, '')
  if (!b64) throw new Error('Empty file payload for OCR.')

  const ext = String(mimeType || '').toLowerCase().includes('pdf') ? '.pdf' : '.png'
  const tmpFile = path.join(os.tmpdir(), `gst_ocr_${Date.now()}_${Math.random().toString(36).slice(2)}${ext}`)
  const scriptPath = path.resolve(process.cwd(), 'scripts', 'ocr_auditor.py')

  await fs.writeFile(tmpFile, Buffer.from(b64, 'base64'))
  try {
    const stdout = await new Promise((resolve, reject) => {
      const proc = spawn('python', [scriptPath, tmpFile, mimeType || ''], {
        windowsHide: true
      })
      let out = ''
      let err = ''
      proc.stdout.on('data', (d) => { out += d.toString() })
      proc.stderr.on('data', (d) => { err += d.toString() })
      proc.on('error', reject)
      proc.on('close', (code) => {
        if (code !== 0) {
          reject(new Error(err || out || `Python OCR exited with code ${code}`))
        } else {
          resolve(out)
        }
      })
    })

    return JSON.parse(stdout)
  } finally {
    await fs.unlink(tmpFile).catch(() => {})
  }
}

/**
 * 100% Free Local OCR Auditor:
 * 1) Prefers Python PyMuPDF + OpenCV + RapidOCR (supports multi-page PDFs & images at 250 DPI).
 * 2) Falls back to Tesseract.js if Python/RapidOCR is not available.
 */
export async function auditDocumentWithLocalOcr({ pageImages = [], fileBase64, mimeType }) {
  let ocrPages = []
  let avgConfidence = 0
  let fallbackImagesFromPy = []
  const isPdf = String(mimeType || '').toLowerCase().includes('pdf')

  // 1) If client already rendered pageImages, run Tesseract directly
  if (Array.isArray(pageImages) && pageImages.length > 0) {
    // handled below in Tesseract block
  } else if (fileBase64) {
    // 2) For digital PDFs, try pure-Node pdfjs-dist first (instant, zero Python RAM)
    if (isPdf) {
      try {
        const digitalPages = await extractPdfPagesWithPdfJs(fileBase64)
        const totalDigitalWords = digitalPages.reduce((s, p) => s + p.words.length, 0)
        if (totalDigitalWords >= 15) {
          ocrPages = digitalPages
          avgConfidence = 99
        }
      } catch {
        // ignore and try Python OCR
      }
    }

    // 3) Try Python PyMuPDF + OpenCV + RapidOCR
    if (ocrPages.length === 0) {
      try {
        const pyResult = await runPythonRapidOcr({ fileBase64, mimeType })
        if (pyResult.rejected) {
          return postValidateAuditResult({
            status: 'REJECTED',
            rejection_reason:
              pyResult.rejection_reason ||
              'Please upload a properly written and clear bill/stock image.'
          })
        }
        if (pyResult.fallback_tesseract && Array.isArray(pyResult.page_images)) {
          fallbackImagesFromPy = pyResult.page_images
        } else {
          ocrPages = Array.isArray(pyResult.pages) ? pyResult.pages : []
          avgConfidence = Number(pyResult.avg_confidence || 0)
        }
      } catch (pyErr) {
        // If PDF and Python failed (e.g. MemoryError), ask client to render pages via pdfjs-legacy for Tesseract
        if (isPdf) {
          return {
            status: 'NEEDS_PAGE_IMAGES',
            needs_page_images: true,
            reason: pyErr.message
          }
        }
      }
    }
  }

  // Fallback to Tesseract.js if ocrPages still empty
  if (ocrPages.length === 0) {
    const images = fallbackImagesFromPy.length > 0
      ? fallbackImagesFromPy
      : Array.isArray(pageImages) && pageImages.length > 0
        ? pageImages
        : fileBase64 && (!mimeType || !mimeType.includes('pdf'))
          ? [fileBase64]
          : []

    if (images.length === 0) {
      throw new Error('No readable pages or images provided for local OCR.')
    }

    const worker = await createWorker('eng')
    let totalConfidence = 0

    try {
      for (let i = 0; i < images.length; i++) {
        const b64 = String(images[i] || '').replace(/^data:[^;]+;base64,/, '')
        if (!b64) continue
        const buf = Buffer.from(b64, 'base64')
        const { data } = await worker.recognize(buf)
        totalConfidence += Number(data?.confidence || 0)

        const words = []
        const blocks = data?.blocks || []
        for (const block of blocks) {
          for (const para of block.paragraphs || []) {
            for (const line of para.lines || []) {
              for (const word of line.words || []) {
                words.push({ text: word.text, bbox: word.bbox })
              }
            }
          }
        }

        ocrPages.push({
          page: i + 1,
          confidence: data?.confidence || 0,
          text: data?.text || '',
          words
        })
      }
    } finally {
      await worker.terminate()
    }
    avgConfidence = ocrPages.length > 0 ? totalConfidence / ocrPages.length : 0
  }

  const allText = ocrPages.map((p) => p.text).join('\n')

  if (avgConfidence < 30 && allText.trim().length < 25) {
    return postValidateAuditResult({
      status: 'REJECTED',
      rejection_reason:
        'Please upload a properly written and clear bill/stock image. OCR confidence was too low to read text reliably.'
    })
  }

  const isGstInvoice =
    /\b(tax\s*invoice|bill\s*of\s*supply)\b/i.test(allText) &&
    /\b(cgst|sgst|igst|grand\s*total)\b/i.test(allText)

  if (isGstInvoice) {
    const gstinMatches = allText.toUpperCase().match(/\b[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]\b/g) || []
    const stockLike = extractStockListFromOcrPages(ocrPages)
    return postValidateAuditResult({
      status: 'REVIEW_REQUIRED',
      document_type: 'GST_INVOICE',
      supplier: { gstin: gstinMatches[0] || null },
      invoice: {
        buyer_gstin: gstinMatches[1] || null,
        items: []
      },
      columns: stockLike.columns,
      rows: stockLike.rows,
      raw_text: stockLike.raw_text,
      warnings: ['Local OCR classified this as a GST Invoice. Review supplier GSTIN and line items before importing.']
    })
  }

  const extracted = extractStockListFromOcrPages(ocrPages)
  const matrix = buildMatrixFromStockExtraction(extracted)
  const warnings = []
  if (avgConfidence < 65) {
    warnings.push(`Moderate OCR clarity (avg confidence ${Math.round(avgConfidence)}%). Please verify extracted values.`)
  }
  if (extracted.headerRepairs?.length > 0) {
    warnings.push(...extracted.headerRepairs)
  }

  return postValidateAuditResult({
    status: 'REVIEW_REQUIRED',
    document_type: 'STOCK_LIST',
    header: extracted.header,
    columns: extracted.columns,
    rows: extracted.rows,
    matrix,
    raw_text: extracted.raw_text,
    warnings
  })
}

/**
 * Split a category banner (e.g. "TATA - HEAVY COMMERCIAL VEHICLES") into
 * { primaryGroup, subGroup } without hardcoding any manufacturer.
 */
export function splitCategoryHierarchy(categoryStr) {
  const clean = String(categoryStr || '').trim()
  if (!clean) return { primaryGroup: '', subGroup: '' }

  const parts = clean
    .split(/\s*(?:-|–|—|->|→|\/|>|:)\s*/)
    .map((p) => p.trim())
    .filter(Boolean)

  if (parts.length >= 2) {
    return {
      primaryGroup: parts[0],
      subGroup: parts.slice(1).join(' - ')
    }
  }
  return { primaryGroup: clean, subGroup: '' }
}

/**
 * Returns true if a price cell is blank or a dash ("-", "--", "N/A") — meaning
 * no variant should be auto-generated unless the user manually enables it.
 */
export function isDashOrEmptyPrice(val) {
  if (val === null || val === undefined) return true
  const s = String(val).trim()
  if (!s) return true
  return /^[-–—]+$/.test(s) || /^(n\/?a|nil|none)$/i.test(s)
}

/**
 * Check if free open-source Ollama is running locally and list available models.
 */
export async function checkOllamaStatus(ollamaUrl = 'http://localhost:11434') {
  try {
    const res = await fetch(`${ollamaUrl.replace(/\/+$/, '')}/api/tags`, {
      signal: AbortSignal.timeout(2000)
    })
    if (!res.ok) return { running: false, models: [] }
    const data = await res.json()
    const models = Array.isArray(data?.models) ? data.models.map((m) => m.name) : []
    return { running: true, models }
  } catch {
    return { running: false, models: [] }
  }
}

/**
 * Optional free open-source LLM (Ollama) structure refinement on top of local OCR text.
 * Never invents numbers; structures manufacturer, subgroup, base item, specification & variants.
 */
export async function auditWithOllama({
  rawText,
  matrixContext = null,
  model = 'qwen2.5:7b',
  ollamaUrl = 'http://localhost:11434'
}) {
  const endpoint = `${ollamaUrl.replace(/\/+$/, '')}/api/generate`
  const contextBlock = matrixContext
    ? `STRUCTURED OCR TABLE CELLS:\n${JSON.stringify(matrixContext).slice(0, 10000)}\n\n`
    : ''
  const prompt = `You are an expert Indian Stock Price-List Matrix Auditor.
Convert the OCR table below into this EXACT JSON matrix structure:
{
  "main_group": string,
  "series": string[],
  "items": [
    {
      "item_name": string,
      "section": string,
      "main_group": string,
      "page": number,
      "prices": { "<series_name>": number | null }
    }
  ]
}
STRICT RULES:
1. Keep ONE item object per model name (do NOT duplicate item_name for every series).
2. Map each price to its exact series column.
3. Blank or "-" cells MUST be null (never 0, never invent prices).
4. Preserve section/size (e.g. "70X11") separately from item_name and series.
5. Preserve multi-page group and series continuity.

${contextBlock}OCR TEXT:
${String(rawText || '').slice(0, 8000)}`

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ model, prompt, format: 'json', stream: false })
  })
  if (!res.ok) {
    throw new Error(`Ollama API error (${res.status}). Ensure Ollama is running on ${ollamaUrl}.`)
  }
  const json = await res.json()
  const parsed = JSON.parse(json.response || '{}')

  // Convert Ollama matrix JSON back into both matrix and rows for uniform downstream handling
  const series = Array.isArray(parsed.series) ? parsed.series : []
  const items = Array.isArray(parsed.items) ? parsed.items : []
  const columns = ['Particulars', 'Section', ...series]
  const rows = items.map((it) => {
    const values = { Particulars: it.item_name || '', Section: it.section || '' }
    for (const s of series) {
      const p = it.prices?.[s]
      values[s] = p === null || p === undefined ? '' : String(p)
    }
    return {
      page: it.page || 1,
      category: it.main_group || parsed.main_group || null,
      values
    }
  })

  return postValidateAuditResult({
    status: 'REVIEW_REQUIRED',
    document_type: 'STOCK_LIST',
    header: { company: null, title: parsed.main_group || null, wef_date: null },
    columns,
    rows,
    matrix: {
      main_group: parsed.main_group || 'General',
      series,
      items: items.map((it) => ({
        item_name: it.item_name || '',
        section: it.section || '',
        main_group: it.main_group || parsed.main_group || 'General',
        page: it.page || 1,
        text_confidence: 88,
        structure_confidence: 85,
        mapping_confidence: 85,
        uncertain_cells: [],
        prices: it.prices || {}
      }))
    },
    raw_text: [{ page: 1, lines: String(rawText || '').split(/\r?\n/) }],
    warnings: [`Structured via local open-source Ollama (${model}). Please verify extracted matrix.`]
  })
}

/**
 * Evaluate whether deterministic Local OCR already produced clean structured columns & rows.
 */
export function isLocalOcrStructured(localRes) {
  if (!localRes || localRes.status === 'REJECTED') return true
  if (localRes.document_type !== 'STOCK_LIST') return false
  const cols = Array.isArray(localRes.columns) ? localRes.columns : []
  const rows = Array.isArray(localRes.rows) ? localRes.rows : []
  if (cols.length < 2 || rows.length < 2) return false

  const firstCol = cols[0]
  const populated = rows.filter((r) => String(r.values?.[firstCol] || '').trim().length > 0).length
  return populated >= Math.ceil(rows.length * 0.5)
}

/**
 * Smart Auto-Hybrid Router:
 * - Part 1: Runs Free Local OCR (PyMuPDF + OpenCV + RapidOCR) for exact numbers & coordinates.
 * - Part 2: If Local OCR structure is clean, uses it directly (fast, zero LLM overhead).
 *           If Local OCR is unstructured/messy and Ollama is running locally, invokes Ollama
 *           to logically structure fields/tables.
 */
export async function auditDocumentSmartHybrid({
  pageImages = [],
  fileBase64,
  mimeType,
  model,
  ollamaUrl = 'http://localhost:11434'
}) {
  const localRes = await auditDocumentWithLocalOcr({ pageImages, fileBase64, mimeType })
  if (localRes.status === 'REJECTED' || localRes.needs_page_images) {
    return localRes
  }

  if (isLocalOcrStructured(localRes)) {
    return {
      ...localRes,
      engine_used: 'local_ocr',
      warnings: [
        ...(localRes.warnings || []),
        'Engine: Free Local OCR (PyMuPDF + RapidOCR) — high-clarity table extracted directly (Ollama skipped).'
      ]
    }
  }

  const ollamaStatus = await checkOllamaStatus(ollamaUrl)
  if (ollamaStatus.running && ollamaStatus.models.length > 0) {
    const chosenModel = model && ollamaStatus.models.includes(model)
      ? model
      : ollamaStatus.models[0]
    const joinedText = (localRes.raw_text || [])
      .map((p) => `--- Page ${p.page} ---\n${(p.lines || []).join('\n')}`)
      .join('\n\n')

    try {
      const ollamaRes = await auditWithOllama({
        rawText: joinedText,
        matrixContext: localRes.matrix || localRes.rows,
        model: chosenModel,
        ollamaUrl
      })
      if ((ollamaRes.rows?.length || 0) >= (localRes.rows?.length || 0)) {
        return {
          ...ollamaRes,
          engine_used: `local_ocr+ollama:${chosenModel}`,
          warnings: [
            ...(ollamaRes.warnings || []),
            `Engine: RapidOCR text + Ollama (${chosenModel}) used for logical table structuring.`
          ]
        }
      }
    } catch {
      // Fall back safely to local OCR output if Ollama fails
    }
  }

  return {
    ...localRes,
    engine_used: 'local_ocr',
    warnings: [
      ...(localRes.warnings || []),
      'Engine: Free Local OCR (Ollama not running or did not improve structure).'
    ]
  }
}

const STATE_CODE_NAMES = {
  '01': 'Jammu & Kashmir', '02': 'Himachal Pradesh', '03': 'Punjab', '04': 'Chandigarh',
  '05': 'Uttarakhand', '06': 'Haryana', '07': 'Delhi', '08': 'Rajasthan',
  '09': 'Uttar Pradesh', '10': 'Bihar', '11': 'Sikkim', '12': 'Arunachal Pradesh',
  '13': 'Nagaland', '14': 'Manipur', '15': 'Mizoram', '16': 'Tripura',
  '17': 'Meghalaya', '18': 'Assam', '19': 'West Bengal', '20': 'Jharkhand',
  '21': 'Odisha', '22': 'Chhattisgarh', '23': 'Madhya Pradesh', '24': 'Gujarat',
  '26': 'Dadra & Nagar Haveli and Daman & Diu', '27': 'Maharashtra', '29': 'Karnataka',
  '30': 'Goa', '31': 'Lakshadweep', '32': 'Kerala', '33': 'Tamil Nadu',
  '34': 'Puducherry', '35': 'Andaman & Nicobar Islands', '36': 'Telangana',
  '37': 'Andhra Pradesh', '38': 'Ladakh'
}

const ALL_INDIAN_STATES = new Set(Object.values(STATE_CODE_NAMES).map((s) => s.toLowerCase()))

function cleanPartyFieldNoise(val = '') {
  return String(val || '')
    .replace(/\s+/g, ' ')
    .replace(/\s+\d+\s*[.\-]\s*$/, '')
    .trim()
}

function extractCityFromText(text, stateName = '') {
  const stateLower = String(stateName || '').toLowerCase()
  const isStateOrCountry = (tok) => {
    const t = tok.toLowerCase()
    return !t || t === 'india' || t === stateLower || ALL_INDIAN_STATES.has(t) || /^\d+$/.test(t)
  }

  const pinRegex = /([^\n\r]{3,120}?)[,\s\-]+(\d{6})\b/g
  let m
  while ((m = pinRegex.exec(text)) !== null) {
    const parts = m[1]
      .split(/[,;\n\r]+/)
      .map((p) => p.replace(/^(?:at|po|tal|ta|dist|district)\s*[:.\-]?\s*/i, '').trim())
      .filter((p) => p.length >= 2 && !isStateOrCountry(p))
    if (parts.length > 0) {
      return parts[parts.length - 1].slice(0, 50)
    }
  }

  const jurisMatch = text.match(/Jurisdictional\s*Office\s*[:\-]?\s*[^\n\r(]*\(([A-Za-z\s]{3,40})\)/i)
  if (jurisMatch && !isStateOrCountry(jurisMatch[1].trim())) {
    return jurisMatch[1].trim()
  }

  const cityLabelMatch = text.match(/\bCity\s*[:\-]\s*([A-Za-z\s]{2,40})/i)
  if (cityLabelMatch && !isStateOrCountry(cityLabelMatch[1].trim())) {
    return cityLabelMatch[1].trim()
  }

  return ''
}

/**
 * Deterministic extraction of Indian GST Party / Ledger fields from OCR text.
 */
export function extractPartyDetailsFromOcrText(rawText, defaultGroup = 'Sundry Creditors') {
  const text = String(rawText || '')
  // Split inline GST REG-06 numbered table labels onto separate lines for clean field boundaries
  const structuredText = text.replace(
    /\s+(?=[1-9]\s*[.\-]\s*(?:Legal\s*Name|Trade\s*Name|Constitution\s*of\s*Business|Address\s*of\s*Principal|Principal\s*Place|Date\s*of\s*Liability|Period\s*of\s*Validity|Type\s*of\s*Registration|Particulars\s*of\s*Approving))/gi,
    '\n'
  )
  const lines = structuredText.split(/\r?\n/).map((l) => l.trim()).filter(Boolean)

  const gstinMatch = text.toUpperCase().match(/\b[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]\b/)
  const gstin = gstinMatch ? gstinMatch[0] : ''
  const gstinCheck = gstin ? validateGstinOffline(gstin) : { valid: false, error: 'GSTIN not found' }

  const panMatch = text.toUpperCase().match(/\b[A-Z]{5}[0-9]{4}[A-Z]\b/)
  const pan = gstin ? gstin.slice(2, 12) : (panMatch ? panMatch[0] : '')

  const stateCode = gstin ? gstin.slice(0, 2) : ''
  const state = STATE_CODE_NAMES[stateCode] || stateCode || ''

  const emailMatch = text.match(/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/)
  const email = emailMatch ? emailMatch[0] : ''

  const mobileMatch = text.match(/(?:\+91[\s-]?)?([6-9]\d{9})\b/)
  const mobile = mobileMatch ? mobileMatch[1] : ''

  const ifscMatch = text.toUpperCase().match(/\b[A-Z]{4}0[A-Z0-9]{6}\b/)
  const ifscCode = ifscMatch ? ifscMatch[0] : ''

  const accMatch = text.match(/(?:A\/C|Account|Acc)\s*(?:No\.?|Number)?\s*[:#-]?\s*(\d{9,18})\b/i)
  const accountNo = accMatch ? accMatch[1] : ''

  const upiMatch = text.match(/\b[a-zA-Z0-9._-]+@(?:okaxis|okicici|okhdfcbank|oksbi|ybl|ibl|axl|paytm|upi)\b/i)
  const upiCode = upiMatch ? upiMatch[0] : ''

  const extractLabeledField = (labelPattern) => {
    const re = new RegExp(
      `(?:^|\\n)\\s*(?:\\d+\\s*[.\\-]\\s*)?${labelPattern}\\s*[:\\-]?\\s*([^\\n\\r]{2,120})`,
      'i'
    )
    const m = structuredText.match(re)
    if (!m) return ''
    return cleanPartyFieldNoise(
      m[1]
        .replace(/\b\d+\s*[.\-]\s*(?:Legal\s*Name|Trade\s*Name|Constitution|Address|Date\s*of|Period\s*of).*$/i, '')
        .trim()
    )
  }

  const tradeNameRaw = extractLabeledField('Trade\\s*Name(?:\\s*,?\\s*if\\s*any)?')
  const legalNameRaw = extractLabeledField('Legal\\s*Name')
  const partyLineRaw = extractLabeledField('(?:Party\\s*Name|Supplier\\s*Name|Buyer\\s*Name|Name\\s*of\\s*Supplier|M\\/s\\.?)')

  const isNA = (v) => !v || /^(?:na|n\/a|not\s*applicable|nil|-+)$/i.test(v)
  const tradeName = !isNA(tradeNameRaw) ? normalizeOcrSpacing(tradeNameRaw) : ''
  const legalName = !isNA(legalNameRaw) ? normalizeOcrSpacing(legalNameRaw) : ''
  const partyLine = !isNA(partyLineRaw) ? normalizeOcrSpacing(partyLineRaw.replace(/^(?:M\/s\.?\s*)/i, '')) : ''

  let name = tradeName || legalName || partyLine
  if (!name) {
    const firstHeader = lines.find(
      (l) =>
        l.length >= 4 &&
        !/^(tax\s*invoice|bill\s*of\s*supply|gstin|form\s*gst|government|registration|page\s*\d+|annexure)/i.test(l)
    )
    name = firstHeader ? normalizeOcrSpacing(firstHeader) : ''
  }

  const contactPerson = tradeName && legalName && tradeName.toLowerCase() !== legalName.toLowerCase() ? legalName : ''

  let address = ''
  const addrMatch = structuredText.match(
    /(?:^|\n)\s*(?:\d+\s*[.\-]\s*)?(?:Address\s+of\s+Principal\s+Place\s+of\s*Business|Principal\s+Place\s+of\s*Business|Registered\s+Address|Billing\s+Address|Address)\s*[:\-]?\s*([\s\S]{5,240}?)(?=\n\s*(?:\d+\s*[.\-]\s*(?:Date\s*of|Period\s*of|Type\s*of|Particulars)|Date\s*of\s*Liability|Period\s*of\s*Validity|GSTIN|PAN|Mobile|Phone|Email|Bank|Signature|$))/i
  )
  if (addrMatch) {
    address = addrMatch[1]
      .replace(/^(?:of\s+Principal\s+Place\s+of\s+Business|Principal\s+Place\s+of\s+Business)\s*[:\-]?\s*/i, '')
      .replace(/\b\d+\s*[.\-]\s*(?:Date\s*of\s*Liability|Period\s*of\s*Validity).*$/i, '')
      .replace(/\s+/g, ' ')
      .trim()
  }

  const city = extractCityFromText(address || structuredText, state)

  return {
    name,
    shortName: name ? name.split(/\s+/).slice(0, 2).join(' ').slice(0, 20) : '',
    group: defaultGroup,
    regType: gstin ? 'Regular' : 'Unregistered',
    gstin,
    gstinValid: gstinCheck.valid,
    gstinError: gstinCheck.valid ? '' : gstinCheck.error,
    pan,
    address,
    city,
    state,
    mobile,
    email,
    contactPerson,
    accountNo,
    ifscCode,
    upiCode
  }
}

/**
 * Scan Sundry Creditor / Debtor PDF or Image using PyMuPDF + RapidOCR + optional Ollama auto-fill.
 */
export async function scanPartyDocumentWithLocalOcr({
  fileBase64,
  pageImages = [],
  mimeType,
  defaultGroup = 'Sundry Creditors',
  mode = 'auto',
  model,
  ollamaUrl = 'http://localhost:11434'
}) {
  let ocrPages = []
  let avgConfidence = 0
  let fallbackImagesFromPy = []
  const isPdf = String(mimeType || '').toLowerCase().includes('pdf')

  if (Array.isArray(pageImages) && pageImages.length > 0) {
    // handled by Tesseract below
  } else if (fileBase64) {
    if (isPdf) {
      try {
        const digitalPages = await extractPdfPagesWithPdfJs(fileBase64)
        const totalDigitalWords = digitalPages.reduce((s, p) => s + p.words.length, 0)
        if (totalDigitalWords >= 10) {
          ocrPages = digitalPages
          avgConfidence = 99
        }
      } catch {
        // ignore and try Python
      }
    }

    if (ocrPages.length === 0) {
      try {
        const pyResult = await runPythonRapidOcr({ fileBase64, mimeType })
        if (pyResult.rejected) {
          return {
            status: 'REJECTED',
            rejection_reason: pyResult.rejection_reason || 'Please upload a clear bill, GST certificate, or party card.'
          }
        }
        if (pyResult.fallback_tesseract && Array.isArray(pyResult.page_images)) {
          fallbackImagesFromPy = pyResult.page_images
        } else {
          ocrPages = Array.isArray(pyResult.pages) ? pyResult.pages : []
          avgConfidence = Number(pyResult.avg_confidence || 0)
        }
      } catch (pyErr) {
        if (isPdf) {
          return { status: 'NEEDS_PAGE_IMAGES', needs_page_images: true, reason: pyErr.message }
        }
      }
    }
  }

  if (ocrPages.length === 0) {
    const images = fallbackImagesFromPy.length > 0
      ? fallbackImagesFromPy
      : Array.isArray(pageImages) && pageImages.length > 0
        ? pageImages
        : fileBase64 && (!mimeType || !mimeType.includes('pdf'))
          ? [fileBase64]
          : []
    if (images.length === 0) throw new Error('No readable pages or images provided for party scan.')

    const worker = await createWorker('eng')
    let totalConf = 0
    try {
      for (let i = 0; i < images.length; i++) {
        const b64 = String(images[i] || '').replace(/^data:[^;]+;base64,/, '')
        if (!b64) continue
        const { data } = await worker.recognize(Buffer.from(b64, 'base64'))
        totalConf += Number(data?.confidence || 0)
        ocrPages.push({ page: i + 1, confidence: data?.confidence || 0, text: data?.text || '', words: [] })
      }
    } finally {
      await worker.terminate()
    }
    avgConfidence = ocrPages.length > 0 ? totalConf / ocrPages.length : 0
  }

  const rawText = ocrPages.map((p) => p.text || (p.words || []).map((w) => w.text).join(' ')).join('\n')
  const extracted = extractPartyDetailsFromOcrText(rawText, defaultGroup)
  let engineUsed = 'local_ocr'

  // Use local Ollama whenever running in 'auto' or 'ollama' mode so semantic extraction overrides noisy regexes
  if (mode === 'ollama' || mode === 'auto') {
    const ollamaStatus = await checkOllamaStatus(ollamaUrl)
    if (ollamaStatus.running && ollamaStatus.models.length > 0) {
      const chosenModel = model && ollamaStatus.models.includes(model) ? model : ollamaStatus.models[0]
      try {
        const prompt = `You are an expert Indian GST & Accounting Auditor. Extract Party / Ledger master details from the OCR text as JSON ONLY:
{
  "name": string,
  "shortName": string,
  "gstin": string,
  "pan": string,
  "address": string,
  "city": string,
  "state": string,
  "mobile": string,
  "email": string,
  "contactPerson": string,
  "accountNo": string,
  "ifscCode": string,
  "upiCode": string
}
Strict Rules:
1. If this is Form GST REG-06 (Registration Certificate):
   - "name" MUST be the "Trade Name" (e.g. "SHREEJI CONSTRUCTION") if present and not NA/Not Applicable; otherwise use "Legal Name".
   - If both Trade Name and Legal Name exist and differ, put Legal Name in "contactPerson".
   - Do NOT include form row numbers or labels like "2. Trade Name, if any", "3. Constitution", "of Principal Place of Business", or "5. Date of Liability".
2. "address" MUST be ONLY the clean postal address (street/village/taluka/district/state/pincode), with NO form labels.
3. "city" MUST be the City / Town / District (e.g. "Rajkot"), NEVER the State name (e.g. never "Gujarat").
4. "shortName" should be a clean short name (max 20 chars).
5. Never invent values. Return "" for missing fields.
OCR TEXT:
${rawText.slice(0, 6000)}`
        const resp = await fetch(`${ollamaUrl.replace(/\/+$/, '')}/api/generate`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ model: chosenModel, prompt, format: 'json', stream: false })
        })
        if (resp.ok) {
          const json = await resp.json()
          const llm = JSON.parse(json.response || '{}')
          const cleanLlm = (v) => cleanPartyFieldNoise(String(v || ''))
          const llmName = cleanLlm(llm.name)
          if (llmName && !/(?:trade\s*name|legal\s*name|constitution\s*of)/i.test(llmName)) {
            extracted.name = normalizeOcrSpacing(llmName)
            extracted.shortName = cleanLlm(llm.shortName).slice(0, 20) || extracted.name.split(/\s+/).slice(0, 2).join(' ').slice(0, 20)
          }
          const llmAddr = cleanLlm(llm.address).replace(/^(?:of\s+Principal\s+Place\s+of\s+Business|Principal\s+Place\s+of\s+Business)\s*[:\-]?\s*/i, '').trim()
          if (llmAddr && !/(?:date\s*of\s*liability|period\s*of\s*validity)/i.test(llmAddr)) {
            extracted.address = llmAddr
          }
          const llmCity = cleanLlm(llm.city)
          if (llmCity && !ALL_INDIAN_STATES.has(llmCity.toLowerCase()) && llmCity.toLowerCase() !== String(extracted.state || '').toLowerCase()) {
            extracted.city = llmCity
          }
          if (cleanLlm(llm.state) && !extracted.state) extracted.state = cleanLlm(llm.state)
          if (cleanLlm(llm.contactPerson)) extracted.contactPerson = normalizeOcrSpacing(cleanLlm(llm.contactPerson))
          if (cleanLlm(llm.mobile) && !extracted.mobile) extracted.mobile = cleanLlm(llm.mobile)
          if (cleanLlm(llm.email) && !extracted.email) extracted.email = cleanLlm(llm.email)
          if (cleanLlm(llm.accountNo) && !extracted.accountNo) extracted.accountNo = cleanLlm(llm.accountNo)
          if (cleanLlm(llm.ifscCode) && !extracted.ifscCode) extracted.ifscCode = cleanLlm(llm.ifscCode).toUpperCase()
          if (cleanLlm(llm.upiCode) && !extracted.upiCode) extracted.upiCode = cleanLlm(llm.upiCode)
          engineUsed = `local_ocr+ollama:${chosenModel}`
        }
      } catch {
        // Keep deterministic OCR result
      }
    } else if (mode === 'ollama') {
      engineUsed = 'local_ocr (ollama_offline)'
    }
  }

  return {
    status: extracted.gstinValid ? 'VERIFIED' : 'REVIEW_REQUIRED',
    engine_used: engineUsed,
    confidence: Math.round(avgConfidence || 90),
    extracted,
    raw_text: rawText
  }
}

function normalizeInvoiceDateIso(rawDate) {
  const s = String(rawDate || '').trim()
  if (!s) return ''
  // Already YYYY-MM-DD
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s
  // DD/MM/YYYY or DD-MM-YYYY or DD.MM.YYYY
  const dmy = s.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})$/)
  if (dmy) {
    const dd = dmy[1].padStart(2, '0')
    const mm = dmy[2].padStart(2, '0')
    const yyyy = dmy[3].length === 2 ? `20${dmy[3]}` : dmy[3]
    if (Number(mm) >= 1 && Number(mm) <= 12 && Number(dd) >= 1 && Number(dd) <= 31) {
      return `${yyyy}-${mm}-${dd}`
    }
  }
  // DD-MMM-YYYY or DD MMM YYYY
  const months = {
    jan: '01', feb: '02', mar: '03', apr: '04', may: '05', jun: '06',
    jul: '07', aug: '08', sep: '09', sept: '09', oct: '10', nov: '11', dec: '12'
  }
  const dmmmy = s.match(/^(\d{1,2})[\s\-\/]([A-Za-z]{3,4})[\s\-\/,]*(\d{2,4})$/)
  if (dmmmy) {
    const dd = dmmmy[1].padStart(2, '0')
    const mm = months[dmmmy[2].toLowerCase()]
    const yyyy = dmmmy[3].length === 2 ? `20${dmmmy[3]}` : dmmmy[3]
    if (mm) return `${yyyy}-${mm}-${dd}`
  }
  return ''
}

function parseInvoiceNum(val) {
  if (val === null || val === undefined) return 0
  const cleaned = String(val).replace(/[₹,\s]/g, '').replace(/Cr|Dr/gi, '')
  const n = Number(cleaned)
  return Number.isFinite(n) ? n : 0
}

function snapToGstSlab(pct) {
  const slabs = [0, 5, 12, 18, 28]
  if (!Number.isFinite(pct) || pct <= 0) return 0
  return slabs.reduce((best, s) => (Math.abs(s - pct) < Math.abs(best - pct) ? s : best), 0)
}

/**
 * Deterministic multi-format GST Purchase Invoice extractor from OCR pages & text.
 */
export function extractGstInvoiceFromOcrPages(ocrPages = [], rawText = '', { companyGstin = '' } = {}) {
  const text = String(rawText || ocrPages.map((p) => p.text || (p.words || []).map((w) => w.text).join(' ')).join('\n'))
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean)

  // 1. Supplier GSTIN (skip buyer/company GSTIN if provided)
  const ownGstinUpper = String(companyGstin || '').toUpperCase().trim()
  const allGstins = [...new Set((text.toUpperCase().match(/\b[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]\b/g) || []))]
  const supplierGstin = allGstins.find((g) => g !== ownGstinUpper) || allGstins[0] || ''
  const gstinCheck = supplierGstin ? validateGstinOffline(supplierGstin) : { valid: false, error: 'Supplier GSTIN not found' }
  const stateCode = supplierGstin ? supplierGstin.slice(0, 2) : ''
  const state = STATE_CODE_NAMES[stateCode] || ''
  const pan = supplierGstin ? supplierGstin.slice(2, 12) : ''

  // 2. Supplier Name & Contact
  let supplierName = ''
  const explicitSup = text.match(/(?:Supplier\s*Name|Seller\s*Name|Sold\s*By|From|M\/s\.?)\s*[:\-]?\s*([^\n\r]{3,80})/i)
  if (explicitSup) {
    supplierName = normalizeOcrSpacing(explicitSup[1].replace(/^(?:M\/s\.?\s*)/i, '').trim())
  } else {
    const firstHeader = lines.find(
      (l) =>
        l.length >= 4 &&
        !/^(tax\s*invoice|bill\s*of\s*supply|invoice|original\s*for|duplicate\s*for|triplicate\s*for|gstin|page\s*\d+|date|e-?way)/i.test(l)
    )
    supplierName = firstHeader ? normalizeOcrSpacing(firstHeader) : ''
  }

  const emailMatch = text.match(/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/)
  const mobileMatch = text.match(/(?:\+91[\s-]?)?([6-9]\d{9})\b/)

  // Extract supplier address ONLY from the supplier header block (before Buyer/Billed To)
  const buyerSplitIdx = lines.findIndex((l) =>
    /^(?:buyer|billed\s*to|bill\s*to|shipped\s*to|ship\s*to|consignee|customer|recipient)\b/i.test(l)
  )
  const supplierSectionLines = buyerSplitIdx > 0 ? lines.slice(0, buyerSplitIdx) : lines.slice(0, 15)
  const supplierSectionText = supplierSectionLines.join('\n')

  let address = ''
  const addrMatch = supplierSectionText.match(
    /(?:Supplier\s*Address|Regd\.?\s*Office|Registered\s*Office|Works|Office|Address)\s*[:\-]?\s*([^\n\r]{5,200})/i
  )
  if (addrMatch) {
    address = cleanPartyFieldNoise(addrMatch[1])
  } else {
    const firstNonHeaderIdx = supplierSectionLines.findIndex(
      (l) =>
        l.length >= 4 &&
        !/^(tax\s*invoice|bill\s*of\s*supply|invoice|original\s*for|duplicate\s*for|triplicate\s*for|gstin|page\s*\d+|date|e-?way)/i.test(l)
    )
    if (firstNonHeaderIdx >= 0) {
      const addrLines = []
      for (let i = firstNonHeaderIdx + 1; i < Math.min(supplierSectionLines.length, firstNonHeaderIdx + 5); i++) {
        if (/^(?:gstin|invoice\s*no|inv\.?\s*no|bill\s*no|dated?|state\s*code|pan\s*[:\-]|email|mob|phone|tel)/i.test(supplierSectionLines[i])) break
        addrLines.push(supplierSectionLines[i])
      }
      address = cleanPartyFieldNoise(addrLines.join(', '))
    }
  }
  const city = extractCityFromText(address || supplierSectionText || text, state)

  // 3. Invoice No & Dates
  let invoiceNo = ''
  const invNoMatch = text.match(
    /(?:Tax\s*Invoice\s*No\.?|Invoice\s*No\.?|Inv\.?\s*No\.?|Bill\s*No\.?|Voucher\s*No\.?|Document\s*No\.?|Invoice\s*#)\s*[:\-]?\s*([A-Za-z0-9\/\-_]{2,35})/i
  )
  if (invNoMatch && !/^(date|dated|no)$/i.test(invNoMatch[1])) {
    invoiceNo = invNoMatch[1].trim()
  }

  let invoiceDate = ''
  const invDateMatch = text.match(
    /(?:Invoice\s*Date|Bill\s*Date|Dated?|Inv\.?\s*Date)\s*[:\-]?\s*(\d{1,2}[\/\-.]\d{1,2}[\/\-.]\d{2,4}|\d{1,2}[\s\-\/][A-Za-z]{3,4}[\s\-\/,]*\d{2,4}|\d{4}-\d{2}-\d{2})/i
  )
  if (invDateMatch) {
    invoiceDate = normalizeInvoiceDateIso(invDateMatch[1])
  } else {
    const anyDate = text.match(/\b(\d{1,2}[\/\-.]\d{1,2}[\/\-.]\d{4}|\d{1,2}[\s\-](?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*[\s\-,]*\d{4})\b/i)
    if (anyDate) invoiceDate = normalizeInvoiceDateIso(anyDate[1])
  }

  let dueDate = ''
  const dueMatch = text.match(
    /(?:Due\s*Date|Payment\s*Due)\s*[:\-]?\s*(\d{1,2}[\/\-.]\d{1,2}[\/\-.]\d{2,4}|\d{1,2}[\s\-\/][A-Za-z]{3,4}[\s\-\/,]*\d{2,4}|\d{4}-\d{2}-\d{2})/i
  )
  if (dueMatch) dueDate = normalizeInvoiceDateIso(dueMatch[1])

  let creditDays = 0
  if (invoiceDate && dueDate) {
    const d1 = new Date(invoiceDate)
    const d2 = new Date(dueDate)
    if (!Number.isNaN(d1.getTime()) && !Number.isNaN(d2.getTime()) && d2 >= d1) {
      creditDays = Math.round((d2 - d1) / 86400000)
    }
  }

  // 4. Tax & Summary Totals (take amount after label/rate%, ignoring percentages like 9% or 18%)
  const extractAmountAfter = (pattern) => {
    const lineRe = new RegExp(`.*${pattern}.*`, 'gim')
    let m
    let best = 0
    while ((m = lineRe.exec(text)) !== null) {
      const line = m[0]
      // Strip rate percentages like "@ 9%", "18%", "(9%)" before reading the currency amount
      const cleaned = line.replace(/@?\s*\(?\d+(?:\.\d+)?\s*%\)?/g, ' ')
      const nums = cleaned.match(/[\d,]+\.\d{1,2}|[\d,]{2,}/g)
      if (nums && nums.length > 0) {
        best = parseInvoiceNum(nums[nums.length - 1])
      }
    }
    return best
  }

  const taxableAmount = extractAmountAfter('(?:Total\\s*Taxable\\s*(?:Value|Amount)|Taxable\\s*(?:Value|Amount)|Sub\\s*Total)')
  const cgstAmount = extractAmountAfter('\\bCGST\\b')
  const sgstAmount = extractAmountAfter('\\b(?:SGST|UTGST)\\b')
  const igstAmount = extractAmountAfter('\\bIGST\\b')
  const cessAmount = extractAmountAfter('\\bCESS\\b')
  const freightCharges = extractAmountAfter('(?:Freight|Transport|Shipping|Packing|Delivery)\\s*(?:Charges)?')
  const roundOffMatch = text.match(/Round\s*Off[^\n\r\-\+\d]{0,15}([\-\+]?\s*\d+(?:\.\d{1,2})?)/i)
  const roundOff = roundOffMatch ? parseInvoiceNum(roundOffMatch[1].replace(/\s+/g, '')) : 0
  const grandTotal = extractAmountAfter('(?:Grand\\s*Total|Invoice\\s*Total|Net\\s*(?:Payable|Amount)|Total\\s*Amount\\s*After\\s*Tax|Bill\\s*Amount)')
  const supplyType = igstAmount > 0 ? 'Interstate (IGST)' : 'Local (CGST+SGST)'

  const totalTaxSum = cgstAmount + sgstAmount + igstAmount
  const inferredInvoiceTaxPct = taxableAmount > 0 && totalTaxSum > 0
    ? snapToGstSlab((totalTaxSum / taxableAmount) * 100)
    : 0

  // 5. Line Items via coordinate-based table reconstruction
  let items = []
  if (Array.isArray(ocrPages) && ocrPages.length > 0) {
    const tableRes = extractStockListFromOcrPages(ocrPages)
    const cols = tableRes.columns || []
    const findCol = (re) => cols.find((c) => re.test(c))
    const nameCol = findCol(/particular|description|item\s*name|product|goods|material|name/i)
    const hsnCol = findCol(/hsn|sac/i)
    const unitCol = findCol(/uom|unit|per/i)
    const qtyCol = findCol(/qty|quantity|nos|pcs/i)
    const rateCol = findCol(/rate|price|mrp|unit\s*price/i)
    const discCol = findCol(/disc|discount/i)
    const gstCol = findCol(/gst|tax\s*%|igst|cgst/i)
    const amtCol = findCol(/amount|total|value|taxable/i)

    if (nameCol && (rateCol || amtCol)) {
      for (const row of tableRes.rows || []) {
        const vals = row.values || {}
        const itemName = normalizeOcrSpacing(String(vals[nameCol] || '').trim())
        if (!itemName || /^(total|sub\s*total|cgst|sgst|igst|grand\s*total|round\s*off|taxable)/i.test(itemName)) {
          continue
        }
        const qty = parseInvoiceNum(qtyCol ? vals[qtyCol] : 1) || 1
        let rate = parseInvoiceNum(rateCol ? vals[rateCol] : 0)
        const discount = parseInvoiceNum(discCol ? vals[discCol] : 0)
        const amount = parseInvoiceNum(amtCol ? vals[amtCol] : 0)
        if (rate === 0 && amount > 0 && qty > 0) rate = Number((amount / qty).toFixed(2))
        if (rate === 0 && amount === 0) continue

        const hsnRaw = String(hsnCol ? vals[hsnCol] || '' : '').replace(/\D/g, '')
        const hsn = [4, 6, 8].includes(hsnRaw.length) ? hsnRaw : ''
        const unit = String(unitCol ? vals[unitCol] || 'NOS' : 'NOS').trim().toUpperCase().slice(0, 10) || 'NOS'
        const gstRaw = parseInvoiceNum(gstCol ? String(vals[gstCol] || '').replace(/%/g, '') : 0)
        const gstRate = gstRaw > 0 ? snapToGstSlab(gstRaw) : inferredInvoiceTaxPct
        const baseAmt = amount > 0 ? amount : Number((qty * rate - discount).toFixed(2))
        const taxAmt = Number(((baseAmt * gstRate) / 100).toFixed(2))

        items.push({
          srNo: items.length + 1,
          name: itemName,
          hsn,
          unit,
          qty,
          rate,
          discount,
          gstRate,
          taxAmt,
          amount: baseAmt
        })
      }
    }
  }

  // Fallback line-by-line regex parser if coordinate table didn't catch items
  if (items.length === 0) {
    const itemLineRe = /^\s*(?:\d+\s+)?([A-Za-z][A-Za-z0-9\s\/\-\.\(\)&]{2,65}?)\s+(?:(\d{4,8})\s+)?(\d+(?:\.\d+)?)\s*(?:([A-Za-z]{2,6})\s+)?([\d,]+(?:\.\d{1,2})?)\s+(?:(\d{1,2})%?\s+)?([\d,]+(?:\.\d{1,2})?)\s*$/
    for (const line of lines) {
      if (/^(total|sub\s*total|cgst|sgst|igst|grand\s*total|round\s*off|taxable|sr\.?\s*no|particulars|description)/i.test(line)) {
        continue
      }
      const m = line.match(itemLineRe)
      if (!m) continue
      const itemName = normalizeOcrSpacing(m[1].trim())
      const hsn = m[2] && [4, 6, 8].includes(m[2].length) ? m[2] : ''
      const qty = parseInvoiceNum(m[3]) || 1
      const unit = (m[4] || 'NOS').toUpperCase()
      const rate = parseInvoiceNum(m[5])
      const gstRate = m[6] ? snapToGstSlab(parseInvoiceNum(m[6])) : inferredInvoiceTaxPct
      const amount = parseInvoiceNum(m[7])
      if (rate <= 0 && amount <= 0) continue
      const baseAmt = amount > 0 ? amount : Number((qty * rate).toFixed(2))
      items.push({
        srNo: items.length + 1,
        name: itemName,
        hsn,
        unit,
        qty,
        rate: rate || Number((baseAmt / qty).toFixed(2)),
        discount: 0,
        gstRate,
        taxAmt: Number(((baseAmt * gstRate) / 100).toFixed(2)),
        amount: baseAmt
      })
    }
  }

  // 6. Paise (BigInt) Financial Verification
  const itemsSumPaise = items.reduce((acc, it) => acc + toPaise(it.amount || 0), 0n)
  const effectiveTaxablePaise = taxableAmount > 0 ? toPaise(taxableAmount) : itemsSumPaise
  const effectiveTaxable = Number(effectiveTaxablePaise) / 100
  const computedGrandPaise =
    effectiveTaxablePaise +
    toPaise(cgstAmount) +
    toPaise(sgstAmount) +
    toPaise(igstAmount) +
    toPaise(cessAmount) +
    toPaise(freightCharges) +
    toPaise(roundOff)
  const computedGrand = Number(computedGrandPaise) / 100

  const warnings = []
  if (!gstinCheck.valid) warnings.push(gstinCheck.error || 'Supplier GSTIN missing or invalid Mod-36 checksum.')
  if (!invoiceNo) warnings.push('Invoice number not detected clearly; please verify.')
  if (items.length === 0) warnings.push('No line items detected automatically; you can add or edit items before auto-filling.')
  if (grandTotal > 0 && Math.abs(computedGrand - grandTotal) > 2) {
    warnings.push(`Totals check: Taxable (${effectiveTaxable.toFixed(2)}) + Taxes + RoundOff = ${computedGrand.toFixed(2)} vs Grand Total ${grandTotal.toFixed(2)}.`)
  }

  return {
    supplier: {
      name: supplierName,
      gstin: supplierGstin,
      gstinValid: gstinCheck.valid,
      gstinError: gstinCheck.valid ? '' : gstinCheck.error,
      pan,
      address,
      city,
      state,
      stateCode,
      mobile: mobileMatch ? mobileMatch[1] : '',
      email: emailMatch ? emailMatch[0] : ''
    },
    invoice: {
      invoiceNo,
      invoiceDate,
      dueDate,
      creditDays,
      supplyType,
      taxableAmount: Number(effectiveTaxable.toFixed(2)),
      cgstAmount,
      sgstAmount,
      igstAmount,
      cessAmount,
      freightCharges,
      roundOff,
      grandTotal: grandTotal > 0 ? grandTotal : Number(computedGrand.toFixed(2))
    },
    items,
    warnings
  }
}

/**
 * Scan any GST Purchase Bill PDF or Image using PyMuPDF + RapidOCR + optional Ollama AI.
 */
export async function scanPurchaseBillWithLocalOcr({
  fileBase64,
  pageImages = [],
  mimeType,
  companyGstin = '',
  mode = 'auto',
  model,
  ollamaUrl = 'http://localhost:11434'
}) {
  let ocrPages = []
  let avgConfidence = 0
  let fallbackImagesFromPy = []
  const isPdf = String(mimeType || '').toLowerCase().includes('pdf')

  if (Array.isArray(pageImages) && pageImages.length > 0) {
    // handled by Tesseract below
  } else if (fileBase64) {
    if (isPdf) {
      try {
        const digitalPages = await extractPdfPagesWithPdfJs(fileBase64)
        const totalDigitalWords = digitalPages.reduce((s, p) => s + p.words.length, 0)
        if (totalDigitalWords >= 12) {
          ocrPages = digitalPages
          avgConfidence = 99
        }
      } catch {
        // ignore and try Python
      }
    }

    if (ocrPages.length === 0) {
      try {
        const pyResult = await runPythonRapidOcr({ fileBase64, mimeType })
        if (pyResult.rejected) {
          return {
            status: 'REJECTED',
            rejection_reason: pyResult.rejection_reason || 'Please upload a clear GST purchase bill PDF or image.'
          }
        }
        if (pyResult.fallback_tesseract && Array.isArray(pyResult.page_images)) {
          fallbackImagesFromPy = pyResult.page_images
        } else {
          ocrPages = Array.isArray(pyResult.pages) ? pyResult.pages : []
          avgConfidence = Number(pyResult.avg_confidence || 0)
        }
      } catch (pyErr) {
        if (isPdf) {
          return { status: 'NEEDS_PAGE_IMAGES', needs_page_images: true, reason: pyErr.message }
        }
      }
    }
  }

  if (ocrPages.length === 0) {
    const images = fallbackImagesFromPy.length > 0
      ? fallbackImagesFromPy
      : Array.isArray(pageImages) && pageImages.length > 0
        ? pageImages
        : fileBase64 && (!mimeType || !mimeType.includes('pdf'))
          ? [fileBase64]
          : []
    if (images.length === 0) throw new Error('No readable pages or images provided for purchase bill scan.')

    const worker = await createWorker('eng')
    let totalConf = 0
    try {
      for (let i = 0; i < images.length; i++) {
        const b64 = String(images[i] || '').replace(/^data:[^;]+;base64,/, '')
        if (!b64) continue
        const { data } = await worker.recognize(Buffer.from(b64, 'base64'))
        totalConf += Number(data?.confidence || 0)
        const words = []
        for (const block of data?.blocks || []) {
          for (const para of block.paragraphs || []) {
            for (const line of para.lines || []) {
              for (const word of line.words || []) {
                words.push({ text: word.text, bbox: word.bbox })
              }
            }
          }
        }
        ocrPages.push({ page: i + 1, confidence: data?.confidence || 0, text: data?.text || '', words })
      }
    } finally {
      await worker.terminate()
    }
    avgConfidence = ocrPages.length > 0 ? totalConf / ocrPages.length : 0
  }

  const rawText = ocrPages.map((p) => p.text || (p.words || []).map((w) => w.text).join(' ')).join('\n')
  const extracted = extractGstInvoiceFromOcrPages(ocrPages, rawText, { companyGstin })
  let engineUsed = 'local_ocr'

  if (mode === 'ollama' || mode === 'auto') {
    const ollamaStatus = await checkOllamaStatus(ollamaUrl)
    if (ollamaStatus.running && ollamaStatus.models.length > 0) {
      const chosenModel = model && ollamaStatus.models.includes(model) ? model : ollamaStatus.models[0]
      try {
        const prompt = `You are an expert Indian GST Purchase Bill Auditor. Extract Supplier, Invoice, and Line Items as JSON ONLY:
{
  "supplier": { "name": string, "gstin": string, "address": string, "city": string, "state": string, "mobile": string, "email": string },
  "invoice": { "invoiceNo": string, "invoiceDate": "YYYY-MM-DD", "dueDate": "YYYY-MM-DD", "taxableAmount": number, "cgstAmount": number, "sgstAmount": number, "igstAmount": number, "roundOff": number, "grandTotal": number },
  "items": [{ "name": string, "hsn": string, "unit": string, "qty": number, "rate": number, "discount": number, "gstRate": number, "amount": number }]
}
Rules:
1. Supplier is the SELLER (not buyer "${companyGstin || ''}").
2. Convert dates to YYYY-MM-DD. Never invent values.
3. Return [] for items only if none exist; include every product row with exact qty, rate, gstRate (0/5/12/18/28), and amount.
OCR TEXT:
${rawText.slice(0, 7500)}`
        const resp = await fetch(`${ollamaUrl.replace(/\/+$/, '')}/api/generate`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ model: chosenModel, prompt, format: 'json', stream: false })
        })
        if (resp.ok) {
          const json = await resp.json()
          const llm = JSON.parse(json.response || '{}')
          if (llm.supplier?.name) extracted.supplier.name = normalizeOcrSpacing(String(llm.supplier.name).trim())
          if (llm.supplier?.gstin && !extracted.supplier.gstin) {
            const g = String(llm.supplier.gstin).toUpperCase().trim()
            const chk = validateGstinOffline(g)
            extracted.supplier.gstin = g
            extracted.supplier.gstinValid = chk.valid
            extracted.supplier.gstinError = chk.valid ? '' : chk.error
            extracted.supplier.pan = g.slice(2, 12)
            extracted.supplier.stateCode = g.slice(0, 2)
            extracted.supplier.state = STATE_CODE_NAMES[g.slice(0, 2)] || ''
          }
          if (llm.supplier?.address) extracted.supplier.address = cleanPartyFieldNoise(llm.supplier.address)
          if (llm.supplier?.city && !ALL_INDIAN_STATES.has(String(llm.supplier.city).toLowerCase())) {
            extracted.supplier.city = cleanPartyFieldNoise(llm.supplier.city)
          }
          if (llm.invoice?.invoiceNo) extracted.invoice.invoiceNo = String(llm.invoice.invoiceNo).trim()
          if (llm.invoice?.invoiceDate) {
            const d = normalizeInvoiceDateIso(llm.invoice.invoiceDate)
            if (d) extracted.invoice.invoiceDate = d
          }
          if (llm.invoice?.dueDate) {
            const d = normalizeInvoiceDateIso(llm.invoice.dueDate)
            if (d) extracted.invoice.dueDate = d
          }
          if (Number(llm.invoice?.grandTotal) > 0) extracted.invoice.grandTotal = Number(llm.invoice.grandTotal)
          if (Number(llm.invoice?.taxableAmount) > 0) extracted.invoice.taxableAmount = Number(llm.invoice.taxableAmount)
          if (Number(llm.invoice?.cgstAmount) >= 0 && llm.invoice?.cgstAmount !== undefined) extracted.invoice.cgstAmount = Number(llm.invoice.cgstAmount)
          if (Number(llm.invoice?.sgstAmount) >= 0 && llm.invoice?.sgstAmount !== undefined) extracted.invoice.sgstAmount = Number(llm.invoice.sgstAmount)
          if (Number(llm.invoice?.igstAmount) >= 0 && llm.invoice?.igstAmount !== undefined) extracted.invoice.igstAmount = Number(llm.invoice.igstAmount)
          if (llm.invoice?.roundOff !== undefined) extracted.invoice.roundOff = Number(llm.invoice.roundOff || 0)

          if (Array.isArray(llm.items) && llm.items.length > 0) {
            extracted.items = llm.items
              .filter((it) => it && String(it.name || '').trim())
              .map((it, idx) => {
                const qty = Number(it.qty) || 1
                const rate = Number(it.rate) || 0
                const discount = Number(it.discount) || 0
                const gstRate = snapToGstSlab(Number(it.gstRate) || 0)
                const amount = Number(it.amount) || Number((qty * rate - discount).toFixed(2))
                return {
                  srNo: idx + 1,
                  name: normalizeOcrSpacing(String(it.name).trim()),
                  hsn: String(it.hsn || '').replace(/\D/g, ''),
                  unit: String(it.unit || 'NOS').toUpperCase().slice(0, 10),
                  qty,
                  rate: rate || Number((amount / qty).toFixed(2)),
                  discount,
                  gstRate,
                  taxAmt: Number(((amount * gstRate) / 100).toFixed(2)),
                  amount
                }
              })
          }
          engineUsed = `local_ocr+ollama:${chosenModel}`
        }
      } catch {
        // Keep deterministic OCR result
      }
    } else if (mode === 'ollama') {
      engineUsed = 'local_ocr (ollama_offline)'
    }
  }

  return {
    status: extracted.supplier.gstinValid && extracted.items.length > 0 ? 'VERIFIED' : 'REVIEW_REQUIRED',
    engine_used: engineUsed,
    confidence: Math.round(avgConfidence || 90),
    ...extracted,
    raw_text: rawText
  }
}

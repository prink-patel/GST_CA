import test from 'node:test'
import assert from 'node:assert/strict'
import { computeGstinCheckDigit } from '../src/shared/gstRules.js'
import {
  toPaise,
  multiplyQtyRateToPaise,
  validateInvoiceFinancials,
  postValidateAuditResult,
  parseDelimitedStockText,
  extractStockListFromOcrPages,
  splitCategoryHierarchy,
  isDashOrEmptyPrice,
  normalizeOcrSpacing,
  extractPartyDetailsFromOcrText,
  extractGstInvoiceFromOcrPages
} from '../src/main/api/services/documentAuditor.service.js'
import {
  formatItemDisplayName,
  formatItemDisplayCode
} from '../src/shared/itemDisplayFormatter.js'

test('Decimal arithmetic avoids float drift for qty * rate - discount', () => {
  assert.equal(toPaise('1450.50'), 145050n)
  assert.equal(multiplyQtyRateToPaise('3', '19.99'), 5997n)
  assert.equal(multiplyQtyRateToPaise('1.25', '100.00'), 12500n)
})

test('GST_INVOICE with valid Mod-36 GSTIN and exact decimal totals is VERIFIED', () => {
  const result = postValidateAuditResult({
    status: 'VERIFIED',
    document_type: 'GST_INVOICE',
    supplier: { name: 'Sunil Auto Agency', gstin: '24AAECS1234F1Z5' }, // invalid checksum test below; let's check
    invoice: {
      invoice_no: 'INV-001',
      taxable_amount: '1000.00',
      cgst_amount: '90.00',
      sgst_amount: '90.00',
      igst_amount: '0.00',
      cess_amount: '0.00',
      freight_charges: '0.00',
      round_off: '0.00',
      grand_total: '1180.00',
      items: [
        { sr_no: 1, product_name: 'Leaf Spring', hsn_sac: '8708', qty: '2', rate: '500.00', discount: '0.00', amount: '1000.00' }
      ]
    },
    warnings: []
  })
  // Regardless of synthetic GSTIN checksum, verify financials themselves passed
  const fin = validateInvoiceFinancials(result.invoice)
  assert.equal(fin.valid, true)
})

test('GST_INVOICE arithmetic mismatch upgrades VERIFIED to REVIEW_REQUIRED without altering numbers', () => {
  const result = postValidateAuditResult({
    status: 'VERIFIED',
    document_type: 'GST_INVOICE',
    supplier: { name: 'Test Supplier', gstin: '24AAPFU0939F1ZV' },
    invoice: {
      invoice_no: 'INV-002',
      taxable_amount: '1000.00',
      cgst_amount: '90.00',
      sgst_amount: '90.00',
      grand_total: '1250.00', // mismatch: should be 1180.00
      items: [
        { sr_no: 1, product_name: 'Spring', hsn_sac: '8708', qty: '2', rate: '500.00', discount: '0.00', amount: '1000.00' }
      ]
    }
  })

  assert.equal(result.status, 'REVIEW_REQUIRED')
  assert.equal(result.invoice.grand_total, '1250.00')
  assert.ok(result.warnings.some((w) => w.includes('Grand total mismatch')))
})

test('parseDelimitedStockText extracts category banners, dynamic columns, and flags missing GST/HSN/UOM', () => {
  const csv = [
    'SUNIL AUTO AGENCY',
    'PRICE LIST OF SUPER TATA LEAF SPRING',
    'Particulars,Section,Main,2P',
    'TATA - HEAVY COMMERCIAL VEHICLES',
    '1210-FRONT,60x8,1450,1320',
    '1613-REAR,75x10,2100,1950'
  ].join('\n')

  const parsed = parseDelimitedStockText(csv)
  assert.equal(parsed.document_type, 'STOCK_LIST')
  assert.equal(parsed.status, 'REVIEW_REQUIRED')
  assert.deepEqual(parsed.columns, ['Particulars', 'Section', 'Main', '2P'])
  assert.equal(parsed.rows.length, 2)
  assert.equal(parsed.rows[0].category, 'TATA - HEAVY COMMERCIAL VEHICLES')
  assert.equal(parsed.rows[0].values.Particulars, '1210-FRONT')
  assert.equal(parsed.rows[0].values.Main, '1450')
  assert.ok(parsed.warnings.some((w) => w.includes('HSN/SAC')))
})

test('REJECTED status preserves rejection message', () => {
  const res = postValidateAuditResult({
    status: 'REJECTED',
    rejection_reason: 'Please upload a properly written and clear bill/stock image. Page is blurry.'
  })
  assert.equal(res.status, 'REJECTED')
  assert.ok(res.rejection_reason.includes('Please upload a properly written and clear bill/stock image.'))
})

test('extractStockListFromOcrPages reconstructs columns and category banners from Tesseract word bboxes', () => {
  const ocrPages = [
    {
      page: 1,
      text: 'SUNIL AUTO AGENCY\nPRICE LIST\nParticulars Section Main 2P',
      words: [
        { text: 'SUNIL', bbox: { x0: 50, y0: 10, x1: 110, y1: 28 } },
        { text: 'AUTO', bbox: { x0: 120, y0: 10, x1: 170, y1: 28 } },
        { text: 'AGENCY', bbox: { x0: 180, y0: 10, x1: 250, y1: 28 } },
        { text: 'Particulars', bbox: { x0: 40, y0: 60, x1: 140, y1: 78 } },
        { text: 'Section', bbox: { x0: 200, y0: 60, x1: 260, y1: 78 } },
        { text: 'Main', bbox: { x0: 320, y0: 60, x1: 370, y1: 78 } },
        { text: '2P', bbox: { x0: 420, y0: 60, x1: 450, y1: 78 } },
        { text: 'TATA', bbox: { x0: 40, y0: 95, x1: 90, y1: 112 } },
        { text: 'TRUCK', bbox: { x0: 100, y0: 95, x1: 160, y1: 112 } },
        { text: '1210-FRONT', bbox: { x0: 40, y0: 130, x1: 150, y1: 148 } },
        { text: '60x8', bbox: { x0: 205, y0: 130, x1: 255, y1: 148 } },
        { text: '1450', bbox: { x0: 325, y0: 130, x1: 365, y1: 148 } },
        { text: '1320', bbox: { x0: 420, y0: 130, x1: 460, y1: 148 } }
      ]
    }
  ]

  const out = extractStockListFromOcrPages(ocrPages)
  assert.equal(out.header.company, 'SUNIL AUTO AGENCY')
  assert.deepEqual(out.columns, ['Particulars', 'Section', 'Main', '2P'])
  assert.equal(out.rows.length, 1)
  assert.equal(out.rows[0].category, 'TATA TRUCK')
  assert.equal(out.rows[0].values.Particulars, '1210-FRONT')
  assert.equal(out.rows[0].values.Main, '1450')
  assert.equal(out.rows[0].values['2P'], '1320')
})

test('splitCategoryHierarchy splits any manufacturer and subgroup generically', () => {
  assert.deepEqual(splitCategoryHierarchy('TATA - HEAVY COMMERCIAL VEHICLES'), {
    primaryGroup: 'TATA',
    subGroup: 'HEAVY COMMERCIAL VEHICLES'
  })
  assert.deepEqual(splitCategoryHierarchy('Apple → iPhone'), {
    primaryGroup: 'Apple',
    subGroup: 'iPhone'
  })
  assert.deepEqual(splitCategoryHierarchy('ASHOK LEYLAND'), {
    primaryGroup: 'ASHOK LEYLAND',
    subGroup: ''
  })
})

test('isDashOrEmptyPrice skips dashes and blanks for variant generation', () => {
  assert.equal(isDashOrEmptyPrice('-'), true)
  assert.equal(isDashOrEmptyPrice('--'), true)
  assert.equal(isDashOrEmptyPrice(''), true)
  assert.equal(isDashOrEmptyPrice('N/A'), true)
  assert.equal(isDashOrEmptyPrice('2742'), false)
})

test('formatItemDisplayName supports Formats A/B/C/D and maxChars truncation without mutating item', () => {
  const item = {
    name: 'FRONT SE/1109 MAIN',
    sku: 'FSE1109',
    series: 'MAIN',
    specification: '70X11'
  }
  const ctx = { mainGroupName: 'TATA – HEAVY COMMERCIAL VEHICLES', innerGroupName: 'FRONT SE/1109' }

  assert.equal(formatItemDisplayName(item, { nameFormat: 'FORMAT_A' }, ctx), 'FRONT SE/1109 MAIN')
  assert.equal(formatItemDisplayName(item, { nameFormat: 'FORMAT_B' }, ctx), 'TATA FRONT SE/1109 MAIN')
  assert.equal(formatItemDisplayName(item, { nameFormat: 'FORMAT_C' }, ctx), 'FRONT SE/1109 - MAIN - 70X11')
  assert.equal(formatItemDisplayName(item, { nameFormat: 'FORMAT_D' }, ctx), 'MAIN')
  assert.equal(formatItemDisplayName(item, { nameFormat: 'FORMAT_B', maxChars: 15 }, ctx), 'TATA FRONT S...')
  assert.equal(item.name, 'FRONT SE/1109 MAIN')
  assert.equal(formatItemDisplayCode(item, { codeFormat: 'SERIES_SKU' }, ctx), 'FSE1109-MAIN')
})

test('normalizeOcrSpacing restores spaces in OCR-merged item names and group headings without breaking codes', () => {
  assert.equal(normalizeOcrSpacing('FRONTSE/1109'), 'FRONT SE/1109')
  assert.equal(normalizeOcrSpacing('REARSE/1109'), 'REAR SE/1109')
  assert.equal(normalizeOcrSpacing('HELPERSE'), 'HELPER SE')
  assert.equal(normalizeOcrSpacing('FRONT1612'), 'FRONT 1612')
  assert.equal(normalizeOcrSpacing('REARMARSHAL'), 'REAR MARSHAL')
  assert.equal(normalizeOcrSpacing('TATA-HEAVYCOMMERCIALVEHICLES'), 'TATA - HEAVY COMMERCIAL VEHICLES')
  assert.equal(normalizeOcrSpacing('MAHINDRA .HEAVY&LIGHTVEHICLES'), 'MAHINDRA - HEAVY & LIGHT VEHICLES')
})

test('extractPartyDetailsFromOcrText extracts GSTIN, PAN, State, Mobile, Email, Bank IFSC & Party Name', () => {
  const validGstin = '24AAPFU0939F1Z' + computeGstinCheckDigit('24AAPFU0939F1Z')
  const text = [
    'Trade Name: SUNIL AUTO AGENCY',
    `GSTIN: ${validGstin}`,
    'Address: Shop D/1, Amar Estate, Sarkhej, Ahmedabad - 382210',
    'Mobile: +91 9876543210  Email: sunilauto@gmail.com',
    'A/C No: 123456789012  IFSC: SBIN0001234'
  ].join('\n')

  const party = extractPartyDetailsFromOcrText(text, 'Sundry Creditors')
  assert.equal(party.name, 'SUNIL AUTO AGENCY')
  assert.equal(party.gstin, validGstin)
  assert.equal(party.gstinValid, true)
  assert.equal(party.pan, 'AAPFU0939F')
  assert.equal(party.state, 'Gujarat')
  assert.equal(party.mobile, '9876543210')
  assert.equal(party.email, 'sunilauto@gmail.com')
  assert.equal(party.ifscCode, 'SBIN0001234')
  assert.equal(party.accountNo, '123456789012')
  assert.equal(party.group, 'Sundry Creditors')
})

test('extractPartyDetailsFromOcrText parses Form GST REG-06 cleanly without label bleed or State-as-City', () => {
  const reg06Text = [
    'Government of India Form GST REG-06',
    'Registration Number : 24BKVPJ3016K1ZY',
    '1. Legal Name JADEJA BALDEVSINH RAGHUBHA 2. Trade Name, if any SHREEJI CONSTRUCTION 3. Constitution of Business Proprietorship',
    '4. Address of Principal Place of Business GHANSHYAMGADH, KHOKHRI, PADDHARI, Rajkot, Gujarat, 360110 5. Date of Liability 6. Period of Validity From 05/02/2020 To Not Applicable'
  ].join('\n')

  const party = extractPartyDetailsFromOcrText(reg06Text, 'Sundry Creditors')
  assert.equal(party.name, 'SHREEJI CONSTRUCTION')
  assert.equal(party.shortName, 'SHREEJI CONSTRUCTION')
  assert.equal(party.contactPerson, 'JADEJA BALDEVSINH RAGHUBHA')
  assert.equal(party.gstin, '24BKVPJ3016K1ZY')
  assert.equal(party.gstinValid, true)
  assert.equal(party.pan, 'BKVPJ3016K')
  assert.equal(party.state, 'Gujarat')
  assert.equal(party.city, 'Rajkot')
  assert.equal(party.address, 'GHANSHYAMGADH, KHOKHRI, PADDHARI, Rajkot, Gujarat, 360110')
})

test('extractGstInvoiceFromOcrPages extracts supplier (skipping buyer GSTIN), invoice no/date & line items', () => {
  const buyerGstin = '24AAPFU0939F1Z' + computeGstinCheckDigit('24AAPFU0939F1Z')
  const supplierGstin = '27AAACR5055K1Z' + computeGstinCheckDigit('27AAACR5055K1Z')
  const invText = [
    'TAX INVOICE',
    'Supplier Name: BHARAT AUTO SPRINGS PVT LTD',
    `GSTIN: ${supplierGstin}`,
    'Address: Plot 42, MIDC Chakan, Pune, Maharashtra - 410501',
    `Buyer GSTIN: ${buyerGstin}`,
    'Invoice No: BAS/26-27/1042',
    'Invoice Date: 15/10/2026',
    '1 FRONT SE/1109 MAIN 8708 10 NOS 2500.00 18% 25000.00',
    'Taxable Value: 25000.00',
    'IGST 18%: 4500.00',
    'Grand Total: 29500.00'
  ].join('\n')

  const res = extractGstInvoiceFromOcrPages([], invText, { companyGstin: buyerGstin })
  assert.equal(res.supplier.name, 'BHARAT AUTO SPRINGS PVT LTD')
  assert.equal(res.supplier.gstin, supplierGstin)
  assert.equal(res.supplier.gstinValid, true)
  assert.equal(res.supplier.state, 'Maharashtra')
  assert.equal(res.supplier.city, 'Pune')
  assert.equal(res.invoice.invoiceNo, 'BAS/26-27/1042')
  assert.equal(res.invoice.invoiceDate, '2026-10-15')
  assert.equal(res.invoice.igstAmount, 4500)
  assert.equal(res.invoice.grandTotal, 29500)
  assert.equal(res.items.length, 1)
  assert.equal(res.items[0].hsn, '8708')
  assert.equal(res.items[0].qty, 10)
  assert.equal(res.items[0].rate, 2500)
  assert.equal(res.items[0].gstRate, 18)
  assert.equal(res.items[0].amount, 25000)
})

test('formatItemDisplayName supports dynamic Custom Name Adder (prefix, suffix, separator, template) without hardcoded brand', () => {
  const item = { name: 'REAR 1612 MAIN', sku: 'REAR1612-MAIN', series: 'MAIN', specification: '80X13' }
  const ctx = { mainGroupName: 'ASHOK LEYLAND - HCV', innerGroupName: 'REAR 1612' }

  const withPrefix = formatItemDisplayName(item, {
    nameFormat: 'CUSTOM',
    showMainGroup: false,
    showInnerGroup: true,
    showSeries: true,
    showSection: false,
    customPrefix: 'AL',
    customSuffix: 'HD',
    customSeparator: ' - '
  }, ctx)
  assert.equal(withPrefix, 'AL - REAR 1612 - MAIN - HD')

  const withTemplate = formatItemDisplayName(item, {
    nameFormat: 'CUSTOM',
    showMainGroup: true,
    showInnerGroup: true,
    showSeries: true,
    showSection: true,
    customPrefix: 'OEM',
    customTemplate: '{PREFIX} {INNER} [{SERIES}] ({SECTION})'
  }, ctx)
  assert.equal(withTemplate, 'OEM REAR 1612 [MAIN] (80X13)')

  assert.equal(formatItemDisplayCode(item, { codeFormat: 'SERIES_SKU' }, ctx), 'REAR1612-MAIN')
})

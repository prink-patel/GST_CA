/**
 * GstTaxEngine - Standard Indian GST Statutory Calculation Engine
 * Designed using SOLID Principles (Single Responsibility, Open/Closed, Dependency Inversion)
 * Implements Statutory Indian Goods & Services Tax Rules (CGST + SGST vs IGST, HSN Aggregation, Round-Off, In-Words)
 */

import { defaultRulePack } from '../../../shared/gstRules.js'

export class GstTaxEngine {
  /**
   * Determine supply type (Intra-state vs Inter-state) based on 2-digit State Codes.
   * Section 7 and 8 of the IGST Act, 2017.
   * @param {string|number} supplierStateCode 
   * @param {string|number} recipientStateCode 
   * @returns {{ isInterState: boolean, supplyType: 'INTRA' | 'INTER' }}
   */
  static determineSupplyType(supplierStateCode, recipientStateCode) {
    const sCode = String(supplierStateCode || '').trim().padStart(2, '0')
    const rCode = String(recipientStateCode || '').trim().padStart(2, '0')

    const isInterState = Boolean(sCode && rCode && sCode !== rCode)
    return {
      isInterState,
      supplyType: isInterState ? 'INTER' : 'INTRA'
    }
  }

  /**
   * Determine Place of Supply (POS) handling Bill-to / Ship-to (Sec 10(1)(b)),
   * Exports/SEZ (always IGST), and manual override with warning (M3.2).
   */
  static determinePlaceOfSupply({
    supplierStateCode,
    billToStateCode,
    shipToStateCode,
    supplyCategory = 'B2B',
    isExportOrSez = false,
    manualPosStateCode = null
  }) {
    const sCode = String(supplierStateCode || '').trim().padStart(2, '0')
    if (isExportOrSez || ['EXPWP', 'EXPWOP', 'SEZWP', 'SEZWOP'].includes(supplyCategory)) {
      return {
        posStateCode: '96',
        isInterState: true,
        supplyType: 'INTER',
        overridden: false,
        warning: ''
      }
    }

    const derivedPos = String(shipToStateCode || billToStateCode || sCode).trim().padStart(2, '0')
    if (manualPosStateCode) {
      const mCode = String(manualPosStateCode).trim().padStart(2, '0')
      const isInterState = Boolean(sCode && mCode && sCode !== mCode)
      return {
        posStateCode: mCode,
        isInterState,
        supplyType: isInterState ? 'INTER' : 'INTRA',
        overridden: mCode !== derivedPos,
        warning: mCode !== derivedPos ? `Place of Supply manually overridden from ${derivedPos} to ${mCode}.` : ''
      }
    }

    const isInterState = Boolean(sCode && derivedPos && sCode !== derivedPos)
    return {
      posStateCode: derivedPos,
      isInterState,
      supplyType: isInterState ? 'INTER' : 'INTRA',
      overridden: false,
      warning: ''
    }
  }

  /**
   * Derive GSTR-1 supply category at save time (M3.3).
   * B2B if recipient has GSTIN; else B2CL if inter-state & invoice total > ₹1,00,000; else B2CS.
   * Exports, SEZ, and Deemed Exports require explicit selection.
   */
  static deriveSupplyCategory({
    recipientGstin,
    isInterState,
    invoiceTotal,
    explicitCategory = null,
    rulePack = defaultRulePack
  }) {
    if (explicitCategory && ['EXPWP', 'EXPWOP', 'SEZWP', 'SEZWOP', 'DE'].includes(explicitCategory)) {
      return explicitCategory
    }
    const cleanGstin = String(recipientGstin || '').trim()
    if (cleanGstin.length === 15) {
      return 'B2B'
    }
    const b2clLimit = rulePack?.thresholds?.b2clInvoiceLimit ?? 100000
    if (isInterState && (parseFloat(invoiceTotal) || 0) > b2clLimit) {
      return 'B2CL'
    }
    return 'B2CS'
  }

  /**
   * Calculate statutory taxes for a single invoice line item (supports Cess & Nil/Exempt/Non-GST).
   */
  static calculateLineTax({
    qty = 1,
    rate = 0,
    discountPct = 0,
    discountAmt = 0,
    taxRate = 18,
    cessRate = 0,
    supplyNature = 'TAXABLE',
    isInterState = false
  }) {
    const q = Math.max(0, parseFloat(qty) || 0)
    const r = Math.max(0, parseFloat(rate) || 0)
    const dPct = Math.min(100, Math.max(0, parseFloat(discountPct) || 0))
    const isNonTaxable = ['EXEMPT', 'NIL', 'NON_GST'].includes(supplyNature)
    const tRate = isNonTaxable ? 0 : Math.max(0, parseFloat(taxRate) || 0)
    const cRate = isNonTaxable ? 0 : Math.max(0, parseFloat(cessRate) || 0)

    const grossAmount = q * r
    const computedDisc = dPct > 0 ? this.round(grossAmount * (dPct / 100)) : Math.max(0, parseFloat(discountAmt) || 0)
    const discountAmount = Math.min(grossAmount, computedDisc)
    const taxableAmount = this.round(grossAmount - discountAmount)

    let cgstRate = 0
    let sgstRate = 0
    let igstRate = 0
    let cgstAmount = 0
    let sgstAmount = 0
    let igstAmount = 0

    if (isInterState) {
      igstRate = tRate
      igstAmount = this.round((taxableAmount * igstRate) / 100)
    } else {
      cgstRate = tRate / 2
      sgstRate = tRate / 2
      cgstAmount = this.round((taxableAmount * cgstRate) / 100)
      sgstAmount = this.round((taxableAmount * sgstRate) / 100)
    }

    const cessAmount = this.round((taxableAmount * cRate) / 100)
    const taxAmount = this.round(cgstAmount + sgstAmount + igstAmount + cessAmount)
    const totalAmount = this.round(taxableAmount + taxAmount)

    return {
      qty: q,
      rate: r,
      grossAmount,
      discountPct: dPct,
      discountAmount,
      taxableAmount,
      taxRate: tRate,
      cessRate: cRate,
      cessAmount,
      supplyNature,
      cgstRate,
      sgstRate,
      igstRate,
      cgstAmount,
      sgstAmount,
      igstAmount,
      taxAmount,
      totalAmount
    }
  }

  /**
   * Aggregate entire invoice items into statutory totals (supports freight, otherCharges, TCS).
   */
  static calculateInvoiceSummary(
    items = [],
    { isInterState = false, autoRoundOff = true, freightCharges = 0, otherCharges = 0, tcsAmount = 0 } = {}
  ) {
    let totalTaxable = 0
    let totalCgst = 0
    let totalSgst = 0
    let totalIgst = 0
    let totalCess = 0

    const processedItems = items.map((it) => {
      const line = this.calculateLineTax({
        qty: it.itemQty ?? it.quantity ?? 1,
        rate: it.itemRate ?? it.rate ?? 0,
        discountPct: it.itemDiscountPct ?? it.itemDiscount ?? it.discount ?? 0,
        discountAmt: it.itemDiscountAmt ?? 0,
        taxRate: it.itemTaxrate ?? it.taxRate ?? 18,
        cessRate: it.cessRate ?? 0,
        supplyNature: it.supplyNature ?? 'TAXABLE',
        isInterState
      })

      totalTaxable += line.taxableAmount
      totalCgst += line.cgstAmount
      totalSgst += line.sgstAmount
      totalIgst += line.igstAmount
      totalCess += line.cessAmount

      return {
        ...it,
        ...line
      }
    })

    totalTaxable = this.round(totalTaxable)
    totalCgst = this.round(totalCgst)
    totalSgst = this.round(totalSgst)
    totalIgst = this.round(totalIgst)
    totalCess = this.round(totalCess)

    const freight = Math.max(0, parseFloat(freightCharges) || 0)
    const other = Math.max(0, parseFloat(otherCharges) || 0)
    const tcs = Math.max(0, parseFloat(tcsAmount) || 0)

    const totalTax = this.round(totalCgst + totalSgst + totalIgst + totalCess)
    const subTotal = this.round(totalTaxable + totalTax + freight + other + tcs)

    let roundOff = 0
    let netAmount = subTotal

    if (autoRoundOff) {
      netAmount = Math.round(subTotal)
      roundOff = this.round(netAmount - subTotal)
    }

    return {
      items: processedItems,
      totalTaxable,
      totalCgst,
      totalSgst,
      totalIgst,
      totalCess,
      totalTax,
      freightCharges: freight,
      otherCharges: other,
      tcsAmount: tcs,
      subTotal,
      roundOff,
      netAmount,
      amountInWords: this.numberToWordsIndian(netAmount)
    }
  }

  /**
   * Section 49 & Rule 88A ITC Utilisation Set-Off Calculator (M9.1).
   * Order:
   * 1. IGST credit -> IGST liability first, then CGST/SGST (optimally split to minimize cash).
   * 2. CGST credit -> CGST liability, then IGST liability (never SGST).
   * 3. SGST credit -> SGST liability, then IGST liability (never CGST).
   */
  static calculateItcSetOff(
    liability = { igst: 0, cgst: 0, sgst: 0, cess: 0 },
    itc = { igst: 0, cgst: 0, sgst: 0, cess: 0 }
  ) {
    let remLiab = {
      igst: Math.max(0, parseFloat(liability.igst) || 0),
      cgst: Math.max(0, parseFloat(liability.cgst) || 0),
      sgst: Math.max(0, parseFloat(liability.sgst) || 0),
      cess: Math.max(0, parseFloat(liability.cess) || 0)
    }
    let remItc = {
      igst: Math.max(0, parseFloat(itc.igst) || 0),
      cgst: Math.max(0, parseFloat(itc.cgst) || 0),
      sgst: Math.max(0, parseFloat(itc.sgst) || 0),
      cess: Math.max(0, parseFloat(itc.cess) || 0)
    }

    const used = {
      igstFromIgst: 0, cgstFromIgst: 0, sgstFromIgst: 0,
      cgstFromCgst: 0, igstFromCgst: 0,
      sgstFromSgst: 0, igstFromSgst: 0,
      cessFromCess: 0
    }

    // 1. IGST credit -> IGST
    used.igstFromIgst = this.round(Math.min(remLiab.igst, remItc.igst))
    remLiab.igst = this.round(remLiab.igst - used.igstFromIgst)
    remItc.igst = this.round(remItc.igst - used.igstFromIgst)

    // Remaining IGST credit -> CGST then SGST (prioritize whichever has shortfall after own credit)
    if (remItc.igst > 0) {
      const cgstShortfall = Math.max(0, remLiab.cgst - remItc.cgst)
      used.cgstFromIgst = this.round(Math.min(cgstShortfall > 0 ? cgstShortfall : remLiab.cgst, remItc.igst))
      remLiab.cgst = this.round(remLiab.cgst - used.cgstFromIgst)
      remItc.igst = this.round(remItc.igst - used.cgstFromIgst)
    }
    if (remItc.igst > 0) {
      used.sgstFromIgst = this.round(Math.min(remLiab.sgst, remItc.igst))
      remLiab.sgst = this.round(remLiab.sgst - used.sgstFromIgst)
      remItc.igst = this.round(remItc.igst - used.sgstFromIgst)
    }
    if (remItc.igst > 0 && remLiab.cgst > 0) {
      const extraCgst = this.round(Math.min(remLiab.cgst, remItc.igst))
      used.cgstFromIgst = this.round(used.cgstFromIgst + extraCgst)
      remLiab.cgst = this.round(remLiab.cgst - extraCgst)
      remItc.igst = this.round(remItc.igst - extraCgst)
    }

    // 2. CGST credit -> CGST, then IGST
    used.cgstFromCgst = this.round(Math.min(remLiab.cgst, remItc.cgst))
    remLiab.cgst = this.round(remLiab.cgst - used.cgstFromCgst)
    remItc.cgst = this.round(remItc.cgst - used.cgstFromCgst)

    if (remItc.cgst > 0 && remLiab.igst > 0) {
      used.igstFromCgst = this.round(Math.min(remLiab.igst, remItc.cgst))
      remLiab.igst = this.round(remLiab.igst - used.igstFromCgst)
      remItc.cgst = this.round(remItc.cgst - used.igstFromCgst)
    }

    // 3. SGST credit -> SGST, then IGST
    used.sgstFromSgst = this.round(Math.min(remLiab.sgst, remItc.sgst))
    remLiab.sgst = this.round(remLiab.sgst - used.sgstFromSgst)
    remItc.sgst = this.round(remItc.sgst - used.sgstFromSgst)

    if (remItc.sgst > 0 && remLiab.igst > 0) {
      used.igstFromSgst = this.round(Math.min(remLiab.igst, remItc.sgst))
      remLiab.igst = this.round(remLiab.igst - used.igstFromSgst)
      remItc.sgst = this.round(remItc.sgst - used.igstFromSgst)
    }

    // 4. Cess -> Cess
    used.cessFromCess = this.round(Math.min(remLiab.cess, remItc.cess))
    remLiab.cess = this.round(remLiab.cess - used.cessFromCess)
    remItc.cess = this.round(remItc.cess - used.cessFromCess)

    return {
      utilization: used,
      cashPayable: remLiab,
      closingItcBalance: remItc
    }
  }

  /**
   * Group items by HSN/SAC code with aggregated taxable values and tax splits.
   * Requirement under Rule 46 of CGST Rules (Tax Invoice specification).
   * @param {Array} items 
   * @param {boolean} isInterState 
   * @returns {Array<Object>} HSN summary rows
   */
  static aggregateHsn(items = [], isInterState = false) {
    const summaryMap = new Map()

    items.forEach((it) => {
      const hsn = String(it.hsnCode || it.itemHsn || '8443').trim()
      const line = this.calculateLineTax({
        qty: it.itemQty ?? it.quantity ?? 1,
        rate: it.itemRate ?? it.rate ?? 0,
        discountPct: it.itemDiscount ?? it.discount ?? 0,
        taxRate: it.itemTaxrate ?? it.taxRate ?? 18,
        isInterState
      })

      if (!summaryMap.has(hsn)) {
        summaryMap.set(hsn, {
          hsnCode: hsn,
          taxableAmount: 0,
          cgstRate: line.cgstRate,
          cgstAmount: 0,
          sgstRate: line.sgstRate,
          sgstAmount: 0,
          igstRate: line.igstRate,
          igstAmount: 0,
          totalTax: 0
        })
      }

      const entry = summaryMap.get(hsn)
      entry.taxableAmount = this.round(entry.taxableAmount + line.taxableAmount)
      entry.cgstAmount = this.round(entry.cgstAmount + line.cgstAmount)
      entry.sgstAmount = this.round(entry.sgstAmount + line.sgstAmount)
      entry.igstAmount = this.round(entry.igstAmount + line.igstAmount)
      entry.totalTax = this.round(entry.totalTax + line.taxAmount)
    })

    return Array.from(summaryMap.values())
  }

  /**
   * Helper to round float accurately to 2 decimal places.
   * @param {number} num 
   * @returns {number}
   */
  static round(num) {
    return Math.round((Number(num) + Number.EPSILON) * 100) / 100
  }

  /**
   * Format amount into Indian Rupee currency standard: ₹ 1,23,456.78
   * @param {number} amount 
   * @returns {string}
   */
  static formatCurrency(amount) {
    const n = parseFloat(amount) || 0
    return '₹ ' + n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  }

  /**
   * Convert number into Indian currency words standard (Lakhs, Crores).
   * E.g. 154500.50 -> "One Lakh Fifty Four Thousand Five Hundred Rupees and Fifty Paise Only"
   * @param {number} amount 
   * @returns {string}
   */
  static numberToWordsIndian(amount) {
    const num = parseFloat(amount) || 0
    if (num === 0) return 'Zero Rupees Only'

    const a = [
      '', 'One ', 'Two ', 'Three ', 'Four ', 'Five ', 'Six ', 'Seven ', 'Eight ', 'Nine ',
      'Ten ', 'Eleven ', 'Twelve ', 'Thirteen ', 'Fourteen ', 'Fifteen ', 'Sixteen ', 'Seventeen ', 'Eighteen ', 'Nineteen '
    ]
    const b = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety']

    const convertChunk = (n) => {
      let str = ''
      if (n > 99) {
        str += a[Math.floor(n / 100)] + 'Hundred '
        n %= 100
      }
      if (n > 19) {
        str += b[Math.floor(n / 10)] + ' ' + a[n % 10]
      } else if (n > 0) {
        str += a[n]
      }
      return str
    }

    const integerPart = Math.floor(Math.abs(num))
    const decimalPart = Math.round((Math.abs(num) - integerPart) * 100)

    let res = ''
    let crore = Math.floor(integerPart / 10000000)
    let rem = integerPart % 10000000
    let lakh = Math.floor(rem / 100000)
    rem = rem % 100000
    let thousand = Math.floor(rem / 1000)
    let hundreds = rem % 1000

    if (crore > 0) {
      res += convertChunk(crore) + 'Crore '
    }
    if (lakh > 0) {
      res += convertChunk(lakh) + 'Lakh '
    }
    if (thousand > 0) {
      res += convertChunk(thousand) + 'Thousand '
    }
    if (hundreds > 0) {
      res += convertChunk(hundreds)
    }

    res = res.trim() + ' Rupees'

    if (decimalPart > 0) {
      res += ' and ' + convertChunk(decimalPart).trim() + ' Paise'
    }

    return res + ' Only'
  }
}

export default GstTaxEngine

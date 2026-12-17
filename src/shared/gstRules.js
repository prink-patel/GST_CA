import defaultRulePack from '../../resources/rulepacks/rulepack-2026.12.json' with { type: 'json' }

const GSTIN_CHARSET = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ'
const VALID_STATE_CODES = new Set([
  '01', '02', '03', '04', '05', '06', '07', '08', '09', '10',
  '11', '12', '13', '14', '15', '16', '17', '18', '19', '20',
  '21', '22', '23', '24', '25', '26', '27', '28', '29', '30',
  '31', '32', '33', '34', '35', '36', '37', '38', '97', '99'
])

/**
 * Compute GSTN Mod-36 checksum character for the first 14 characters of a GSTIN.
 */
export function computeGstinCheckDigit(gstin14) {
  let factor = 2
  let sum = 0
  const mod = GSTIN_CHARSET.length

  for (let i = gstin14.length - 1; i >= 0; i--) {
    const codePoint = GSTIN_CHARSET.indexOf(gstin14[i])
    if (codePoint === -1) return null

    let addend = factor * codePoint
    factor = factor === 2 ? 1 : 2
    addend = Math.floor(addend / mod) + (addend % mod)
    sum += addend
  }

  const remainder = sum % mod
  const checkCodePoint = (mod - remainder) % mod
  return GSTIN_CHARSET[checkCodePoint]
}

/**
 * Offline GSTIN format, state code, and Mod-36 checksum validation (M1.3).
 * @param {string} rawGstin
 * @returns {{ valid: boolean, error: string, stateCode?: string, pan?: string }}
 */
export function validateGstinOffline(rawGstin) {
  const gstin = String(rawGstin || '').trim().toUpperCase()
  if (!gstin) {
    return { valid: false, error: 'GSTIN is required.' }
  }
  if (gstin.length !== 15) {
    return { valid: false, error: 'GSTIN must be 15 alphanumeric characters.' }
  }

  const gstinRegex = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/
  if (!gstinRegex.test(gstin)) {
    return { valid: false, error: 'Invalid GSTIN format (e.g., 24AAPFU0939F1ZV).' }
  }

  const stateCode = gstin.substring(0, 2)
  if (!VALID_STATE_CODES.has(stateCode)) {
    return { valid: false, error: `Invalid GSTIN state code (${stateCode}).` }
  }

  const expectedCheckDigit = computeGstinCheckDigit(gstin.substring(0, 14))
  if (expectedCheckDigit && gstin[14] !== expectedCheckDigit) {
    return {
      valid: false,
      error: `Invalid GSTIN checksum (expected ${expectedCheckDigit} at 15th position).`
    }
  }

  return {
    valid: true,
    error: '',
    stateCode,
    pan: gstin.substring(2, 12)
  }
}

/**
 * Return applicable GST slabs for a given document date (GST 2.0 effective 22 Sep 2025).
 */
export function getApplicableSlabs(docDate, rulePack = defaultRulePack) {
  const effective = rulePack.gst20EffectiveDate || '2025-09-22'
  if (docDate && docDate < effective) {
    return rulePack.taxSlabs.legacyPre20250922
  }
  return rulePack.taxSlabs.current
}

/**
 * Check if a rate is legacy (12% or 28%) that needs review after 22 Sep 2025.
 */
export function isLegacyRate(rate) {
  const num = parseFloat(rate)
  return num === 12 || num === 28
}

/**
 * Validate 30-day E-Invoice reporting guard for taxpayers >= 10 Cr AATO (M5.3).
 */
export function checkEInvoice30DayGuard(docDateStr, aatoSlab, refDate = new Date(), rulePack = defaultRulePack) {
  if (aatoSlab !== 'ABOVE_10CR' || !docDateStr) {
    return { blocked: false, warning: false, ageDays: 0, message: '' }
  }
  const docDate = new Date(docDateStr)
  if (Number.isNaN(docDate.getTime())) {
    return { blocked: false, warning: false, ageDays: 0, message: '' }
  }
  const ageDays = Math.floor((refDate.getTime() - docDate.getTime()) / (1000 * 60 * 60 * 24))
  const maxDays = rulePack.thresholds.eInvoiceReportWindowDays || 30
  const warnDay = rulePack.thresholds.eInvoiceWarnDay || 20

  if (ageDays > maxDays) {
    return {
      blocked: true,
      warning: true,
      ageDays,
      message: `Blocked: Document is ${ageDays} days old. Taxpayers >= ₹10 Cr AATO must report IRN within ${maxDays} days.`
    }
  }
  if (ageDays >= warnDay) {
    return {
      blocked: false,
      warning: true,
      ageDays,
      message: `Warning: Document is ${ageDays} days old (${maxDays - ageDays} days left to report IRN).`
    }
  }
  return { blocked: false, warning: false, ageDays, message: '' }
}

/**
 * Validate E-Way Bill 180-day document age and threshold rules (M6.2, M6.3).
 */
export function checkEwayBillEligibility({
  docDateStr,
  invoiceTotal,
  supplierStateCode,
  recipientStateCode,
  refDate = new Date(),
  rulePack = defaultRulePack
}) {
  const maxAgeDays = rulePack.thresholds.ewbMaxDocAgeDays || 180
  if (docDateStr) {
    const docDate = new Date(docDateStr)
    if (!Number.isNaN(docDate.getTime())) {
      const ageDays = Math.floor((refDate.getTime() - docDate.getTime()) / (1000 * 60 * 60 * 24))
      if (ageDays > maxAgeDays) {
        return {
          eligible: false,
          blocked: true,
          reason: `E-Way Bill generation blocked: document is ${ageDays} days old (limit is ${maxAgeDays} days).`
        }
      }
    }
  }

  const sCode = String(supplierStateCode || '').padStart(2, '0')
  const rCode = String(recipientStateCode || '').padStart(2, '0')
  const isIntra = sCode && rCode && sCode === rCode
  const threshold = isIntra
    ? (rulePack.thresholds.ewbStateIntraThresholds?.[sCode] ?? rulePack.thresholds.ewbCentralThreshold)
    : rulePack.thresholds.ewbCentralThreshold

  if ((parseFloat(invoiceTotal) || 0) <= threshold) {
    return {
      eligible: false,
      blocked: false,
      threshold,
      reason: `Consignment value is within the ₹${threshold.toLocaleString('en-IN')} E-Way Bill threshold.`
    }
  }

  return { eligible: true, blocked: false, threshold, reason: '' }
}

export { defaultRulePack }

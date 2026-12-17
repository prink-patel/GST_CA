import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  computeGstinCheckDigit,
  validateGstinOffline,
  getApplicableSlabs,
  isLegacyRate,
  checkEInvoice30DayGuard,
  checkEwayBillEligibility
} from '../src/shared/gstRules.js'
import { GstTaxEngine } from '../src/renderer/src/services/gstTaxEngine.js'

test('GSTIN Mod-36 checksum validation (M1.3)', () => {
  const base14 = '24AAPFU0939F1Z'
  const checkChar = computeGstinCheckDigit(base14)
  const validGstin = `${base14}${checkChar}`

  const valid = validateGstinOffline(validGstin)
  assert.equal(valid.valid, true)
  assert.equal(valid.stateCode, '24')
  assert.equal(valid.pan, 'AAPFU0939F')

  // Corrupted check digit
  const wrongChar = checkChar === 'A' ? 'B' : 'A'
  const badChecksum = validateGstinOffline(`${base14}${wrongChar}`)
  assert.equal(badChecksum.valid, false)
  assert.match(badChecksum.error, /checksum/i)

  // Invalid state code
  const badState = validateGstinOffline(`90AAPFU0939F1Z${computeGstinCheckDigit('90AAPFU0939F1Z')}`)
  assert.equal(badState.valid, false)
})

test('GST 2.0 rate slabs vs pre-22 Sep 2025 legacy slabs (M2.3)', () => {
  const legacy = getApplicableSlabs('2025-09-21')
  assert.ok(legacy.includes(12))
  assert.ok(legacy.includes(28))

  const current = getApplicableSlabs('2025-09-22')
  assert.ok(!current.includes(12))
  assert.ok(!current.includes(28))
  assert.ok(current.includes(5))
  assert.ok(current.includes(18))
  assert.ok(current.includes(40))

  assert.equal(isLegacyRate('12.00'), true)
  assert.equal(isLegacyRate('28.00'), true)
  assert.equal(isLegacyRate('18.00'), false)
})

test('Place of Supply: Bill-to / Ship-to & Exports (M3.2)', () => {
  // Supplier 24 (GJ), Bill-to 24 (GJ), Ship-to 27 (MH) -> Inter-state (27)
  const billToShipTo = GstTaxEngine.determinePlaceOfSupply({
    supplierStateCode: '24',
    billToStateCode: '24',
    shipToStateCode: '27'
  })
  assert.equal(billToShipTo.isInterState, true)
  assert.equal(billToShipTo.posStateCode, '27')

  // Export always IGST
  const exp = GstTaxEngine.determinePlaceOfSupply({
    supplierStateCode: '24',
    billToStateCode: '24',
    supplyCategory: 'EXPWOP'
  })
  assert.equal(exp.isInterState, true)
  assert.equal(exp.posStateCode, '96')
})

test('Supply Category derivation: B2B, B2CL (>1L interstate), B2CS (M3.3)', () => {
  assert.equal(
    GstTaxEngine.deriveSupplyCategory({
      recipientGstin: '24AAPFU0939F1ZV',
      isInterState: false,
      invoiceTotal: 5000
    }),
    'B2B'
  )

  assert.equal(
    GstTaxEngine.deriveSupplyCategory({
      recipientGstin: '',
      isInterState: true,
      invoiceTotal: 150000
    }),
    'B2CL'
  )

  assert.equal(
    GstTaxEngine.deriveSupplyCategory({
      recipientGstin: '',
      isInterState: true,
      invoiceTotal: 95000
    }),
    'B2CS'
  )
})

test('Invoice calculation with Cess, Exempt, Freight & TCS (M3.6)', () => {
  const summary = GstTaxEngine.calculateInvoiceSummary(
    [
      { itemQty: 2, itemRate: 1000, itemTaxrate: 18, cessRate: 5, supplyNature: 'TAXABLE' },
      { itemQty: 1, itemRate: 500, itemTaxrate: 18, supplyNature: 'EXEMPT' }
    ],
    { isInterState: true, autoRoundOff: false, freightCharges: 100, tcsAmount: 25 }
  )
  assert.equal(summary.totalTaxable, 2500)
  assert.equal(summary.totalIgst, 360)
  assert.equal(summary.totalCess, 100)
  assert.equal(summary.netAmount, 3085)
})

test('Section 49 / Rule 88A ITC Set-Off Calculator (M9.1)', () => {
  const res = GstTaxEngine.calculateItcSetOff(
    { igst: 1000, cgst: 1000, sgst: 1000, cess: 0 },
    { igst: 2200, cgst: 500, sgst: 500, cess: 0 }
  )
  // IGST 2200 -> 1000 IGST, 500 CGST shortfall, 500 SGST shortfall, remaining 200 -> CGST
  assert.equal(res.utilization.igstFromIgst, 1000)
  assert.equal(res.cashPayable.igst, 0)
  assert.equal(res.cashPayable.cgst, 0)
  assert.equal(res.cashPayable.sgst, 0)
})

test('E-Invoice 30-day guard & E-Way Bill 180-day guard (M5.3, M6.2)', () => {
  const ref = new Date('2026-12-11T00:00:00Z')
  const eInvBlocked = checkEInvoice30DayGuard('2026-11-01', 'ABOVE_10CR', ref)
  assert.equal(eInvBlocked.blocked, true)

  const ewbBlocked = checkEwayBillEligibility({
    docDateStr: '2026-05-01',
    invoiceTotal: 75000,
    supplierStateCode: '24',
    recipientStateCode: '27',
    refDate: ref
  })
  assert.equal(ewbBlocked.blocked, true)
})

import { GstTaxEngine } from '../services/gstTaxEngine'

export const generateEwayBillJson = (saleRecord, company, transportDetails = {}) => {
  if (!saleRecord) throw new Error('Sale record is required.')

  const items = saleRecord.transItems || []
  const st = saleRecord.salesTransaction || {}
  const party = saleRecord.crLedger || {}

  const fromStateCode = parseInt(company?.stateCode) || 24
  const toStateCode = parseInt(party.state || st.stateCode || company?.stateCode) || fromStateCode
  const { isInterState } = GstTaxEngine.determineSupplyType(fromStateCode, toStateCode)

  const summary = GstTaxEngine.calculateInvoiceSummary(items, { isInterState, autoRoundOff: false })

  const itemList = summary.items.map((it, idx) => ({
    itemNo: idx + 1,
    productName: it.itemName || 'Goods',
    productDesc: it.itemRemark || it.itemName || 'Goods',
    hsnCode: parseInt(it.hsnCode || it.itemHsn || '8443') || 8443,
    quantity: it.qty,
    qtyUnit: it.unit || 'NOS',
    taxableAmount: it.taxableAmount,
    cgstRate: it.cgstRate,
    sgstRate: it.sgstRate,
    igstRate: it.igstRate,
    cessRate: 0,
    cessNonAdvol: 0
  }))

  // Format date to DD/MM/YYYY
  let formattedDate = ''
  if (saleRecord.transDate) {
    const parts = saleRecord.transDate.split('-')
    if (parts.length === 3) {
      formattedDate = `${parts[2]}/${parts[1]}/${parts[0]}`
    } else {
      formattedDate = saleRecord.transDate
    }
  }

  const invoiceAmount = summary.subTotal

  // Extract legal transport details (CGST Rule 138)
  const transMode = String(transportDetails.transMode || '1') // 1=Road, 2=Rail, 3=Air, 4=Ship
  const vehicleNo = transportDetails.vehicleNo ? transportDetails.vehicleNo.toUpperCase().replace(/\s+/g, '') : ''
  const vehicleType = transportDetails.vehicleType || 'R' // R=Regular, O=ODC
  const transDistance = String(transportDetails.transDistance || '50')
  const transId = transportDetails.transId || ''
  const transName = transportDetails.transName || ''
  const transDocNo = transportDetails.transDocNo || ''
  const transDocDate = transportDetails.transDocDate || ''
  const subSupplyType = String(transportDetails.subSupplyType || '1')

  const ewayBillDoc = {
    userGstin: company?.gstin || '24AAPFU0939F1ZV',
    supplyType: 'O', // Outward
    subSupplyType, // 1=Supply, etc.
    docType: 'INV', // Tax Invoice
    docNo: saleRecord.docNo || 'INV-001',
    docDate: formattedDate || '15/10/2026',
    fromGstin: company?.gstin || 'URP',
    fromTrdName: company?.name || 'Company Name',
    fromAddr1: company?.address || 'Registered Address',
    fromAddr2: '',
    fromPlace: company?.city || 'Surat',
    fromPincode: parseInt(company?.pincode) || 395001,
    actFromStateCode: fromStateCode,
    fromStateCode: fromStateCode,
    toGstin: party.gstin || 'URP',
    toTrdName: party.name || st.manualPartyName || 'Cash Customer',
    toAddr1: party.address || st.addressFull || 'Customer Address',
    toAddr2: '',
    toPlace: party.city || 'Destination City',
    toPincode: parseInt(party.pincode || company?.pincode) || 395002,
    actToStateCode: toStateCode,
    toStateCode: toStateCode,
    transactionType: 1, // Regular
    totalValue: summary.totalTaxable,
    cgstValue: summary.totalCgst,
    sgstValue: summary.totalSgst,
    igstValue: summary.totalIgst,
    cessValue: 0,
    cessNonAdvolValue: 0,
    totInvValue: invoiceAmount,
    transDistance,
    transMode,
    transId,
    transName,
    transDocNo,
    transDocDate,
    vehicleNo,
    vehicleType,
    itemList
  }

  return {
    version: '1.0.0821',
    billLists: [ewayBillDoc]
  }
}

export const downloadEwayBillJson = (saleRecord, company, transportDetails = {}) => {
  const json = generateEwayBillJson(saleRecord, company, transportDetails)
  const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(json, null, 2))
  const downloadAnchor = document.createElement('a')
  downloadAnchor.setAttribute('href', dataStr)
  downloadAnchor.setAttribute('download', `EWAYBILL_${saleRecord.docNo || 'INV'}.json`)
  document.body.appendChild(downloadAnchor)
  downloadAnchor.click()
  downloadAnchor.remove()
}

export const parseEwayBillJson = (jsonString) => {
  try {
    const data = JSON.parse(jsonString)
    if (!data.billLists || !Array.isArray(data.billLists)) {
      throw new Error('Invalid E-Way Bill format: missing billLists array.')
    }
    return data
  } catch (err) {
    throw new Error('Failed to parse E-Way Bill JSON: ' + err.message)
  }
}

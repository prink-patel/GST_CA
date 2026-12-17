import React, { useState } from 'react'
import { downloadEwayBillJson } from '../../utils/ewayBillUtils'
import { toast } from 'react-toastify'
import { GstTaxEngine } from '../../services/gstTaxEngine'
import { checkEwayBillEligibility } from '../../../../shared/gstRules'

const EwayBillGenerateModal = ({ isOpen, onClose, saleRecord, company, onPreviewJson }) => {
  if (!isOpen || !saleRecord) return null

  const party = saleRecord.crLedger || {}
  const st = saleRecord.salesTransaction || {}
  const items = saleRecord.transItems || []

  const fromStateCode = parseInt(company?.stateCode) || 24
  const toStateCode = parseInt(party.state || st.stateCode || company?.stateCode) || fromStateCode
  const { isInterState } = GstTaxEngine.determineSupplyType(fromStateCode, toStateCode)
  const summary = GstTaxEngine.calculateInvoiceSummary(items, { isInterState, autoRoundOff: false })

  const [transMode, setTransMode] = useState('1') // 1=Road, 2=Rail, 3=Air, 4=Ship
  const [vehicleNo, setVehicleNo] = useState('')
  const [vehicleType, setVehicleType] = useState('R') // R=Regular, O=ODC
  const [transDistance, setTransDistance] = useState('50')
  const [transId, setTransId] = useState('')
  const [transName, setTransName] = useState('')
  const [transDocNo, setTransDocNo] = useState('')
  const [transDocDate, setTransDocDate] = useState(() => {
    const today = new Date()
    const d = String(today.getDate()).padStart(2, '0')
    const m = String(today.getMonth() + 1).padStart(2, '0')
    const y = today.getFullYear()
    return `${d}/${m}/${y}`
  })
  const [subSupplyType, setSubSupplyType] = useState('1') // 1=Supply

  const ewbCheck = checkEwayBillEligibility({
    docDateStr: saleRecord.transDate,
    invoiceTotal: summary.subTotal,
    supplierStateCode: fromStateCode,
    recipientStateCode: toStateCode
  })

  const handleDownload = () => {
    if (ewbCheck.blocked) {
      toast.error(ewbCheck.reason)
      return
    }
    // Statutory validation under Rule 138
    if (transMode === '1' && !vehicleNo.trim() && !transId.trim()) {
      toast.error('Under Rule 138, either Vehicle Number (for self transport) or Transporter ID is mandatory for Part-B!')
      return
    }

    const distNum = parseInt(transDistance)
    if (isNaN(distNum) || distNum <= 0) {
      toast.error('Approximate distance in KM must be greater than 0!')
      return
    }

    try {
      const details = {
        transMode,
        vehicleNo: vehicleNo.trim().toUpperCase(),
        vehicleType,
        transDistance: String(distNum),
        transId: transId.trim(),
        transName: transName.trim(),
        transDocNo: transDocNo.trim(),
        transDocDate: transDocDate.trim(),
        subSupplyType
      }
      downloadEwayBillJson(saleRecord, company, details)
      toast.success(`E-Way Bill NIC JSON downloaded for Invoice ${saleRecord.docNo}!`)
      onClose()
    } catch (err) {
      toast.error('Failed to generate E-Way JSON: ' + (err?.message || err))
    }
  }

  const isComposition = company?.regType === 'Composition'
  const isUnregistered = company?.regType === 'Unregistered'

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 overflow-y-auto">
      <div className="bg-white rounded-lg shadow-2xl max-w-2xl w-full my-auto flex flex-col max-h-[95vh] border border-gray-300">
        {/* Header */}
        <div className="px-6 py-3.5 border-b border-gray-200 flex justify-between items-center bg-gradient-to-r from-blue-50 to-indigo-50 shrink-0">
          <div>
            <h2 className="text-[15px] font-bold text-gray-800 flex items-center gap-2">
              <span className="p-1.5 bg-[#005fb8] text-white rounded">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 17a2 2 0 11-4 0 2 2 0 014 0zM19 17a2 2 0 11-4 0 2 2 0 014 0z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16V6a1 1 0 00-1-1H4a1 1 0 00-1 1v10a1 1 0 001 1h1m8-1a1 1 0 01-1 1H9m4-1V8a1 1 0 011-1h2.586a1 1 0 01.707.293l3.414 3.414a1 1 0 01.293.707V16a1 1 0 01-1 1h-1m-6-1a1 1 0 001 1h1M5 17a2 2 0 104 0m-4 0a2 2 0 114 0m6 0a2 2 0 104 0m-4 0a2 2 0 114 0" />
                </svg>
              </span>
              NIC E-Way Bill (Rule 138 Transport Details)
            </h2>
            <p className="text-[11px] text-gray-500 mt-0.5">
              Enter Part-B vehicle & transporter info for bulk upload to NIC E-Way Portal
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 text-lg px-2 py-1 font-bold rounded hover:bg-gray-200/50"
          >
            ✕
          </button>
        </div>

        {/* Advisory for 180-day age / Threshold / Unregistered / Composition */}
        {(ewbCheck.blocked || (!ewbCheck.eligible && ewbCheck.reason)) && (
          <div className={`mx-6 mt-3 p-2.5 border rounded text-[11px] flex items-start gap-2 ${ewbCheck.blocked ? 'bg-red-50 border-red-200 text-red-800' : 'bg-blue-50 border-blue-200 text-blue-800'}`}>
            <div>
              <strong>{ewbCheck.blocked ? 'Rule 138 Block:' : 'Threshold Note:'}</strong> {ewbCheck.reason}
            </div>
          </div>
        )}
        {(isComposition || isUnregistered) && (
          <div className="mx-6 mt-3 p-2.5 bg-amber-50 border border-amber-200 rounded text-[11px] text-amber-800 flex items-start gap-2">
            <svg className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <div>
              <strong>Statutory Note:</strong> {isComposition ? 'Composition dealers issue Bill of Supply.' : 'Unregistered suppliers cannot generate standard tax invoices.'} If generating an outward consignment e-way bill, recipient details and URP status will be uploaded.
            </div>
          </div>
        )}

        {/* Consignment Quick Summary */}
        <div className="p-6 overflow-y-auto flex-1 flex flex-col gap-4 text-[12px]">
          <div className="bg-gray-50 border border-gray-200 rounded p-3 grid grid-cols-4 gap-3 text-center">
            <div>
              <div className="text-[10px] text-gray-500 uppercase font-semibold">Invoice No</div>
              <div className="text-[13px] font-bold text-[#005fb8] font-mono mt-0.5">{saleRecord.docNo || '—'}</div>
            </div>
            <div>
              <div className="text-[10px] text-gray-500 uppercase font-semibold">Invoice Date</div>
              <div className="text-[13px] font-bold text-gray-800 mt-0.5">{saleRecord.transDate || '—'}</div>
            </div>
            <div>
              <div className="text-[10px] text-gray-500 uppercase font-semibold">Recipient (To)</div>
              <div className="text-[13px] font-bold text-gray-800 truncate mt-0.5">{party.name || st.manualPartyName || 'Cash'}</div>
            </div>
            <div>
              <div className="text-[10px] text-gray-500 uppercase font-semibold">Total Consignment Value</div>
              <div className="text-[13px] font-bold text-green-700 mt-0.5">{GstTaxEngine.formatCurrency(summary.subTotal)}</div>
            </div>
          </div>

          {/* Form Fields: Part-B Legal Details */}
          <div className="border border-gray-200 rounded p-4 bg-white space-y-3">
            <div className="font-bold text-gray-700 text-[12px] uppercase tracking-wide border-b border-gray-100 pb-1.5 flex items-center justify-between">
              <span>Part-B: Transportation Details (Rule 138)</span>
              <span className="text-[10px] text-gray-400 font-normal">Mandatory for movement of goods &gt; ₹50,000</span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-gray-700 mb-1">
                  Mode of Transport *
                </label>
                <select
                  className="w-full border border-gray-300 rounded px-2.5 py-1.5 text-xs outline-none focus:border-[#005fb8] bg-white"
                  value={transMode}
                  onChange={(e) => setTransMode(e.target.value)}
                >
                  <option value="1">1 - Road</option>
                  <option value="2">2 - Rail</option>
                  <option value="3">3 - Air</option>
                  <option value="4">4 - Ship</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-gray-700 mb-1">
                  Vehicle Type *
                </label>
                <select
                  className="w-full border border-gray-300 rounded px-2.5 py-1.5 text-xs outline-none focus:border-[#005fb8] bg-white"
                  value={vehicleType}
                  onChange={(e) => setVehicleType(e.target.value)}
                >
                  <option value="R">R - Regular (Standard Goods Vehicle)</option>
                  <option value="O">O - Over Dimensional Cargo (ODC)</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-gray-700 mb-1">
                  Vehicle Registration Number {transMode === '1' ? '*' : '(Optional)'}
                </label>
                <input
                  type="text"
                  className="w-full border border-gray-300 rounded px-2.5 py-1.5 text-xs outline-none uppercase font-mono font-bold focus:border-[#005fb8]"
                  placeholder="e.g. GJ05AB1234 or DL01AA9999"
                  maxLength={16}
                  value={vehicleNo}
                  onChange={(e) => setVehicleNo(e.target.value)}
                />
                <span className="text-[10px] text-gray-400 mt-0.5 block">Format: Two state letters, district, series & 4 digits</span>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-gray-700 mb-1">
                  Approximate Distance (in KM) *
                </label>
                <input
                  type="number"
                  className="w-full border border-gray-300 rounded px-2.5 py-1.5 text-xs outline-none font-mono focus:border-[#005fb8]"
                  placeholder="e.g. 50"
                  min="1"
                  max="4000"
                  value={transDistance}
                  onChange={(e) => setTransDistance(e.target.value)}
                />
                <span className="text-[10px] text-gray-400 mt-0.5 block">Determines the statutory validity period of E-Way Bill</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-gray-700 mb-1">
                  Transporter ID / GSTIN (Optional)
                </label>
                <input
                  type="text"
                  className="w-full border border-gray-300 rounded px-2.5 py-1.5 text-xs outline-none uppercase font-mono focus:border-[#005fb8]"
                  placeholder="15-digit Transporter GSTIN / TRANSIN"
                  maxLength={15}
                  value={transId}
                  onChange={(e) => setTransId(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-gray-700 mb-1">
                  Transporter Name (Optional)
                </label>
                <input
                  type="text"
                  className="w-full border border-gray-300 rounded px-2.5 py-1.5 text-xs outline-none focus:border-[#005fb8]"
                  placeholder="e.g. VRL Logistics, Blue Dart, etc."
                  value={transName}
                  onChange={(e) => setTransName(e.target.value)}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-gray-700 mb-1">
                  Transport Doc (LR / RR / Airway) No.
                </label>
                <input
                  type="text"
                  className="w-full border border-gray-300 rounded px-2.5 py-1.5 text-xs outline-none font-mono focus:border-[#005fb8]"
                  placeholder="e.g. LR-987265"
                  value={transDocNo}
                  onChange={(e) => setTransDocNo(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-gray-700 mb-1">
                  Transport Doc Date (DD/MM/YYYY)
                </label>
                <input
                  type="text"
                  className="w-full border border-gray-300 rounded px-2.5 py-1.5 text-xs outline-none font-mono focus:border-[#005fb8]"
                  placeholder="DD/MM/YYYY"
                  value={transDocDate}
                  onChange={(e) => setTransDocDate(e.target.value)}
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-gray-700 mb-1">
                Sub-Supply Type
              </label>
              <select
                className="w-full border border-gray-300 rounded px-2.5 py-1.5 text-xs outline-none focus:border-[#005fb8] bg-white"
                value={subSupplyType}
                onChange={(e) => setSubSupplyType(e.target.value)}
              >
                <option value="1">1 - Supply (Outward Commercial Sale)</option>
                <option value="3">3 - Export</option>
                <option value="4">4 - Job Work</option>
                <option value="5">5 - For Own Use / Inter-branch</option>
                <option value="8">8 - Others</option>
                <option value="9">9 - SKD / CKD Movement</option>
              </select>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-3 border-t border-gray-200 bg-gray-50 flex justify-between items-center shrink-0">
          <span className="text-[11px] text-gray-500 font-medium">
            Schema complies with NIC E-Way Bill Portal v1.0.0821
          </span>
          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="px-4 py-1.5 border border-gray-300 text-gray-700 hover:bg-gray-100 rounded text-xs font-medium cursor-pointer"
            >
              Cancel
            </button>
            <button
              onClick={handleDownload}
              className="px-4 py-1.5 bg-[#005fb8] text-white hover:bg-[#004a91] rounded text-xs font-semibold flex items-center gap-1.5 shadow-sm cursor-pointer"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
              </svg>
              Download Legal NIC JSON
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default EwayBillGenerateModal

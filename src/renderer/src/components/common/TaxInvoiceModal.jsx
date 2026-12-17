import React, { useState } from 'react'
import { GstTaxEngine } from '../../services/gstTaxEngine'
import { openWhatsAppShare } from '../../utils/whatsappShare'
import { printElementById } from '../../utils/printElement'

const TaxInvoiceModal = ({ isOpen, onClose, saleRecord, sale, company }) => {
  const [printSize, setPrintSize] = useState('A4') // 'A4' | 'A5' | 'THERMAL'
  const activeRecord = saleRecord || sale
  if (!isOpen || !activeRecord) return null

  const items = activeRecord.transItems || []
  const party = activeRecord.crLedger || {}
  const st = activeRecord.salesTransaction || {}

  const fromStateCode = company?.stateCode || '24'
  const toStateCode = party.state || st.stateCode || fromStateCode
  const { isInterState } = GstTaxEngine.determineSupplyType(fromStateCode, toStateCode)

  const isComposition = company?.regType === 'Composition'
  const isUnregistered = company?.regType === 'Unregistered'
  const isNoTax = isComposition || isUnregistered

  const title = isComposition ? 'BILL OF SUPPLY' : isUnregistered ? 'INVOICE' : 'TAX INVOICE'
  const subtitle = isComposition
    ? 'Composition Taxable Person - Not Eligible to Collect Tax on Supplies'
    : isUnregistered
    ? 'Commercial Bill (Unregistered Supplier)'
    : ''

  const summary = GstTaxEngine.calculateInvoiceSummary(items, { isInterState, autoRoundOff: true })
  const hsnSummary = GstTaxEngine.aggregateHsn(items, isInterState)

  const processedItems = summary.items.map((it, idx) => ({
    idx: idx + 1,
    name: it.itemName || 'Item',
    hsn: it.hsnCode || it.itemHsn || '—',
    qty: it.qty,
    unit: it.unit || 'NOS',
    rate: it.rate,
    taxable: it.taxableAmount,
    cgstRate: it.cgstRate,
    cgstAmt: it.cgstAmount,
    sgstRate: it.sgstRate,
    sgstAmt: it.sgstAmount,
    igstRate: it.igstRate,
    igstAmt: it.igstAmount,
    totalRow: isNoTax ? it.taxableAmount : it.totalAmount
  }))

  const totalTaxable = summary.totalTaxable
  const totalCgst = isNoTax ? 0 : summary.totalCgst
  const totalSgst = isNoTax ? 0 : summary.totalSgst
  const totalIgst = isNoTax ? 0 : summary.totalIgst
  const grandTotal = isNoTax ? totalTaxable : summary.netAmount
  const roundOff = isNoTax ? 0 : summary.roundOff

  const handlePrint = () => {
    printElementById('tax-invoice-printable', {
      title: `${title}_${activeRecord.docNo || 'Invoice'}`,
      pageSize: printSize
    })
  }

  const handleWhatsAppShare = () => {
    const partyName = party.name || st.manualPartyName || 'Customer'
    const taxLine = isNoTax
      ? ''
      : isInterState
      ? `IGST: ${GstTaxEngine.formatCurrency(totalIgst)}\n`
      : `CGST: ${GstTaxEngine.formatCurrency(totalCgst)} | SGST: ${GstTaxEngine.formatCurrency(totalSgst)}\n`

    const itemLines = processedItems
      .slice(0, 8)
      .map((it) => `• ${it.name} (${it.qty} ${it.unit}) = ${GstTaxEngine.formatCurrency(it.totalRow)}`)
      .join('\n')

    const msg =
      `*${title}* from *${company?.name || 'Company'}*\n` +
      `Invoice No: ${activeRecord.docNo || '—'}\n` +
      `Date: ${activeRecord.transDate || '—'}\n` +
      `Party: ${partyName}\n` +
      `----------------------------\n` +
      `${itemLines}${processedItems.length > 8 ? `\n...and ${processedItems.length - 8} more item(s)` : ''}\n` +
      `----------------------------\n` +
      `Taxable: ${GstTaxEngine.formatCurrency(totalTaxable)}\n` +
      taxLine +
      `*Grand Total: ${GstTaxEngine.formatCurrency(grandTotal)}*\n` +
      `Thank you for your business!`

    openWhatsAppShare({ phone: party.mobile || '', message: msg })
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 print:p-0 print:bg-white overflow-y-auto">
      <div className="bg-white rounded-lg shadow-2xl max-w-4xl w-full my-auto flex flex-col max-h-[95vh] print:max-h-none print:shadow-none print:w-full print:rounded-none">
        {/* MODAL ACTION BAR - HIDDEN IN PRINT */}
        <div className="px-6 py-3 border-b border-gray-200 flex justify-between items-center bg-gray-50 print:hidden shrink-0">
          <div className="flex items-center gap-2">
            <span className="font-bold text-gray-800 text-sm">Tax Invoice Preview</span>
            <span className="text-xs text-gray-500 font-mono">({activeRecord.docNo})</span>
          </div>
          <div className="flex items-center gap-2">
            <select
              value={printSize}
              onChange={(e) => setPrintSize(e.target.value)}
              className="border border-gray-300 rounded px-2 py-1 text-xs bg-white font-semibold text-gray-700 outline-none"
              title="Print Paper Size"
            >
              <option value="A4">A4 Standard</option>
              <option value="A5">A5 Half-Page</option>
              <option value="THERMAL">Thermal 80mm</option>
            </select>
            <button
              type="button"
              onClick={handleWhatsAppShare}
              className="px-3 py-1.5 bg-[#16a34a] text-white hover:bg-[#15803d] rounded text-xs font-semibold flex items-center gap-1.5 shadow-sm cursor-pointer"
              title="Share Invoice on WhatsApp"
            >
              WhatsApp Share
            </button>
            <button
              type="button"
              onClick={handlePrint}
              className="px-4 py-1.5 bg-[#005fb8] text-white hover:bg-[#004a91] rounded text-xs font-semibold flex items-center gap-1.5 shadow-sm cursor-pointer"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
              </svg>
              Print Invoice (Ctrl+P)
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 border border-gray-300 text-gray-700 hover:bg-gray-100 rounded text-xs cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>

        {/* PRINTABLE INVOICE PAPER */}
        <div
          id="tax-invoice-printable"
          className={`overflow-y-auto flex-1 text-gray-900 bg-white mx-auto w-full ${
            printSize === 'THERMAL'
              ? 'max-w-[320px] p-3 text-[10px]'
              : printSize === 'A5'
              ? 'max-w-2xl p-5 text-[11px]'
              : 'p-8 print:p-2 text-[12px]'
          }`}
        >
          {/* Header Title */}
          <div className="text-center border-b pb-2 mb-3">
            <h1 className="text-[20px] font-extrabold tracking-wider text-gray-900 uppercase">{title}</h1>
            {subtitle && <p className="text-[10px] text-gray-500 italic mt-0.5">{subtitle}</p>}
            <div className="flex justify-between items-center text-[10px] text-gray-500 mt-1">
              <span>(Original for Recipient)</span>
              <span>GST Registered Supplier</span>
            </div>
          </div>

          {/* Seller and Buyer Block */}
          <div className="grid grid-cols-2 border border-gray-300 rounded mb-3">
            {/* Seller Details */}
            <div className="p-3 border-r border-gray-300 bg-gray-50/30">
              <div className="text-[10px] font-bold text-gray-400 uppercase tracking-wide">Details of Supplier (Seller)</div>
              <div className="text-[15px] font-bold text-[#005fb8] mt-1">{company?.name || 'Company Name'}</div>
              <div className="text-[11px] text-gray-700 mt-0.5 whitespace-pre-line">{company?.address || 'Registered Office Address'}</div>
              <div className="text-[11px] text-gray-700">{company?.city} {company?.pincode ? `- ${company.pincode}` : ''}</div>
              <div className="mt-2 text-[11px] font-mono">
                <div><span className="font-semibold text-gray-600">GSTIN:</span> <span className="font-bold text-gray-900">{company?.gstin || 'URP'}</span></div>
                <div><span className="font-semibold text-gray-600">PAN:</span> {company?.pan || '—'}</div>
                <div><span className="font-semibold text-gray-600">State:</span> {company?.state || 'Gujarat'} (Code: {fromStateCode})</div>
              </div>
            </div>

            {/* Buyer Details */}
            <div className="p-3 bg-gray-50/10 flex flex-col justify-between">
              <div>
                <div className="text-[10px] font-bold text-gray-400 uppercase tracking-wide">Details of Receiver (Billed To)</div>
                <div className="text-[14px] font-bold text-gray-900 mt-1">{party.name || st.manualPartyName || 'Cash Customer'}</div>
                <div className="text-[11px] text-gray-700 mt-0.5">{party.address || st.addressFull || 'Customer Address'}</div>
                <div className="text-[11px] text-gray-700">{party.city || ''} {party.pincode ? `- ${party.pincode}` : ''}</div>
                <div className="mt-2 text-[11px] font-mono">
                  <div><span className="font-semibold text-gray-600">GSTIN:</span> <span className="font-bold text-gray-900">{party.gstin || 'Unregistered (URP)'}</span></div>
                  <div><span className="font-semibold text-gray-600">State:</span> {party.state || '—'} (Code: {toStateCode})</div>
                </div>
              </div>
              <div className="mt-3 pt-2 border-t border-gray-200 text-[11px]">
                <div className="flex justify-between">
                  <span className="text-gray-600">Invoice No:</span>
                  <span className="font-bold font-mono text-[#005fb8]">{activeRecord.docNo}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Invoice Date:</span>
                  <span className="font-semibold">{activeRecord.transDate}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Place of Supply:</span>
                  <span className="font-semibold">{toStateCode} - {party.state || company?.state || 'Gujarat'}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Items Table */}
          <div className="border border-gray-300 rounded overflow-hidden mb-3">
            <table className="w-full text-left border-collapse text-[11px]">
              <thead>
                <tr className="bg-gray-100 border-b border-gray-300 font-semibold text-gray-800">
                  <th className="py-2 px-2 w-8 text-center border-r border-gray-300">#</th>
                  <th className="py-2 px-3 border-r border-gray-300">Description of Goods</th>
                  <th className="py-2 px-2 w-16 text-center border-r border-gray-300">HSN</th>
                  <th className="py-2 px-2 w-16 text-right border-r border-gray-300">Qty</th>
                  <th className="py-2 px-2 w-14 text-center border-r border-gray-300">Unit</th>
                  <th className="py-2 px-2 w-20 text-right border-r border-gray-300">Rate (₹)</th>
                  <th className="py-2 px-2 w-24 text-right border-r border-gray-300">Taxable Amt</th>
                  {!isNoTax && !isInterState && (
                    <>
                      <th className="py-2 px-2 w-20 text-right border-r border-gray-300">CGST</th>
                      <th className="py-2 px-2 w-20 text-right border-r border-gray-300">SGST</th>
                    </>
                  )}
                  {!isNoTax && isInterState && (
                    <th className="py-2 px-2 w-24 text-right border-r border-gray-300">IGST</th>
                  )}
                  <th className="py-2 px-3 w-28 text-right bg-blue-50/50">Total (₹)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {processedItems.map((it) => (
                  <tr key={it.idx} className="hover:bg-gray-50/50">
                    <td className="py-1.5 px-2 text-center text-gray-400 border-r border-gray-200">{it.idx}</td>
                    <td className="py-1.5 px-3 border-r border-gray-200 font-medium">{it.name}</td>
                    <td className="py-1.5 px-2 text-center font-mono border-r border-gray-200 text-gray-600">{it.hsn}</td>
                    <td className="py-1.5 px-2 text-right font-mono border-r border-gray-200">{it.qty}</td>
                    <td className="py-1.5 px-2 text-center border-r border-gray-200 text-gray-600">{it.unit}</td>
                    <td className="py-1.5 px-2 text-right font-mono border-r border-gray-200">{it.rate.toFixed(2)}</td>
                    <td className="py-1.5 px-2 text-right font-mono font-medium border-r border-gray-200">{it.taxable.toFixed(2)}</td>
                    {!isNoTax && !isInterState && (
                      <>
                        <td className="py-1.5 px-2 text-right font-mono text-[10px] border-r border-gray-200">
                          <div>{it.cgstAmt.toFixed(2)}</div>
                          <div className="text-gray-400">({it.cgstRate}%)</div>
                        </td>
                        <td className="py-1.5 px-2 text-right font-mono text-[10px] border-r border-gray-200">
                          <div>{it.sgstAmt.toFixed(2)}</div>
                          <div className="text-gray-400">({it.sgstRate}%)</div>
                        </td>
                      </>
                    )}
                    {!isNoTax && isInterState && (
                      <td className="py-1.5 px-2 text-right font-mono text-[10px] border-r border-gray-200">
                        <div>{it.igstAmt.toFixed(2)}</div>
                        <div className="text-gray-400">({it.igstRate}%)</div>
                      </td>
                    )}
                    <td className="py-1.5 px-3 text-right font-bold font-mono text-gray-900 bg-blue-50/20">
                      {it.totalRow.toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="bg-gray-100 font-bold border-t border-gray-300">
                  <td colSpan={6} className="py-2 px-3 text-right border-r border-gray-300 uppercase text-[10px]">Total Taxable Amount:</td>
                  <td className="py-2 px-2 text-right font-mono border-r border-gray-300">{totalTaxable.toFixed(2)}</td>
                  {!isNoTax && !isInterState && (
                    <>
                      <td className="py-2 px-2 text-right font-mono border-r border-gray-300">{totalCgst.toFixed(2)}</td>
                      <td className="py-2 px-2 text-right font-mono border-r border-gray-300">{totalSgst.toFixed(2)}</td>
                    </>
                  )}
                  {!isNoTax && isInterState && (
                    <td className="py-2 px-2 text-right font-mono border-r border-gray-300">{totalIgst.toFixed(2)}</td>
                  )}
                  <td className="py-2 px-3 text-right font-mono text-[#005fb8] text-[13px] bg-blue-50/50">
                    {GstTaxEngine.formatCurrency(grandTotal)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>

          {/* Amount In Words & Totals Summary */}
          <div className="grid grid-cols-2 gap-4 border border-gray-300 rounded p-3 mb-3">
            <div>
              <div className="text-[10px] font-bold text-gray-500 uppercase">Amount Chargeable in Words:</div>
              <div className="text-[12px] font-bold text-gray-800 italic mt-1 capitalize">
                {summary.amountInWords}
              </div>

              {/* Bank Details (dynamic from company bank or omitted if not configured) */}
              {(company?.bankName || company?.accountNo || company?.ifscCode) && (
                <div className="mt-4 pt-3 border-t border-gray-200 text-[11px]">
                  <div className="font-bold text-gray-700 uppercase text-[10px]">Company Bank Remittance Details:</div>
                  <div className="grid grid-cols-2 gap-x-2 gap-y-0.5 mt-1 font-mono text-[11px]">
                    <span className="text-gray-500">Bank Name:</span>
                    <span className="font-semibold text-gray-800">{company?.bankName || '—'}</span>
                    <span className="text-gray-500">Account No:</span>
                    <span className="font-bold text-gray-800">{company?.accountNo || '—'}</span>
                    <span className="text-gray-500">IFSC Code:</span>
                    <span className="font-bold text-gray-800">{company?.ifscCode || '—'}</span>
                  </div>
                </div>
              )}
            </div>

            {/* Calculations Summary */}
            <div className="flex flex-col justify-between pl-4 border-l border-gray-200">
              <div className="space-y-1 text-[11px]">
                <div className="flex justify-between">
                  <span className="text-gray-600">Total Taxable Value:</span>
                  <span className="font-mono">{GstTaxEngine.formatCurrency(totalTaxable)}</span>
                </div>
                {!isNoTax && !isInterState && (
                  <>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Central Tax (CGST):</span>
                      <span className="font-mono text-green-700">+{GstTaxEngine.formatCurrency(totalCgst)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">State Tax (SGST):</span>
                      <span className="font-mono text-green-700">+{GstTaxEngine.formatCurrency(totalSgst)}</span>
                    </div>
                  </>
                )}
                {!isNoTax && isInterState && (
                  <div className="flex justify-between">
                    <span className="text-gray-600">Integrated Tax (IGST):</span>
                    <span className="font-mono text-green-700">+{GstTaxEngine.formatCurrency(totalIgst)}</span>
                  </div>
                )}
                {roundOff !== 0 && (
                  <div className="flex justify-between text-gray-500">
                    <span>Round Off:</span>
                    <span className="font-mono">{roundOff > 0 ? `+${roundOff.toFixed(2)}` : roundOff.toFixed(2)}</span>
                  </div>
                )}
                <div className="flex justify-between pt-1 border-t border-gray-200 text-[13px] font-bold text-[#005fb8]">
                  <span>Invoice Total Value:</span>
                  <span className="font-mono">{GstTaxEngine.formatCurrency(grandTotal)}</span>
                </div>
              </div>

              {/* Declaration */}
              <div className="text-[9px] text-gray-500 mt-2 italic">
                Declaration: We declare that this invoice shows the actual price of the goods described and that all particulars are true and correct.
              </div>
            </div>
          </div>

          {/* Statutory HSN / SAC Summary Table */}
          {!isNoTax && hsnSummary.length > 0 && (
            <div className="border border-gray-300 rounded overflow-hidden mb-3">
              <div className="bg-gray-100 px-3 py-1 text-[10px] font-bold text-gray-700 uppercase tracking-wide border-b border-gray-300">
                HSN / SAC Tax Summary (Rule 46)
              </div>
              <table className="w-full text-left border-collapse text-[10px]">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-200 font-semibold text-gray-700">
                    <th className="py-1 px-3 border-r border-gray-200">HSN/SAC</th>
                    <th className="py-1 px-2 text-right border-r border-gray-200">Taxable Val</th>
                    {!isInterState ? (
                      <>
                        <th className="py-1 px-2 text-right border-r border-gray-200">CGST Amount</th>
                        <th className="py-1 px-2 text-right border-r border-gray-200">SGST Amount</th>
                      </>
                    ) : (
                      <th className="py-1 px-2 text-right border-r border-gray-200">IGST Amount</th>
                    )}
                    <th className="py-1 px-3 text-right">Total Tax Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 font-mono">
                  {hsnSummary.map((h, i) => (
                    <tr key={i} className="hover:bg-gray-50/50">
                      <td className="py-1 px-3 border-r border-gray-200 font-bold">{h.hsnCode}</td>
                      <td className="py-1 px-2 text-right border-r border-gray-200">{h.taxableAmount.toFixed(2)}</td>
                      {!isInterState ? (
                        <>
                          <td className="py-1 px-2 text-right border-r border-gray-200">{h.cgstAmount.toFixed(2)}</td>
                          <td className="py-1 px-2 text-right border-r border-gray-200">{h.sgstAmount.toFixed(2)}</td>
                        </>
                      ) : (
                        <td className="py-1 px-2 text-right border-r border-gray-200">{h.igstAmount.toFixed(2)}</td>
                      )}
                      <td className="py-1 px-3 text-right font-semibold">{h.totalTax.toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Signatures Footer */}
          <div className="grid grid-cols-2 border border-gray-300 rounded p-4 text-[11px]">
            <div className="flex flex-col justify-end">
              <div className="text-gray-400 text-[10px]">Customer's Acceptance Signature</div>
            </div>
            <div className="text-right flex flex-col items-end">
              <div className="font-bold text-gray-800">For {company?.name || 'Company Name'}</div>
              <div className="h-12"></div>
              <div className="border-t border-gray-400 pt-1 w-48 text-center text-[10px] text-gray-600 font-semibold uppercase">
                Authorized Signatory
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default TaxInvoiceModal

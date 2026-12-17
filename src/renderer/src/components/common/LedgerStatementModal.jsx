import React, { useState, useEffect, useCallback } from 'react'
import { getLedgerStatement } from '../../services/ledgerApi'
import { openWhatsAppShare } from '../../utils/whatsappShare'
import { printElementById } from '../../utils/printElement'

const fmtINR = (val) =>
  '₹ ' + (Number(val) || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

const LedgerStatementModal = ({ isOpen, onClose, ledger, companyId }) => {
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [loading, setLoading] = useState(false)
  const [data, setData] = useState(null)
  const [error, setError] = useState('')

  const loadStatement = useCallback(async () => {
    if (!isOpen || !ledger?.id) return
    setLoading(true)
    setError('')
    try {
      const res = await getLedgerStatement(ledger.id, { companyId, from, to })
      setData(res)
    } catch (err) {
      setError(err.message || 'Failed to load account statement.')
    } finally {
      setLoading(false)
    }
  }, [isOpen, ledger?.id, companyId, from, to])

  useEffect(() => {
    loadStatement()
  }, [loadStatement])

  if (!isOpen || !ledger) return null

  const handleWhatsAppShare = () => {
    if (!data) return
    const msg =
      `*Account Statement — ${ledger.name}*\n` +
      `Group: ${ledger.group || '—'}\n` +
      (from || to ? `Period: ${from || 'Start'} to ${to || 'Today'}\n` : '') +
      `----------------------------\n` +
      `Opening Balance: ${fmtINR(data.openingBalance)} ${data.openingBalType}\n` +
      `Total Debit (Dr): ${fmtINR(data.totalDebit)}\n` +
      `Total Credit (Cr): ${fmtINR(data.totalCredit)}\n` +
      `*Closing Balance: ${fmtINR(data.closingBalance)} ${data.closingBalType}*\n` +
      `----------------------------\n` +
      `Generated from GST Desktop`
    openWhatsAppShare({ phone: ledger.mobile || '', message: msg })
  }

  return (
    <div className="fixed inset-0 z-[220] flex items-center justify-center bg-black/50 p-4 print:p-0 print:bg-white">
      <div className="bg-white rounded-lg shadow-2xl w-full max-w-5xl max-h-[92vh] flex flex-col border border-gray-300 print:max-h-none print:shadow-none">
        {/* Header */}
        <div className="px-5 py-3 border-b border-gray-200 flex items-center justify-between bg-gray-50 print:hidden">
          <div>
            <h3 className="text-[15px] font-bold text-[#005fb8]">
              Account Ledger Statement — {ledger.name}
            </h3>
            <p className="text-[11px] text-gray-500">
              Group: {ledger.group} {ledger.gstin ? `| GSTIN: ${ledger.gstin}` : ''}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="date"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
              className="border border-gray-300 rounded px-2 py-1 text-[12px]"
              title="From Date"
            />
            <span className="text-xs text-gray-400">to</span>
            <input
              type="date"
              value={to}
              onChange={(e) => setTo(e.target.value)}
              className="border border-gray-300 rounded px-2 py-1 text-[12px]"
              title="To Date"
            />
            <button
              type="button"
              onClick={handleWhatsAppShare}
              disabled={!data}
              className="px-3 py-1 bg-[#16a34a] text-white text-xs font-semibold rounded hover:bg-[#15803d] disabled:opacity-50 cursor-pointer"
            >
              WhatsApp Share
            </button>
            <button
              type="button"
              onClick={() =>
                printElementById('ledger-statement-printable', {
                  title: `Statement_${ledger.name || 'Ledger'}`,
                  pageSize: 'A4'
                })
              }
              className="px-3 py-1 bg-[#005fb8] text-white text-xs font-semibold rounded hover:bg-[#004a91] cursor-pointer"
            >
              Print
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1 border border-gray-300 text-gray-700 text-xs rounded hover:bg-gray-100 cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>

        {/* Body */}
        <div id="ledger-statement-printable" className="p-5 overflow-y-auto flex-1">
          {loading ? (
            <div className="text-center py-12 text-gray-400 text-sm">Loading account statement...</div>
          ) : error ? (
            <div className="text-center py-12 text-red-500 text-sm">{error}</div>
          ) : data ? (
            <>
              <div className="grid grid-cols-4 gap-3 mb-4 text-[12px]">
                <div className="p-2.5 bg-gray-50 border border-gray-200 rounded">
                  <div className="text-[10px] text-gray-500 uppercase font-semibold">Opening Balance</div>
                  <div className="font-bold text-gray-800 font-mono mt-0.5">
                    {fmtINR(data.openingBalance)} {data.openingBalType}
                  </div>
                </div>
                <div className="p-2.5 bg-blue-50/50 border border-blue-200 rounded">
                  <div className="text-[10px] text-blue-600 uppercase font-semibold">Total Debit (Dr)</div>
                  <div className="font-bold text-blue-800 font-mono mt-0.5">{fmtINR(data.totalDebit)}</div>
                </div>
                <div className="p-2.5 bg-emerald-50/50 border border-emerald-200 rounded">
                  <div className="text-[10px] text-emerald-700 uppercase font-semibold">Total Credit (Cr)</div>
                  <div className="font-bold text-emerald-800 font-mono mt-0.5">{fmtINR(data.totalCredit)}</div>
                </div>
                <div className="p-2.5 bg-amber-50/60 border border-amber-200 rounded">
                  <div className="text-[10px] text-amber-800 uppercase font-semibold">Closing Balance</div>
                  <div className="font-bold text-amber-900 font-mono mt-0.5">
                    {fmtINR(data.closingBalance)} {data.closingBalType}
                  </div>
                </div>
              </div>

              <div className="border border-gray-300 rounded overflow-hidden">
                <table className="w-full text-left border-collapse text-[12px]">
                  <thead>
                    <tr className="bg-gray-100 border-b border-gray-300 text-gray-700 font-semibold">
                      <th className="py-2 px-3 border-r border-gray-200 w-24">Date</th>
                      <th className="py-2 px-3 border-r border-gray-200 w-28">Voucher</th>
                      <th className="py-2 px-3 border-r border-gray-200 w-28">Doc No</th>
                      <th className="py-2 px-3 border-r border-gray-200">Particulars</th>
                      <th className="py-2 px-3 border-r border-gray-200 text-right w-28">Debit (₹)</th>
                      <th className="py-2 px-3 border-r border-gray-200 text-right w-28">Credit (₹)</th>
                      <th className="py-2 px-3 text-right w-36">Balance</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    <tr className="bg-blue-50/30 font-semibold text-gray-700">
                      <td className="py-1.5 px-3 border-r border-gray-200">—</td>
                      <td className="py-1.5 px-3 border-r border-gray-200">Opening</td>
                      <td className="py-1.5 px-3 border-r border-gray-200">—</td>
                      <td className="py-1.5 px-3 border-r border-gray-200">Opening Balance b/f</td>
                      <td className="py-1.5 px-3 border-r border-gray-200 text-right font-mono">
                        {data.openingBalType === 'Dr' ? fmtINR(data.openingBalance) : '—'}
                      </td>
                      <td className="py-1.5 px-3 border-r border-gray-200 text-right font-mono">
                        {data.openingBalType === 'Cr' ? fmtINR(data.openingBalance) : '—'}
                      </td>
                      <td className="py-1.5 px-3 text-right font-mono">
                        {fmtINR(data.openingBalance)} {data.openingBalType}
                      </td>
                    </tr>
                    {data.entries.map((row) => (
                      <tr key={row.id} className="hover:bg-gray-50">
                        <td className="py-1.5 px-3 border-r border-gray-200 font-mono text-gray-600">{row.date || '—'}</td>
                        <td className="py-1.5 px-3 border-r border-gray-200 text-gray-700">{row.transType}</td>
                        <td className="py-1.5 px-3 border-r border-gray-200 font-mono text-[#005fb8]">{row.docNo}</td>
                        <td className="py-1.5 px-3 border-r border-gray-200 font-medium text-gray-800">{row.particulars}</td>
                        <td className="py-1.5 px-3 border-r border-gray-200 text-right font-mono text-blue-700">
                          {row.debit > 0 ? fmtINR(row.debit) : '—'}
                        </td>
                        <td className="py-1.5 px-3 border-r border-gray-200 text-right font-mono text-emerald-700">
                          {row.credit > 0 ? fmtINR(row.credit) : '—'}
                        </td>
                        <td className="py-1.5 px-3 text-right font-mono font-semibold">
                          {fmtINR(row.runningBal)} <span className="text-[10px] text-gray-500">{row.runningBalType}</span>
                        </td>
                      </tr>
                    ))}
                    {data.entries.length === 0 && (
                      <tr>
                        <td colSpan={7} className="py-8 text-center text-gray-400">
                          No transactions in this period.
                        </td>
                      </tr>
                    )}
                  </tbody>
                  <tfoot>
                    <tr className="bg-gray-100 border-t border-gray-300 font-bold text-gray-900">
                      <td colSpan={4} className="py-2 px-3 text-right border-r border-gray-200 uppercase text-[11px]">
                        Closing Balance c/f:
                      </td>
                      <td className="py-2 px-3 text-right font-mono border-r border-gray-200">{fmtINR(data.totalDebit)}</td>
                      <td className="py-2 px-3 text-right font-mono border-r border-gray-200">{fmtINR(data.totalCredit)}</td>
                      <td className="py-2 px-3 text-right font-mono text-[#005fb8]">
                        {fmtINR(data.closingBalance)} {data.closingBalType}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </>
          ) : null}
        </div>
      </div>
    </div>
  )
}

export default LedgerStatementModal

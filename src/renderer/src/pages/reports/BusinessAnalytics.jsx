import React, { useState, useEffect, useCallback } from 'react'
import { useCompanyStore } from '../../store/companyStore'
import { getBusinessAnalytics } from '../../services/analyticsApi'
import LedgerStatementModal from '../../components/common/LedgerStatementModal'

const fmtINR = (val) =>
  '₹ ' + (Number(val) || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

const BusinessAnalytics = () => {
  const { currentCompany } = useCompanyStore()
  const companyId = currentCompany?.id

  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [activeTab, setActiveTab] = useState('advisor') // 'advisor' | 'items' | 'parties'
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [data, setData] = useState(null)
  const [statementLedger, setStatementLedger] = useState(null)

  const loadAnalytics = useCallback(async () => {
    if (!companyId) return
    setLoading(true)
    setError('')
    try {
      const res = await getBusinessAnalytics(companyId, { from, to })
      setData(res)
    } catch (err) {
      setError(err.message || 'Failed to load analytics.')
    } finally {
      setLoading(false)
    }
  }, [companyId, from, to])

  useEffect(() => {
    loadAnalytics()
  }, [loadAnalytics])

  if (!companyId) {
    return (
      <div className="flex items-center justify-center h-full text-gray-400 text-sm">
        Please select a company first.
      </div>
    )
  }

  const k = data?.kpis || {}

  return (
    <div className="flex-1 overflow-auto bg-[#f3f4f6] p-5">
      <div className="max-w-7xl mx-auto flex flex-col gap-4">
        {/* Header & Date Filter */}
        <div className="bg-white border border-gray-200 rounded-md px-4 py-3 flex flex-wrap items-center justify-between gap-3 shadow-xs">
          <div>
            <h2 className="text-[17px] font-bold text-[#005fb8]">
              Business Analytics & CA Financial Advisor
            </h2>
            <p className="text-[11px] text-gray-500">
              Live Party, Item, Price, Profit & GST Compliance Insights — {currentCompany?.name}
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <input
              type="date"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
              className="border border-gray-300 rounded px-2 py-1 text-xs"
            />
            <span className="text-gray-400">to</span>
            <input
              type="date"
              value={to}
              onChange={(e) => setTo(e.target.value)}
              className="border border-gray-300 rounded px-2 py-1 text-xs"
            />
            <button
              type="button"
              onClick={loadAnalytics}
              className="px-3 py-1 bg-[#005fb8] text-white font-semibold rounded hover:bg-[#004a91] cursor-pointer"
            >
              Refresh
            </button>
          </div>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-2.5 rounded text-xs">
            {error}
          </div>
        )}

        {/* KPI Strip */}
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
          <div className="bg-white border border-gray-200 rounded-md p-3">
            <div className="text-[10px] font-bold text-gray-400 uppercase">Net Sales</div>
            <div className="text-[15px] font-extrabold text-[#005fb8] font-mono mt-1">{fmtINR(k.netSales)}</div>
          </div>
          <div className="bg-white border border-gray-200 rounded-md p-3">
            <div className="text-[10px] font-bold text-gray-400 uppercase">Net Purchases</div>
            <div className="text-[15px] font-extrabold text-gray-800 font-mono mt-1">{fmtINR(k.netPurchases)}</div>
          </div>
          <div className="bg-white border border-gray-200 rounded-md p-3">
            <div className="text-[10px] font-bold text-gray-400 uppercase">Gross Profit ({k.grossMarginPct || 0}%)</div>
            <div className={`text-[15px] font-extrabold font-mono mt-1 ${(k.grossProfit || 0) >= 0 ? 'text-emerald-700' : 'text-red-600'}`}>
              {fmtINR(k.grossProfit)}
            </div>
          </div>
          <div className="bg-white border border-gray-200 rounded-md p-3">
            <div className="text-[10px] font-bold text-gray-400 uppercase">Net Profit (After Exp)</div>
            <div className={`text-[15px] font-extrabold font-mono mt-1 ${(k.netProfit || 0) >= 0 ? 'text-emerald-700' : 'text-red-600'}`}>
              {fmtINR(k.netProfit)}
            </div>
          </div>
          <div className="bg-white border border-gray-200 rounded-md p-3">
            <div className="text-[10px] font-bold text-gray-400 uppercase">Receivables (Debtors)</div>
            <div className="text-[15px] font-extrabold text-blue-700 font-mono mt-1">{fmtINR(k.totalReceivables)}</div>
          </div>
          <div className="bg-white border border-gray-200 rounded-md p-3">
            <div className="text-[10px] font-bold text-gray-400 uppercase">Payables (Creditors)</div>
            <div className="text-[15px] font-extrabold text-amber-700 font-mono mt-1">{fmtINR(k.totalPayables)}</div>
          </div>
        </div>

        {/* Sub-Navigation Tabs */}
        <div className="flex gap-2 border-b border-gray-200 pb-2">
          {[
            { id: 'advisor', label: `CA Financial Advisor (${data?.recommendations?.length || 0})` },
            { id: 'items', label: `Item Sales, Price & Profit (${data?.itemAnalytics?.length || 0})` },
            { id: 'parties', label: `Party-Wise Ledger & Profit (${data?.partyAnalytics?.length || 0})` },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded border cursor-pointer transition-colors ${
                activeTab === t.id
                  ? 'bg-[#005fb8] text-white border-[#005fb8]'
                  : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="bg-white border border-gray-200 rounded-md p-10 text-center text-gray-400 text-sm">
            Calculating analytics...
          </div>
        ) : (
          <>
            {/* TAB 1: CA Financial Advisor */}
            {activeTab === 'advisor' && (
              <div className="flex flex-col gap-3">
                {(data?.recommendations || []).map((rec, idx) => {
                  const badgeCls =
                    rec.severity === 'HIGH'
                      ? 'bg-red-100 text-red-700 border-red-200'
                      : rec.severity === 'MEDIUM'
                      ? 'bg-amber-100 text-amber-800 border-amber-200'
                      : 'bg-blue-100 text-blue-800 border-blue-200'
                  return (
                    <div key={idx} className="bg-white border border-gray-200 rounded-md p-4 flex items-start justify-between gap-4 shadow-xs">
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <span className={`px-2 py-0.5 text-[10px] font-bold uppercase rounded border ${badgeCls}`}>
                            {rec.severity}
                          </span>
                          <span className="text-[11px] font-semibold text-gray-500 uppercase tracking-wide">
                            {rec.category}
                          </span>
                        </div>
                        <div className="text-[14px] font-bold text-gray-900">{rec.title}</div>
                        <p className="text-[12px] text-gray-600 mt-1">{rec.detail}</p>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}

            {/* TAB 2: Item-Wise Sales, Price & Profit */}
            {activeTab === 'items' && (
              <div className="bg-white border border-gray-200 rounded-md overflow-hidden">
                <table className="w-full text-left border-collapse text-[12px]">
                  <thead>
                    <tr className="bg-gray-100 border-b border-gray-200 text-gray-700 font-semibold">
                      <th className="py-2 px-3 border-r border-gray-200">Item Name</th>
                      <th className="py-2 px-3 border-r border-gray-200 w-24">HSN</th>
                      <th className="py-2 px-3 border-r border-gray-200 text-right w-20">Qty Sold</th>
                      <th className="py-2 px-3 border-r border-gray-200 text-right w-28">Avg Sell Price</th>
                      <th className="py-2 px-3 border-r border-gray-200 text-right w-28">Avg Cost Price</th>
                      <th className="py-2 px-3 border-r border-gray-200 text-right w-32">Sales Revenue</th>
                      <th className="py-2 px-3 border-r border-gray-200 text-right w-32">Gross Profit</th>
                      <th className="py-2 px-3 text-right w-24">Margin %</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {(data?.itemAnalytics || []).map((it, idx) => (
                      <tr key={idx} className="hover:bg-blue-50/40">
                        <td className="py-2 px-3 border-r border-gray-100 font-semibold text-[#005fb8]">{it.itemName}</td>
                        <td className="py-2 px-3 border-r border-gray-100 font-mono text-gray-600">{it.hsn || '—'}</td>
                        <td className="py-2 px-3 border-r border-gray-100 text-right font-mono">{it.qtySold}</td>
                        <td className="py-2 px-3 border-r border-gray-100 text-right font-mono">{fmtINR(it.avgSellPrice)}</td>
                        <td className="py-2 px-3 border-r border-gray-100 text-right font-mono text-gray-600">{fmtINR(it.avgCostPrice)}</td>
                        <td className="py-2 px-3 border-r border-gray-100 text-right font-mono font-semibold">{fmtINR(it.revenue)}</td>
                        <td className={`py-2 px-3 border-r border-gray-100 text-right font-mono font-bold ${it.grossProfit >= 0 ? 'text-emerald-700' : 'text-red-600'}`}>
                          {fmtINR(it.grossProfit)}
                        </td>
                        <td className={`py-2 px-3 text-right font-mono font-semibold ${it.marginPct >= 5 ? 'text-emerald-700' : 'text-red-600'}`}>
                          {it.marginPct}%
                        </td>
                      </tr>
                    ))}
                    {(data?.itemAnalytics || []).length === 0 && (
                      <tr>
                        <td colSpan={8} className="py-8 text-center text-gray-400">
                          No sales item data in this period.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}

            {/* TAB 3: Party-Wise Sales, Purchase, Balance & Profit */}
            {activeTab === 'parties' && (
              <div className="bg-white border border-gray-200 rounded-md overflow-hidden">
                <table className="w-full text-left border-collapse text-[12px]">
                  <thead>
                    <tr className="bg-gray-100 border-b border-gray-200 text-gray-700 font-semibold">
                      <th className="py-2 px-3 border-r border-gray-200">Party Name</th>
                      <th className="py-2 px-3 border-r border-gray-200">Group</th>
                      <th className="py-2 px-3 border-r border-gray-200 text-right">Sales</th>
                      <th className="py-2 px-3 border-r border-gray-200 text-right">Purchases</th>
                      <th className="py-2 px-3 border-r border-gray-200 text-right">Est. Profit</th>
                      <th className="py-2 px-3 border-r border-gray-200 text-right">Closing Balance</th>
                      <th className="py-2 px-3 text-center w-28">Account Ledger</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {(data?.partyAnalytics || []).map((p) => (
                      <tr key={p.ledgerId} className="hover:bg-blue-50/40">
                        <td className="py-2 px-3 border-r border-gray-100 font-semibold text-gray-900">{p.name}</td>
                        <td className="py-2 px-3 border-r border-gray-100 text-gray-600">{p.group}</td>
                        <td className="py-2 px-3 border-r border-gray-100 text-right font-mono">{fmtINR(p.salesTotal)}</td>
                        <td className="py-2 px-3 border-r border-gray-100 text-right font-mono">{fmtINR(p.purchaseTotal)}</td>
                        <td className={`py-2 px-3 border-r border-gray-100 text-right font-mono font-semibold ${p.estimatedProfit >= 0 ? 'text-emerald-700' : 'text-red-600'}`}>
                          {fmtINR(p.estimatedProfit)}
                        </td>
                        <td className="py-2 px-3 border-r border-gray-100 text-right font-mono font-bold">
                          {fmtINR(p.closingBal)}{' '}
                          <span className={`text-[10px] ${p.closingBalType === 'Dr' ? 'text-blue-700' : 'text-emerald-700'}`}>
                            {p.closingBalType}
                          </span>
                        </td>
                        <td className="py-2 px-3 text-center">
                          <button
                            type="button"
                            onClick={() => setStatementLedger({ id: p.ledgerId, name: p.name, group: p.group, gstin: p.gstin })}
                            className="px-2.5 py-1 bg-blue-50 text-[#005fb8] border border-blue-200 rounded text-[11px] font-semibold hover:bg-blue-100 cursor-pointer"
                          >
                            Statement
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </div>

      <LedgerStatementModal
        isOpen={!!statementLedger}
        onClose={() => setStatementLedger(null)}
        ledger={statementLedger}
        companyId={companyId}
      />
    </div>
  )
}

export default BusinessAnalytics

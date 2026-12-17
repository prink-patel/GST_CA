// src/renderer/src/pages/settings/Settings.jsx

import React, { useEffect, useState } from 'react'
import { useSettingsStore } from '../../store/settingsStore'
import { useCompanyStore } from '../../store/companyStore'

const SectionTable = ({ title, color = '#005fb8', children }) => (
  <div className="bg-white border border-gray-200 rounded-md overflow-hidden shadow-xs mb-5">
    <div
      className="px-4 py-2.5 border-b border-gray-200 flex items-center justify-between"
      style={{ backgroundColor: '#f8fafc', borderLeft: `4px solid ${color}` }}
    >
      <h3 className="text-[13px] font-bold uppercase tracking-wide" style={{ color }}>
        {title}
      </h3>
    </div>
    <table className="w-full border-collapse text-left">
      <thead>
        <tr className="bg-gray-50 border-b border-gray-200 text-[11px] font-semibold text-gray-500 uppercase">
          <th className="py-2 px-4 w-[32%]">Parameter</th>
          <th className="py-2 px-4 w-[38%]">Description</th>
          <th className="py-2 px-4 w-[30%] text-right">Value / Control</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-gray-100 text-[13px]">{children}</tbody>
    </table>
  </div>
)

const ToggleRow = ({ label, configKey, description, config, toggle, companyId }) => (
  <tr className="hover:bg-blue-50/40 transition-colors">
    <td className="py-2.5 px-4 font-medium text-gray-800">{label}</td>
    <td className="py-2.5 px-4 text-[12px] text-gray-500">{description}</td>
    <td className="py-2.5 px-4 text-right">
      <label className="inline-flex items-center gap-2 cursor-pointer">
        <span className={`text-[11px] font-semibold ${config[configKey] ? 'text-[#005fb8]' : 'text-gray-400'}`}>
          {config[configKey] ? 'Enabled' : 'Disabled'}
        </span>
        <input
          type="checkbox"
          className="w-4 h-4 cursor-pointer accent-[#005fb8]"
          checked={!!config[configKey]}
          onChange={() => toggle(configKey, companyId)}
        />
      </label>
    </td>
  </tr>
)

const TextInputRow = ({ label, configKey, placeholder, description, config, setConfig, companyId }) => (
  <tr className="hover:bg-blue-50/40 transition-colors">
    <td className="py-2.5 px-4 font-medium text-gray-800">{label}</td>
    <td className="py-2.5 px-4 text-[12px] text-gray-500">{description}</td>
    <td className="py-2.5 px-4 text-right">
      <input
        type="text"
        className="w-32 border border-gray-300 rounded px-2 py-1 text-[13px] outline-none focus:border-[#005fb8] text-right font-mono font-bold bg-white"
        value={config[configKey] || ''}
        placeholder={placeholder}
        onChange={(e) => setConfig(configKey, e.target.value, companyId)}
      />
    </td>
  </tr>
)

const PrefixRow = ({
  label,
  defaultKey,
  listKey,
  description,
  config,
  setConfig,
  companyId,
}) => {
  const [newPrefix, setNewPrefix] = useState('')
  const rawList = config[listKey]
  const currentDefault = config[defaultKey] || ''
  const list = Array.from(
    new Set(
      [
        currentDefault,
        ...(Array.isArray(rawList)
          ? rawList
          : typeof rawList === 'string'
          ? rawList.split(',').map((s) => s.trim()).filter(Boolean)
          : []),
      ].filter(Boolean)
    )
  )

  const addPrefix = () => {
    const cleaned = newPrefix.trim().toUpperCase()
    if (!cleaned || cleaned.length > 10) return
    if (!list.includes(cleaned)) {
      setConfig(listKey, [...list, cleaned], companyId)
    }
    setNewPrefix('')
  }

  const removePrefix = (p) => {
    if (list.length <= 1) return
    const next = list.filter((x) => x !== p)
    setConfig(listKey, next, companyId)
    if (currentDefault === p) {
      setConfig(defaultKey, next[0], companyId)
    }
  }

  return (
    <tr className="hover:bg-blue-50/40 transition-colors align-top">
      <td className="py-2.5 px-4 font-medium text-gray-800">{label}</td>
      <td className="py-2.5 px-4 text-[12px] text-gray-500">
        <div>{description}</div>
        <div className="flex flex-wrap items-center gap-1 mt-1.5">
          {list.map((p) => (
            <span
              key={p}
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-mono font-semibold border ${
                p === currentDefault
                  ? 'bg-blue-50 text-[#005fb8] border-blue-300'
                  : 'bg-white text-gray-700 border-gray-300'
              }`}
            >
              <button
                type="button"
                onClick={() => setConfig(defaultKey, p, companyId)}
                title="Set as default prefix"
                className="cursor-pointer"
              >
                {p}
              </button>
              {list.length > 1 && (
                <button
                  type="button"
                  onClick={() => removePrefix(p)}
                  title="Remove prefix"
                  className="text-gray-400 hover:text-red-600 ml-0.5 font-bold cursor-pointer"
                >
                  ×
                </button>
              )}
            </span>
          ))}
        </div>
      </td>
      <td className="py-2.5 px-4 text-right">
        <div className="inline-flex flex-col items-end gap-1.5">
          <div className="inline-flex items-center gap-1.5">
            <span className="text-[11px] text-gray-500">Default:</span>
            <select
              className="border border-gray-300 rounded px-2 py-1 text-[12px] font-mono font-bold text-[#005fb8] bg-white outline-none focus:border-[#005fb8]"
              value={currentDefault}
              onChange={(e) => setConfig(defaultKey, e.target.value, companyId)}
            >
              {list.map((p) => (
                <option key={p} value={p}>{p}</option>
              ))}
            </select>
          </div>
          <div className="inline-flex items-center gap-1">
            <input
              type="text"
              maxLength={10}
              className="w-24 border border-gray-300 rounded px-2 py-0.5 text-[12px] font-mono outline-none focus:border-[#005fb8] bg-white"
              placeholder="e.g. GST/"
              value={newPrefix}
              onChange={(e) => setNewPrefix(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault()
                  addPrefix()
                }
              }}
            />
            <button
              type="button"
              onClick={addPrefix}
              className="px-2 py-0.5 bg-[#005fb8] text-white text-[11px] font-semibold rounded hover:bg-[#004a91] cursor-pointer"
            >
              + Add
            </button>
          </div>
        </div>
      </td>
    </tr>
  )
}

const Settings = () => {
  const { currentCompany } = useCompanyStore()
  const companyId = currentCompany?.id
  const { config, toggle, setConfig, loadFromApi, saveToApi } = useSettingsStore()

  useEffect(() => {
    if (companyId) loadFromApi(companyId)
  }, [companyId, loadFromApi])

  const handleManualSave = async () => {
    if (!companyId) return
    await saveToApi(companyId)
    import('react-toastify').then(({ toast }) => toast.success('Settings saved successfully.'))
  }

  return (
    <div className="flex-1 overflow-auto p-6 bg-gray-100">
      <div className="max-w-5xl mx-auto">
        <div className="flex justify-between items-center mb-5 bg-white px-4 py-3 rounded-md border border-gray-200 shadow-xs">
          <div>
            <h2 className="text-[18px] font-bold text-[#005fb8]">Application Settings</h2>
            <p className="text-[12px] text-gray-500">
              {currentCompany ? `Company: ${currentCompany.name}` : 'Select a company to configure preferences'}
            </p>
          </div>
          <button
            onClick={handleManualSave}
            className="px-4 py-2 bg-[#005fb8] text-white text-xs font-semibold rounded hover:bg-[#004f9e] transition shadow-sm flex items-center gap-1.5 cursor-pointer"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
            </svg>
            Save Settings
          </button>
        </div>

        <SectionTable title="Purchase Entry" color="#005fb8">
          <ToggleRow label="Show SKU Column" configKey="showSku" description="Display Item Code/SKU column in purchase grid" config={config} toggle={toggle} companyId={companyId} />
          <ToggleRow label="Show Batch Column" configKey="showBatch" description="Enable batch tracking in purchase entries" config={config} toggle={toggle} companyId={companyId} />
          <ToggleRow label="Show Expiry Column" configKey="showExpiry" description="Enable expiry date tracking" config={config} toggle={toggle} companyId={companyId} />
          <ToggleRow label="Show Remark Column" configKey="showRemark" description="Per-item remark field" config={config} toggle={toggle} companyId={companyId} />
          <ToggleRow label="Allow Negative Stock" configKey="allowNegativeStock" description="Allow items to go below zero stock" config={config} toggle={toggle} companyId={companyId} />
          <ToggleRow label="Negative Stock Warning" configKey="negativeStockWarning" description="Show warning when stock goes negative" config={config} toggle={toggle} companyId={companyId} />
          <ToggleRow label="Merge Similar Items" configKey="mergeSimilarItems" description="Auto-merge duplicate items in grid" config={config} toggle={toggle} companyId={companyId} />
          <ToggleRow label="Auto-Open Item Details" configKey="autoOpenItemDetails" description="Open batch/expiry modal on item select" config={config} toggle={toggle} companyId={companyId} />
          <PrefixRow label="Inward Prefix Series" defaultKey="inwardPrefix" listKey="inwardPrefixes" description="Dynamic prefixes available in Purchase Entry" config={config} setConfig={setConfig} companyId={companyId} />
          <TextInputRow label="Inward Start Sequence" configKey="inwardStartSeq" placeholder="1001" description="Starting sequence number for new inward entries" config={config} setConfig={setConfig} companyId={companyId} />
        </SectionTable>

        <SectionTable title="Purchase Return / Debit Note" color="#dc2626">
          <ToggleRow label="Show SKU Column" configKey="showReturnSku" description="Display Item Code/SKU in return grid" config={config} toggle={toggle} companyId={companyId} />
          <ToggleRow label="Show Batch Column" configKey="showReturnBatch" description="Batch tracking in return entries" config={config} toggle={toggle} companyId={companyId} />
          <ToggleRow label="Show Expiry Column" configKey="showReturnExpiry" description="Expiry date in return entries" config={config} toggle={toggle} companyId={companyId} />
          <ToggleRow label="Show Remark Column" configKey="showReturnRemark" description="Per-item remark in returns" config={config} toggle={toggle} companyId={companyId} />
          <PrefixRow label="Debit Note Prefix Series" defaultKey="debitNotePrefix" listKey="debitNotePrefixes" description="Dynamic prefixes available in Purchase Return" config={config} setConfig={setConfig} companyId={companyId} />
        </SectionTable>

        <SectionTable title="Sales Entry" color="#16a34a">
          <ToggleRow label="Show SKU Column" configKey="showSalesSku" description="Display Item Code/SKU in sales grid" config={config} toggle={toggle} companyId={companyId} />
          <ToggleRow label="Show Batch Column" configKey="showSalesBatch" description="Batch tracking in sales entries" config={config} toggle={toggle} companyId={companyId} />
          <ToggleRow label="Show Expiry Column" configKey="showSalesExpiry" description="Expiry date in sales entries" config={config} toggle={toggle} companyId={companyId} />
          <ToggleRow label="Show Remark Column" configKey="showSalesRemark" description="Per-item remark in sales" config={config} toggle={toggle} companyId={companyId} />
          <ToggleRow label="Merge Similar Items" configKey="mergeSalesSimilarItems" description="Auto-merge duplicate items" config={config} toggle={toggle} companyId={companyId} />
          <ToggleRow label="Auto-Open Item Details" configKey="autoOpenSalesItemDetails" description="Open batch/expiry modal on item select" config={config} toggle={toggle} companyId={companyId} />
          <ToggleRow label="Allow Negative Stock" configKey="allowSalesNegativeStock" description="Allow sales when stock is zero" config={config} toggle={toggle} companyId={companyId} />
          <ToggleRow label="Negative Stock Warning" configKey="showSalesNegativeStockWarning" description="Show warning for low stock" config={config} toggle={toggle} companyId={companyId} />
          <PrefixRow label="Invoice Prefix Series" defaultKey="salesInvoicePrefix" listKey="salesInvoicePrefixes" description="Dynamic prefixes available in Sales Entry" config={config} setConfig={setConfig} companyId={companyId} />
          <TextInputRow label="Invoice Start Sequence" configKey="salesInvoiceStartSeq" placeholder="10001" description="Starting invoice number" config={config} setConfig={setConfig} companyId={companyId} />
        </SectionTable>

        <SectionTable title="Sales Return / Credit Note" color="#ea580c">
          <ToggleRow label="Show SKU Column" configKey="showSalesReturnSku" description="Display Item Code/SKU in sales return grid" config={config} toggle={toggle} companyId={companyId} />
          <ToggleRow label="Show Batch Column" configKey="showSalesReturnBatch" description="Batch tracking in sales return entries" config={config} toggle={toggle} companyId={companyId} />
          <ToggleRow label="Show Expiry Column" configKey="showSalesReturnExpiry" description="Expiry date in sales return entries" config={config} toggle={toggle} companyId={companyId} />
          <ToggleRow label="Show Remark Column" configKey="showSalesReturnRemark" description="Per-item remark in sales returns" config={config} toggle={toggle} companyId={companyId} />
          <PrefixRow label="Credit Note Prefix Series" defaultKey="creditNotePrefix" listKey="creditNotePrefixes" description="Dynamic prefixes available in Sales Return" config={config} setConfig={setConfig} companyId={companyId} />
          <TextInputRow label="Credit Note Start Sequence" configKey="creditNoteStartSeq" placeholder="1001" description="Starting credit note sequence" config={config} setConfig={setConfig} companyId={companyId} />
        </SectionTable>

        <SectionTable title="Receipt & Payment Vouchers" color="#059669">
          <PrefixRow label="Receipt Prefix Series" defaultKey="receiptVoucherPrefix" listKey="receiptVoucherPrefixes" description="Dynamic prefixes available in Receipt Vouchers" config={config} setConfig={setConfig} companyId={companyId} />
          <TextInputRow label="Receipt Start Sequence" configKey="receiptVoucherStartSeq" placeholder="26001" description="Starting receipt voucher sequence" config={config} setConfig={setConfig} companyId={companyId} />
          <PrefixRow label="Payment Prefix Series" defaultKey="paymentVoucherPrefix" listKey="paymentVoucherPrefixes" description="Dynamic prefixes available in Payment Vouchers" config={config} setConfig={setConfig} companyId={companyId} />
          <TextInputRow label="Payment Start Sequence" configKey="paymentVoucherStartSeq" placeholder="27001" description="Starting payment voucher sequence" config={config} setConfig={setConfig} companyId={companyId} />
        </SectionTable>

        <SectionTable title="Item Master & Variants" color="#7c3aed">
          <ToggleRow
            label="Enable Item Display Naming & Series Mode"
            configKey="enableItemDisplayAndSeries"
            description="ON: Show Item Display & Naming Settings in Item Groups and Series-wise multi-item price/stock entry in Item Master. OFF: Standard single-item mode."
            config={config}
            toggle={toggle}
            companyId={companyId}
          />
        </SectionTable>
      </div>
    </div>
  )
}

export default Settings

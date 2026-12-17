import React, { useState, useEffect, useRef, useCallback, useMemo, forwardRef, useImperativeHandle } from 'react'
import { useSettingsStore } from '../../store/settingsStore'
import { useCompanyStore } from '../../store/companyStore'
import { getItems } from '../../services/itemApi'
import DynamicItemPicker from '../../components/common/DynamicItemPicker'
import { getLedgers } from '../../services/ledgerApi'
import {
  createSale,
  updateSale,
  getNextInvoiceNo,
  checkInvoiceNoExists,
} from '../../services/salesApi'
import { toast, ToastContainer } from 'react-toastify'
import 'react-toastify/dist/ReactToastify.css'
import QuickPartyDrawer from '../../components/common/QuickPartyDrawer'

// ── Constants ─────────────────────────────────────────────────────────────────

const TAX_OPTIONS         = [0, 5, 12, 18, 28]
const INVOICE_PREFIXES    = ['SAL-', 'TAX-', 'INV-', 'SRV-']

const STATE_OPTIONS = [
  { value: '01', label: 'Jammu & Kashmir' },
  { value: '02', label: 'Himachal Pradesh' },
  { value: '03', label: 'Punjab' },
  { value: '04', label: 'Chandigarh' },
  { value: '05', label: 'Uttarakhand' },
  { value: '06', label: 'Haryana' },
  { value: '07', label: 'Delhi' },
  { value: '08', label: 'Rajasthan' },
  { value: '09', label: 'Uttar Pradesh' },
  { value: '10', label: 'Bihar' },
  { value: '11', label: 'Sikkim' },
  { value: '12', label: 'Arunachal Pradesh' },
  { value: '13', label: 'Nagaland' },
  { value: '14', label: 'Manipur' },
  { value: '15', label: 'Mizoram' },
  { value: '16', label: 'Tripura' },
  { value: '17', label: 'Meghalaya' },
  { value: '18', label: 'Assam' },
  { value: '19', label: 'West Bengal' },
  { value: '20', label: 'Jharkhand' },
  { value: '21', label: 'Odisha' },
  { value: '22', label: 'Chhattisgarh' },
  { value: '23', label: 'Madhya Pradesh' },
  { value: '24', label: 'Gujarat' },
  { value: '26', label: 'Dadra & Nagar Haveli and Daman & Diu' },
  { value: '27', label: 'Maharashtra' },
  { value: '29', label: 'Karnataka' },
  { value: '30', label: 'Goa' },
  { value: '31', label: 'Lakshadweep' },
  { value: '32', label: 'Kerala' },
  { value: '33', label: 'Tamil Nadu' },
  { value: '34', label: 'Puducherry' },
  { value: '35', label: 'Andaman & Nicobar Islands' },
  { value: '36', label: 'Telangana' },
  { value: '37', label: 'Andhra Pradesh' },
  { value: '38', label: 'Ladakh' },
]

// ── Helpers ───────────────────────────────────────────────────────────────────

const emptyRow = () => ({
  id: Math.random(),
  itemId: null,
  sku: '', name: '', unit: 'NOS', qty: '1', rate: '0.00',
  tax: '0', taxAmt: '0.00', total: '0.00',
  batch: '', expiry: '', remark: '',
  currentStock: null,
})

// ── Helper: Extract state name from code ──────────────────────────────────────
const getStateNameFromCode = (stateValue) => {
  if (!stateValue) return ''
  
  // Extract code part (e.g., "07" from "07-Delhi" or just "07")
  const codePart = stateValue.split('-')[0].trim()
  
  // Find matching state in STATE_OPTIONS
  const stateOption = STATE_OPTIONS.find(s => s.value === codePart)
  
  // Return label if found, otherwise return original value
  return stateOption ? stateOption.label : stateValue
}

// ── Style tokens ──────────────────────────────────────────────────────────────

const fc    = 'w-full border border-[#ccc] rounded-[3px] px-2 text-[13px] outline-none bg-white h-[26px] focus:border-[#005fb8] focus:shadow-[0_0_0_1px_rgba(0,95,184,0.2)] transition-colors'
const fcRo  = 'w-full border border-[#ddd] rounded-[3px] px-2 text-[13px] outline-none bg-[#f5f5f5] text-[#888] h-[26px] cursor-default'
const fcErr = 'w-full border border-red-400 rounded-[3px] px-2 text-[13px] outline-none bg-white h-[26px] focus:border-red-500 focus:shadow-[0_0_0_1px_rgba(239,68,68,0.2)] transition-colors'
const lbl   = 'block text-[11px] text-[#555] mb-0.5 font-semibold'
const gi    = 'w-full border border-transparent bg-transparent px-1 text-[12px] h-[22px] outline-none rounded-[2px] transition-all focus:border-[#005fb8] focus:bg-white focus:shadow-[0_0_0_1px_rgba(0,95,184,0.2)]'
const btn   = 'px-3.5 py-1 text-xs rounded-[3px] cursor-pointer font-medium inline-flex items-center gap-1.5 transition-all h-[28px] border'
const btnP  = `${btn} bg-[#005fb8] text-white hover:bg-[#004a91] border-transparent`
const btnD  = `${btn} bg-white text-[#333] border-[#ccc] hover:bg-[#f0f0f0]`
const btnI  = 'p-1 rounded-[3px] cursor-pointer inline-flex items-center justify-center text-[#666] hover:bg-[#e5e5e5] hover:text-[#005fb8] border-none bg-transparent transition-colors'

// ── Error message ─────────────────────────────────────────────────────────────
const ErrMsg = ({ msg }) =>
  msg ? <p className="text-[10px] text-red-500 mt-0.5 font-medium">{msg}</p> : null

// ── Combo ─────────────────────────────────────────────────────────────────────

const Combo = forwardRef(({
  label, accentLabel, placeholder, value, onChange,
  options, renderOption, onSelect, disabled = false, error = false,
  onBlur, onEnterMoveNext, onAddNew, addNewLabel = '+ Add New Party',
}, ref) => {
  const [open, setOpen]               = useState(false)
  const [search, setSearch]           = useState(value)
  const [highlightIdx, setHighlightIdx] = useState(-1)
  const wrapRef   = useRef(null)
  const inputRef  = useRef(null)

  useImperativeHandle(ref, () => ({
    focus: () => inputRef.current?.focus(),
    get inputElement() { return inputRef.current },
  }))

  useEffect(() => { setSearch(value) }, [value])

  useEffect(() => {
    const h = (e) => { if (!wrapRef.current?.contains(e.target)) setOpen(false) }
    document.addEventListener('mousedown', h)
    return () => document.removeEventListener('mousedown', h)
  }, [])

  const getLabel = (o) => {
    if (!o) return ''
    if (typeof o === 'string') return o
    if (o.displayName) return o.displayName
    if (o.name && o.group) return `${o.name} (${o.group})`
    return o.label || o.value || o.name || ''
  }

  const filtered = options.filter((o) => {
    const text = getLabel(o)
    const nameOnly = typeof o === 'object' && o.name ? o.name : ''
    const q = (search || '').toLowerCase()
    return text.toLowerCase().includes(q) || nameOnly.toLowerCase().includes(q)
  })

  useEffect(() => { setHighlightIdx(-1) }, [filtered.length])

  const baseClass = error ? `${fcErr} pr-6` : disabled ? `${fcRo} pr-6` : `${fc} pr-6`

  const handleKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      if (!open) { setOpen(true); setHighlightIdx(0); return }
      setHighlightIdx((prev) => Math.min(prev + 1, filtered.length - 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setHighlightIdx((prev) => Math.max(prev - 1, 0))
    } else if (e.key === 'Enter') {
      e.preventDefault()
      if (open && highlightIdx >= 0 && filtered[highlightIdx]) {
        const o = filtered[highlightIdx]
        onSelect(o)
        setSearch(renderOption ? renderOption(o) : getLabel(o))
        setOpen(false)
        setHighlightIdx(-1)
        setTimeout(() => onEnterMoveNext?.(), 50)
      } else if (open && filtered.length === 1) {
        const o = filtered[0]
        onSelect(o)
        setSearch(renderOption ? renderOption(o) : getLabel(o))
        setOpen(false)
        setHighlightIdx(-1)
        setTimeout(() => onEnterMoveNext?.(), 50)
      } else if (!open) {
        onEnterMoveNext?.()
      }
    } else if (e.key === 'Tab') {
      if (open && highlightIdx >= 0 && filtered[highlightIdx]) {
        const o = filtered[highlightIdx]
        onSelect(o)
        setSearch(renderOption ? renderOption(o) : getLabel(o))
      } else if (open && filtered.length === 1) {
        const o = filtered[0]
        onSelect(o)
        setSearch(renderOption ? renderOption(o) : getLabel(o))
      }
      setOpen(false)
      setHighlightIdx(-1)
    } else if (e.key === 'Escape') {
      setOpen(false)
    }
  }

  const handleBlur = () => {
    setTimeout(() => {
      if (!wrapRef.current?.contains(document.activeElement)) onBlur?.()
    }, 150)
  }

  return (
    <div ref={wrapRef} className="relative w-full">
      {label && (
        <label className={`${lbl} ${accentLabel ? (error ? 'text-red-500' : 'text-[#005fb8]') : (error ? 'text-red-500' : '')}`}>{label}</label>
      )}
      <div className="relative">
        <input
          ref={inputRef}
          type="text"
          className={baseClass}
          placeholder={placeholder}
          value={search}
          readOnly={disabled}
          onChange={(e) => {
            if (disabled) return
            setSearch(e.target.value)
            onChange(e.target.value)
            setOpen(true)
          }}
          onFocus={() => { if (!disabled) setOpen(true) }}
          onKeyDown={handleKeyDown}
          onBlur={handleBlur}
        />
        {!disabled && (
          <svg className={`w-4 h-4 absolute right-1.5 top-1.5 pointer-events-none text-[#888] transition-transform ${open ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
          </svg>
        )}
      </div>
      {open && !disabled && (filtered.length > 0 || onAddNew) && (
        <div className="absolute left-0 right-0 top-full mt-0.5 max-h-[220px] overflow-y-auto bg-white border border-[#ccc] rounded-[3px] shadow-lg z-[100]">
          {filtered.map((o, i) => (
            <div
              key={i}
              className={`px-2 py-1.5 text-[13px] cursor-pointer border-b border-[#f0f0f0] ${i === highlightIdx ? 'bg-[#f0f7ff] text-[#005fb8]' : 'text-[#333] hover:bg-[#f0f7ff]'}`}
              onMouseDown={(e) => {
                e.preventDefault()
                onSelect(o)
                setSearch(renderOption ? renderOption(o) : getLabel(o))
                setOpen(false)
                setHighlightIdx(-1)
              }}
              onMouseEnter={() => setHighlightIdx(i)}
            >
              {renderOption ? renderOption(o) : getLabel(o)}
            </div>
          ))}
          {onAddNew && (
            <div
              className="sticky bottom-0 px-2 py-1.5 text-[12px] font-semibold text-[#005fb8] bg-blue-50 hover:bg-blue-100 cursor-pointer border-t border-blue-200 flex items-center gap-1"
              onMouseDown={(e) => {
                e.preventDefault()
                setOpen(false)
                onAddNew()
              }}
            >
              {addNewLabel}
            </div>
          )}
        </div>
      )}
    </div>
  )
})

// ── ItemCombo ─────────────────────────────────────────────────────────────────

const ItemCombo = forwardRef(({ value, onChange, onSelect, readOnly, items = [], onEnterMoveNext }, ref) => {
  const [open, setOpen]               = useState(false)
  const [highlightIdx, setHighlightIdx] = useState(-1)
  const wrapRef   = useRef(null)
  const inputRef  = useRef(null)

  useImperativeHandle(ref, () => ({
    focus: () => inputRef.current?.focus(),
    get inputElement() { return inputRef.current },
  }))

  useEffect(() => {
    const h = (e) => { if (!wrapRef.current?.contains(e.target)) setOpen(false) }
    document.addEventListener('mousedown', h)
    return () => document.removeEventListener('mousedown', h)
  }, [])

  const filtered = items.filter(
    (it) =>
      it.name.toLowerCase().includes(value.toLowerCase()) ||
      (it.sku || '').toLowerCase().includes(value.toLowerCase())
  )

  useEffect(() => { setHighlightIdx(-1) }, [filtered.length])

  const handleKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      if (!open) { setOpen(true); setHighlightIdx(0); return }
      setHighlightIdx((prev) => Math.min(prev + 1, filtered.length - 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setHighlightIdx((prev) => Math.max(prev - 1, 0))
    } else if (e.key === 'Enter') {
      e.preventDefault()
      if (open && highlightIdx >= 0 && filtered[highlightIdx]) {
        onSelect(filtered[highlightIdx])
        setOpen(false)
        setHighlightIdx(-1)
        setTimeout(() => onEnterMoveNext?.(), 50)
      } else if (open && filtered.length === 1) {
        onSelect(filtered[0])
        setOpen(false)
        setHighlightIdx(-1)
        setTimeout(() => onEnterMoveNext?.(), 50)
      } else if (!open) {
        onEnterMoveNext?.()
      }
    } else if (e.key === 'Tab') {
      if (open && highlightIdx >= 0 && filtered[highlightIdx]) {
        onSelect(filtered[highlightIdx])
      } else if (open && filtered.length === 1) {
        onSelect(filtered[0])
      }
      setOpen(false)
      setHighlightIdx(-1)
    } else if (e.key === 'Escape') {
      setOpen(false)
    }
  }

  if (readOnly) return (
    <input type="text" className={`${gi} text-[#005fb8] font-medium`} value={value} readOnly tabIndex={-1} />
  )

  return (
    <div ref={wrapRef} className="relative flex-1">
      <input
        ref={inputRef}
        type="text"
        className={`${gi} text-[#005fb8] font-medium w-full`}
        placeholder="Search Item..."
        value={value}
        onChange={(e) => { onChange(e.target.value); setOpen(true) }}
        onFocus={() => setOpen(true)}
        onKeyDown={handleKeyDown}
      />
      {open && (
        <div className="absolute left-0 top-full mt-0.5 w-[380px] max-h-64 overflow-y-auto bg-white border border-gray-300 shadow-xl rounded-[3px] z-[200]">
          {filtered.map((it, i) => (
            <div
              key={i}
              className={`px-2 py-1.5 text-[13px] cursor-pointer border-b border-[#f0f0f0] ${i === highlightIdx ? 'bg-[#f0f7ff] text-[#005fb8]' : 'text-[#333] hover:bg-[#f0f7ff]'}`}
              onMouseDown={(e) => { e.preventDefault(); onSelect(it); setOpen(false); setHighlightIdx(-1) }}
              onMouseEnter={() => setHighlightIdx(i)}
            >
              <div className="flex justify-between items-center">
                <span className="font-medium text-gray-800">{it.name}</span>
                <div className="flex items-center gap-2">
                  {it.currentStock !== undefined && it.currentStock !== null && (
                    <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-full ${
                      it.currentStock > 0 ? 'bg-green-100 text-green-700' :
                      it.currentStock === 0 ? 'bg-gray-100 text-gray-500' :
                      'bg-red-100 text-red-600'
                    }`}>
                      Stock: {it.currentStock}
                    </span>
                  )}
                  <span className="text-[12px] font-semibold text-[#005fb8]">
                    ₹{it.salesPrice || it.purchasePrice || '0.00'}
                  </span>
                </div>
              </div>
              <span className="text-[11px] text-gray-400">{it.sku || it.uom}</span>
            </div>
          ))}
          {filtered.length === 0 && (
            <div className="px-3 py-3 text-[12px] text-gray-400 text-center">No items found</div>
          )}
        </div>
      )}
    </div>
  )
})

// ── Map API record back to form state ─────────────────────────────────────────

const mapRecordToForm = (record) => {
  if (!record) return null
  const st = record.salesTransaction || {}

  let parsedStateCode  = ''
  let parsedStateLabel = ''

  if (st.stateCode) {
    parsedStateCode = st.stateCode
    // Use helper to get state name from code
    parsedStateLabel = getStateNameFromCode(st.stateCode)
  } else if (st.stateLabel) {
    parsedStateLabel = st.stateLabel
  }

  return {
    id:               record.id,
    customerLedgerId: record.crLedgerId || null,
    customerName:     record.crLedger?.name || '',
    salesLedgerId:    record.drLedgerId || null,
    salesLedger:      record.drLedger?.name || '',
    addressFull:      st.addressFull || '',
    stateLabel:       parsedStateLabel,
    stateCode:        parsedStateCode,
    invoiceNo:        record.docNo || '',
    transDate:        record.transDate || '',
    referenceNo:      record.transRemark || '',
    isCash:           st.isCash || false,
    manualPartyName:  st.manualPartyName || '',
    isManualLedger:   !!(st.manualPartyName && !record.crLedgerId),
    creditDays:       st.creditDays || '0',
    dueDate:          st.dueDate || '',
    roundOff:         st.roundOff || 0,
    netAmount:        record.netAmount || 0,
    rows: (record.transItems || []).map((ti) => ({
      id:           Math.random(),
      itemId:       ti.itemId || null,
      sku:          ti.itemSku || '',
      name:         ti.itemName || '',
      unit:         ti.itemUom || 'NOS',
      qty:          String(ti.itemQty || 1),
      rate:         String(ti.itemRate || '0.00'),
      tax:          String(ti.itemTaxrate || '0'),
      taxAmt:       String(ti.itemTaxAmt || '0.00'),
      total:        String(ti.itemTotal || '0.00'),
      batch:        ti.itemBatch || '',
      expiry:       ti.itemExpiry || '',
      remark:       ti.itemRemark || '',
      currentStock: null,
    })),
  }
}

// ── Main Component ────────────────────────────────────────────────────────────

const SalesMasterAdd = ({
  onSave,
  onClose,
  initialData    = null,
  isEditMode     = false,
  readOnly       = false,
}) => {
  const today              = new Date().toISOString().split('T')[0]
  const { currentCompany } = useCompanyStore()
  const companyId          = currentCompany?.id
  const companyRegType     = currentCompany?.regType || 'Regular'
  const isRegularGST       = companyRegType === 'Regular'

  const rawSettings = useSettingsStore((s) => s.config)
  const salesConfig = useMemo(() => ({
    sku:          rawSettings.showSalesSku              ?? true,
    batch:        rawSettings.showSalesBatch            ?? true,
    expiry:       rawSettings.showSalesExpiry           ?? true,
    remark:       rawSettings.showSalesRemark           ?? true,
    merge:        rawSettings.mergeSalesSimilarItems    ?? true,
    autoOpen:     rawSettings.autoOpenSalesItemDetails  ?? true,
    negStock:     rawSettings.allowSalesNegativeStock   ?? false,
    negStockWarn: rawSettings.showSalesNegativeStockWarning ?? true,
    roundOff:     true,
    invoicePrefix:   rawSettings.salesInvoicePrefix    || 'SAL-',
    invoiceStartSeq: rawSettings.salesInvoiceStartSeq  || '10001',
  }), [rawSettings])
  const getPrefixList = useSettingsStore((s) => s.getPrefixList)
  const invoicePrefixList = useMemo(
    () => getPrefixList('salesInvoicePrefixes', 'salesInvoicePrefix'),
    [rawSettings, getPrefixList]
  )

  // ── Config toggles ─────────────────────────────────────────────────────────
  const [config, setConfig] = useState({
    sku:          salesConfig.sku,
    batch:        salesConfig.batch,
    expiry:       salesConfig.expiry,
    remark:       salesConfig.remark,
    merge:        salesConfig.merge,
    autoRoundOff: salesConfig.roundOff,
  })

  const toggleConfig = (key) => {
    if (readOnly) return
    setConfig((p) => ({ ...p, [key]: !p[key] }))
  }

  // ── Parse initialData ─────────────────────────────────────────────────────
  const parsed = useMemo(() => initialData ? mapRecordToForm(initialData) : null, [initialData])

  // ── API data ──────────────────────────────────────────────────────────────
  const [itemList,   setItemList]   = useState([])
  const [ledgerList, setLedgerList] = useState([])
  const [apiLoading, setApiLoading] = useState(true)

  useEffect(() => {
    if (!companyId) return
    const load = async () => {
      setApiLoading(true)
      try {
        const [items, ledgers] = await Promise.all([
          getItems(companyId),
          getLedgers(companyId),
        ])
        setItemList(items)
        setLedgerList(ledgers)
      } catch {}
      finally { setApiLoading(false) }
    }
    load()
  }, [companyId])

  // ── Customer ledgers (Sundry Debtors & Sundry Creditors) ───────────────────
  const customerLedgers = useMemo(() =>
    ledgerList.filter((l) =>
      l.group?.toLowerCase().includes('sundry debtors') ||
      l.group?.toLowerCase().includes('sundry creditors')
    )
  , [ledgerList])

  // ── Sales ledgers (dynamic from Ledger Master under Sales group) ───────────
  const salesLedgerList = useMemo(() =>
    ledgerList
      .filter((l) => l.group?.toLowerCase().includes('sales'))
      .map((l) => ({ id: l.id, displayName: l.name }))
  , [ledgerList])

  // ── Cash ledger ───────────────────────────────────────────────────────────
  const cashLedger = useMemo(() =>
    ledgerList.find((l) =>
      (l.name?.toLowerCase().includes('cash') && l.name?.toLowerCase().includes('hand')) ||
      l.name?.toLowerCase() === 'cash'
    )
  , [ledgerList])

  // ── Invoice number state ──────────────────────────────────────────────────
  const parseInvoice = (s) => {
    if (!s) return { prefix: salesConfig.invoicePrefix, seq: '' }
    const match = s.match(/^([^0-9]*)([0-9].*)$/)
    return match
      ? { prefix: match[1] || salesConfig.invoicePrefix, seq: match[2] }
      : { prefix: salesConfig.invoicePrefix, seq: s }
  }
  const parsedInvoice = parseInvoice(parsed?.invoiceNo)

  const [invoicePrefix,  setInvoicePrefix]  = useState(parsedInvoice.prefix)
  const [invoiceSeq,     setInvoiceSeq]     = useState(parsedInvoice.seq)
  const [invoiceEditing, setInvoiceEditing] = useState(false)
  const [invoiceError,   setInvoiceError]   = useState('')
  const [maxInvoiceSeq,  setMaxInvoiceSeq]  = useState(0)

  const invoiceSeqInputRef = useRef(null)

  useEffect(() => {
    if (initialData?.id || !companyId) return
    const fetchNext = async () => {
      try {
        const result = await getNextInvoiceNo(
          companyId,
          invoicePrefix,
          salesConfig.invoiceStartSeq
        )
        setInvoiceSeq(String(result.nextSeq))
        setMaxInvoiceSeq(result.maxSeq || 0)
      } catch {
        setInvoiceSeq(salesConfig.invoiceStartSeq || '10001')
        setMaxInvoiceSeq(0)
      }
    }
    fetchNext()
  }, [companyId, invoicePrefix, initialData?.id, salesConfig.invoiceStartSeq])

  // ── Form state ────────────────────────────────────────────────────────────
  const [isCash,           setIsCash]           = useState(parsed?.isCash || false)
  const [isManualLedger,   setIsManualLedger]   = useState(parsed?.isManualLedger || false)
  const [manualPartyName,  setManualPartyName]  = useState(parsed?.manualPartyName || '')
  const [customerId,       setCustomerId]       = useState(parsed?.customerLedgerId || null)
  const [customerName,     setCustomerName]     = useState(parsed?.customerName || '')
  const [addressFull,      setAddressFull]      = useState(parsed?.addressFull || '')
  const [addressDisplay,   setAddressDisplay]   = useState(
    (parsed?.addressFull || '').replace(/\n/g, ', ')
  )
  const [stateLabel,       setStateLabel]       = useState(parsed?.stateLabel || '')
  const [stateCode,        setStateCode]        = useState(parsed?.stateCode || '')
  const [salesLedgerId,    setSalesLedgerId]    = useState(parsed?.salesLedgerId || null)
  const [salesLedger,      setSalesLedger]      = useState(parsed?.salesLedger || '')
  const [transDate,        setTransDate]        = useState(parsed?.transDate || today)
  const [referenceNo,      setReferenceNo]      = useState(parsed?.referenceNo || '')
  const [creditDays,       setCreditDays]       = useState(parsed?.creditDays || '0')
  const [dueDate,          setDueDate]          = useState(parsed?.dueDate || '')
  const [transRemark,      setTransRemark]      = useState('')
  const [roundOff,         setRoundOff]         = useState(
    parsed?.roundOff ? String(parsed.roundOff) : '0.00'
  )

  // ── Auto select first sales ledger on load ────────────────────────────────
  useEffect(() => {
    if (!salesLedgerId && salesLedgerList.length > 0) {
      const def = salesLedgerList[0]
      setSalesLedgerId(def.id)
      setSalesLedger(def.displayName)
    }
  }, [salesLedgerList, salesLedgerId])

  // ── Grid rows ─────────────────────────────────────────────────────────────
  const [rows, setRows] = useState(() => {
    if (parsed?.rows?.length) return parsed.rows
    return [emptyRow()]
  })

  // ── Validation errors ─────────────────────────────────────────────────────
  const [errors,    setErrors]    = useState({})
  const [saving,    setSaving]    = useState(false)
  const [saveError, setSaveError] = useState('')

  // ── Modals ────────────────────────────────────────────────────────────────
  const [quickPartyOpen, setQuickPartyOpen] = useState(false)
  const [groupPickerOpen, setGroupPickerOpen] = useState(false)
  const [addressModal,    setAddressModal]    = useState(false)
  const [addressModalVal, setAddressModalVal] = useState('')
  const [itemModal,       setItemModal]       = useState(false)
  const [itemModalRowId,  setItemModalRowId]  = useState(null)
  const [modalBatch,      setModalBatch]      = useState('')
  const [modalExpiry,     setModalExpiry]     = useState('')
  const [modalRemark,     setModalRemark]     = useState('')

  // ── Refs ──────────────────────────────────────────────────────────────────
  const customerRef     = useRef(null)
  const stateRef        = useRef(null)
  const salesLedgerRef  = useRef(null)
  const dateRef         = useRef(null)
  const refNoRef        = useRef(null)
  const creditDaysRef   = useRef(null)
  const dueDateRef      = useRef(null)
  const remarkRef       = useRef(null)

  // ── Totals ────────────────────────────────────────────────────────────────
  const totals = useMemo(() => {
    let qty = 0, sub = 0, tax = 0
    rows.forEach((r) => {
      const q  = parseFloat(r.qty)  || 0
      const rt = parseFloat(r.rate) || 0
      const tx = isRegularGST ? (parseFloat(r.tax) || 0) : 0
      const base   = q * rt
      const taxAmt = base * (tx / 100)
      qty += q
      sub += base
      tax += taxAmt
    })

    const raw = sub + tax
    let ro = 0
    if (config.autoRoundOff && !readOnly) {
      const dec = raw - Math.floor(raw)
      ro = dec >= 0.5
        ? parseFloat((1 - dec).toFixed(2))
        : parseFloat((-dec).toFixed(2))
    } else {
      ro = parseFloat(roundOff) || 0
    }

    return { qty, sub, tax, ro, net: raw + ro }
  }, [rows, config.autoRoundOff, readOnly, roundOff, isRegularGST])

  // Sync auto round-off
  useEffect(() => {
    if (config.autoRoundOff && !readOnly) {
      setRoundOff(totals.ro.toFixed(2))
    }
  }, [totals.ro, config.autoRoundOff, readOnly])

  // ── Row helpers ───────────────────────────────────────────────────────────
  const calcRow = (r) => {
    const q  = parseFloat(r.qty)  || 0
    const rt = parseFloat(r.rate) || 0
    const tx = isRegularGST ? (parseFloat(r.tax) || 0) : 0
    const base   = q * rt
    const taxAmt = base * (tx / 100)
    return { ...r, taxAmt: taxAmt.toFixed(2), total: (base + taxAmt).toFixed(2) }
  }

  const updateRow = (id, field, val) =>
    setRows((prev) => prev.map((r) => r.id === id ? calcRow({ ...r, [field]: val }) : r))

  const removeRow = (id) => setRows((prev) => {
    const next = prev.filter((r) => r.id !== id)
    return next.length ? next : [emptyRow()]
  })

  // ── Select item ───────────────────────────────────────────────────────────
  const selectItem = useCallback((rowId, item) => {
    // Stock check
    const qtyToAdd = 1
    if (!salesConfig.negStock && item.currentStock !== null && item.currentStock !== undefined) {
      if (qtyToAdd > item.currentStock) {
        toast.error(`Insufficient stock for "${item.name}". Available: ${item.currentStock}`)
        return
      }
    }
    if (salesConfig.negStock && salesConfig.negStockWarn &&
        item.currentStock !== null && item.currentStock !== undefined &&
        qtyToAdd > item.currentStock) {
      toast.warn(`Stock warning: "${item.name}" has only ${item.currentStock} units available.`)
    }

    if (config.merge) {
      const existing = rows.find((r) => r.name === item.name && r.id !== rowId)
      if (existing) {
        setRows((prev) => prev.map((r) => {
          if (r.id === existing.id) return calcRow({ ...r, qty: String(parseFloat(r.qty) + 1) })
          if (r.id === rowId) return { ...r, name: '', sku: '', itemId: null }
          return r
        }))
        return
      }
    }

    setRows((prev) => {
      const updated = prev.map((r) => {
        if (r.id !== rowId) return r
        return calcRow({
          ...r,
          itemId:       item.id || null,
          name:         item.name,
          sku:          item.sku  || '',
          unit:         item.uom  || 'NOS',
          rate:         item.salesPrice || item.purchasePrice || '0.00',
          tax:          item.gst  || '0',
          qty:          '1',
          currentStock: item.currentStock ?? null,
        })
      })
      if (prev[prev.length - 1].id === rowId) updated.push(emptyRow())
      return updated
    })

    if (errors.grid) setErrors((p) => ({ ...p, grid: '' }))

    if (salesConfig.autoOpen && (config.batch || config.expiry || config.remark)) {
      setTimeout(() => {
        setItemModalRowId(rowId)
        setModalBatch('')
        setModalExpiry('')
        setModalRemark('')
        setItemModal(true)
      }, 0)
    }
  }, [rows, config, salesConfig, errors.grid])

  // ── Stock validation on qty change ────────────────────────────────────────
  const updateRowWithStockCheck = (id, field, val) => {
    if (field === 'qty') {
      const row = rows.find(r => r.id === id)
      if (row && row.currentStock !== null && row.currentStock !== undefined) {
        const newQty = parseFloat(val) || 0
        if (!salesConfig.negStock && newQty > row.currentStock) {
          toast.error(`Insufficient stock. Available: ${row.currentStock}`)
          return
        }
        if (salesConfig.negStock && salesConfig.negStockWarn && newQty > row.currentStock) {
          toast.warn(`Stock warning: only ${row.currentStock} units available.`)
        }
      }
    }
    updateRow(id, field, val)
  }

  // ── Item details modal ────────────────────────────────────────────────────
  const openItemDetails = useCallback((rowId) => {
    const r = rows.find((x) => x.id === rowId)
    if (!r) return
    setItemModalRowId(rowId)
    setModalBatch(r.batch   || '')
    setModalExpiry(r.expiry || '')
    setModalRemark(r.remark || '')
    setItemModal(true)
  }, [rows])

  const saveItemDetails = () => {
    setRows((prev) => prev.map((r) =>
      r.id === itemModalRowId
        ? { ...r, batch: modalBatch, expiry: modalExpiry, remark: modalRemark }
        : r
    ))
    setItemModal(false)
  }

  // ── GST split ─────────────────────────────────────────────────────────────
  const gstSplitDisplay = useMemo(() => {
    if (!isRegularGST) return null
    if (totals.tax <= 0) return null
    const companyStateCode = currentCompany?.stateCode?.split('-')[0]
    const partyStateCode   = stateCode?.split('-')[0]
    if (!stateCode) return { text: 'Select State to preview GST split', color: 'text-red-500' }
    if (partyStateCode && partyStateCode === companyStateCode) {
      const half = (totals.tax / 2).toFixed(2)
      return { text: `Includes ₹${half} CGST & ₹${half} SGST`, color: 'text-green-600' }
    }
    return { text: `Includes ₹${totals.tax.toFixed(2)} IGST`, color: 'text-blue-600' }
  }, [totals.tax, stateCode, currentCompany, isRegularGST])

  // ── Credit days ───────────────────────────────────────────────────────────
  const handleCreditDaysChange = (val) => {
    setCreditDays(val)
    const d    = new Date(transDate)
    const days = parseInt(val) || 0
    if (days > 0 && !isNaN(d)) {
      d.setDate(d.getDate() + days)
      setDueDate(d.toISOString().split('T')[0])
    } else {
      setDueDate('')
    }
  }

  // ── Address modal ─────────────────────────────────────────────────────────
  const openAddressModal = () => {
    if (readOnly) return
    setAddressModalVal(addressFull)
    setAddressModal(true)
  }
  const saveAddress = () => {
    setAddressFull(addressModalVal)
    setAddressDisplay(addressModalVal.replace(/\n/g, ', '))
    setAddressModal(false)
  }

  // ── Cash toggle ───────────────────────────────────────────────────────────
  const handleCashToggle = (v) => {
    setIsCash(v)
    if (v) {
      if (!isManualLedger && cashLedger) {
        setCustomerName(cashLedger.name)
        setCustomerId(cashLedger.id)
        const combined = [cashLedger.address, cashLedger.mobile]
          .filter(Boolean).join('\n')
        setAddressFull(combined)
        setAddressDisplay(combined.replace(/\n/g, ', '))
        const stateName = getStateNameFromCode(cashLedger.state)
        setStateLabel(stateName)
        setStateCode(cashLedger.state || '')
      }
      setCreditDays('0')
      setDueDate('')
    } else {
      setIsManualLedger(false)
      setManualPartyName('')
      if (cashLedger && customerId === cashLedger.id) {
        setCustomerName('')
        setCustomerId(null)
        setAddressFull('')
        setAddressDisplay('')
        setStateLabel('')
        setStateCode('')
      }
      setCreditDays('0')
      setDueDate('')
    }
  }

  // ── Manual ledger toggle ──────────────────────────────────────────────────
  const handleManualLedgerToggle = (checked) => {
    setIsManualLedger(checked)
    if (checked) {
      setCustomerName('')
      setCustomerId(null)
      setManualPartyName('')
      setErrors((p) => ({ ...p, customer: '' }))
    } else {
      setManualPartyName('')
    }
  }

  // ── Invoice number helpers ────────────────────────────────────────────────
  const showInvoiceEdit = () => {
    if (readOnly) return
    setInvoiceEditing(true)
    setInvoiceError('')
    setTimeout(() => invoiceSeqInputRef.current?.focus(), 30)
  }

  const saveInvoiceNumber = () => {
    const seqNum = parseInt(invoiceSeq) || 0
    if (!invoiceSeq.trim()) {
      setInvoiceError('Invoice sequence cannot be empty.')
      return
    }
    if (seqNum <= 0) {
      setInvoiceError('Invoice sequence must be greater than 0.')
      return
    }
    if (!initialData?.id && seqNum < maxInvoiceSeq) {
      setInvoiceError(`Cannot be less than current max (${invoicePrefix}${maxInvoiceSeq}).`)
      return
    }
    setInvoiceError('')
    setInvoiceEditing(false)
  }

  const cancelInvoiceEdit = () => {
    setInvoiceEditing(false)
    setInvoiceError('')
  }
  

  // ── Validate ──────────────────────────────────────────────────────────────
  const validate = () => {
    const e = {}
    if (isManualLedger) {
      if (!manualPartyName.trim()) e.customer = 'Customer description is required'
    } else {
      if (!customerId && !customerName.trim()) e.customer = 'Customer is required'
    }
    if (!salesLedgerId) e.salesLedger = 'Sales Ledger is required'
    if (!transDate)     e.transDate   = 'Date is required'
    if (!stateCode && !stateLabel.trim()) e.state = 'Place of Supply is required'

    const fullInvoice = `${invoicePrefix}${invoiceSeq}`
    if (!fullInvoice.trim() || !invoiceSeq.trim()) e.invoiceNo = 'Invoice No. is required'

    const validRows = rows.filter(
      (r) => r.name.trim() && (parseFloat(r.qty) || 0) > 0 && (parseFloat(r.rate) || 0) > 0
    )
    if (!validRows.length)
      e.grid = 'At least one item with Name, Qty > 0 and Rate > 0 is required'

    setErrors(e)
    return Object.keys(e).length === 0
  }


  const handleSave = useCallback(async () => {
  if (readOnly) return

  if (!validate()) {
    toast.warn('Please fix the highlighted errors before saving.')
    return
  }

  const fullInvoice = `${invoicePrefix}${invoiceSeq}`
  const seqNum      = parseInt(invoiceSeq) || 0

  if (!initialData?.id && seqNum < maxInvoiceSeq) {
    toast.error(`Invoice No cannot be less than current maximum (${invoicePrefix}${maxInvoiceSeq})`)
    return
  }

  if (!initialData?.id) {
    try {
      const exists = await checkInvoiceNoExists(companyId, fullInvoice)
      if (exists) {
        toast.error(`Invoice No "${fullInvoice}" already exists. Please use a different number.`)
        return
      }
    } catch {}
  }

  setSaving(true)
  setSaveError('')

  const validRows = rows.filter(
    (r) => r.name.trim() && (parseFloat(r.qty) || 0) > 0
  )

  const payload = {
    companyId,
    docNo:       fullInvoice,
    transDate,
    crLedgerId:  isManualLedger ? null : customerId,
    drLedgerId:  salesLedgerId,
    transRemark: referenceNo,
    netAmount:   totals.net,
    roundOff:    totals.ro,
    stateCode,
    stateLabel,
    addressFull,
    isCash,
    manualPartyName: isManualLedger ? manualPartyName.trim() : null,
    creditDays:  String(creditDays),
    dueDate:     dueDate || null,
    items: validRows.map((r, i) => ({
      itemId:      r.itemId || null,
      itemName:    r.name,
      itemSku:     r.sku,
      itemUom:     r.unit,
      itemQty:     parseFloat(r.qty)    || 0,
      itemRate:    parseFloat(r.rate)   || 0,
      itemTaxrate: isRegularGST ? (parseFloat(r.tax) || 0) : 0,
      itemTaxAmt:  parseFloat(r.taxAmt) || 0,
      itemTotal:   parseFloat(r.total)  || 0,
      itemBatch:   r.batch  || null,
      itemExpiry:  r.expiry || null,
      itemRemark:  r.remark || null,
      sortOrder:   i,
    })),
  }

  // ✅ ADD THIS VALIDATION BLOCK HERE (after payload, before try)
  // ============================================================
  if (!payload.crLedgerId && !isManualLedger) {
    setSaving(false)
    toast.error('Please select a customer')
    return
  }

  if (payload.drLedgerId === undefined || 
      payload.drLedgerId === null || 
      Number.isNaN(payload.drLedgerId)) {
    setSaving(false)
    toast.error('Please select a valid Sales Ledger')
    return
  }

  if (!payload.items || payload.items.length === 0) {
    setSaving(false)
    toast.error('Please add at least one item')
    return
  }

  if (payload.netAmount <= 0) {
    setSaving(false)
    toast.error('Total amount must be greater than zero')
    return
  }

  try {
    if (initialData?.id) {
      await updateSale(initialData.id, payload)
      toast.success('Sale updated successfully!')
    } else {
      await createSale(payload)
      toast.success('Sale saved successfully!')
    }
    setTimeout(() => onSave?.(), 800)
  } catch (err) {
    setSaveError(err.message || 'Save failed. Please try again.')
    toast.error(err.message || 'Save failed.')
  } finally {
    setSaving(false)
  }
}, [
  readOnly, rows, transDate, invoicePrefix, invoiceSeq, customerName,
  customerId, isManualLedger, manualPartyName, salesLedgerId, stateCode,
  stateLabel, addressFull, referenceNo, isCash, creditDays, dueDate,
  totals, initialData, companyId, onSave, maxInvoiceSeq, isRegularGST,
])

  // ── Keyboard shortcuts ────────────────────────────────────────────────────
  useEffect(() => {
    const handler = (e) => {
      if (e.key === 'Escape') {
        if (itemModal)    { setItemModal(false);    return }
        if (addressModal) { setAddressModal(false); return }
        if (invoiceEditing) { setInvoiceEditing(false); return }
        onClose()
        return
      }
      if (e.key === 'F2' && !itemModal && !addressModal && !invoiceEditing && !readOnly) {
        e.preventDefault()
        handleSave()
      }
    }
    document.addEventListener('keydown', handler)
    return () => document.removeEventListener('keydown', handler)
  }, [itemModal, addressModal, invoiceEditing, readOnly, handleSave, onClose])

  const handleEnterKey = (e, nextRef) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      nextRef?.current?.focus?.()
    }
  }

  const activeItemModalRow  = rows.find((r) => r.id === itemModalRowId)
  const hasItemDetails      = config.batch || config.expiry || config.remark

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <div className="flex flex-col h-full bg-white">

      <ToastContainer
        position="bottom-center"
        autoClose={3000}
        hideProgressBar={false}
        newestOnTop
        closeOnClick
        pauseOnHover
        draggable
        theme="light"
      />

      {/* ═══ TOP TOOLBAR ═══ */}
      <div className="px-4 py-2 bg-white border-b border-gray-300 flex items-center justify-between shrink-0 shadow-sm z-20">
        <div className="flex items-center gap-4 flex-wrap">
          <button
            type="button"
            onClick={onClose}
            className="flex items-center gap-1.5 px-2.5 py-1 text-[12px] font-medium text-gray-700 bg-white border border-gray-300 rounded-[3px] hover:bg-gray-50 h-[28px] cursor-pointer"
            title="Back to Sales Master"
          >
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
            Back
          </button>
          <span className="text-[17px] font-bold text-[#005fb8]">
            {readOnly ? 'View Sale' : isEditMode ? 'Edit Sale' : 'Sales Entry'}
          </span>
          <div className="h-5 w-px bg-gray-300" />

          {/* Cash toggle */}
          <label className="flex items-center gap-2 text-[13px] text-gray-700 font-semibold cursor-pointer select-none">
            <span className="relative inline-block w-[34px] h-[18px]">
              <input
                type="checkbox"
                checked={isCash}
                onChange={(e) => handleCashToggle(e.target.checked)}
                disabled={readOnly}
                className="opacity-0 w-0 h-0 absolute"
              />
              <span className="absolute inset-0 rounded-full transition-colors duration-200" style={{ backgroundColor: isCash ? '#005fb8' : '#ccc' }} />
              <span className="absolute w-[14px] h-[14px] bg-white rounded-full top-[2px] transition-transform duration-200" style={{ left: isCash ? '18px' : '2px' }} />
            </span>
            Cash Invoice
          </label>


          {saveError && (
            <span className="text-[12px] text-red-600 font-medium bg-red-50 border border-red-200 px-2 py-0.5 rounded">
              {saveError}
            </span>
          )}
        </div>

        {/* ── Invoice Number ── */}
        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          {!invoiceEditing ? (
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-bold text-green-800 uppercase tracking-wide whitespace-nowrap">
                INVOICE NO
              </span>
              <div className="relative">
                <input
                  type="text"
                  value={`${invoicePrefix}${invoiceSeq}`}
                  readOnly
                  tabIndex={-1}
                  className={`w-36 text-center text-[14px] font-mono font-extrabold bg-green-100 border rounded px-2 h-[26px] pr-8 outline-none ${
                    errors.invoiceNo ? 'border-red-400 text-red-700' : 'border-green-500 text-red-800'
                  }`}
                />
                {!readOnly && (
                  <button
                    type="button"
                    onClick={showInvoiceEdit}
                    className="absolute right-1 top-1/2 -translate-y-1/2 text-green-700 hover:text-green-900 hover:bg-green-200 p-1 rounded transition-colors"
                    title="Edit Invoice Number"
                  >
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                    </svg>
                  </button>
                )}
              </div>
              {errors.invoiceNo && (
                <span className="text-[11px] text-red-500 font-medium">{errors.invoiceNo}</span>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-bold text-[#005fb8] uppercase tracking-wide whitespace-nowrap">
                SET INVOICE
              </span>
              <div className="flex items-center border border-blue-400 rounded overflow-hidden bg-white h-[26px] shadow-sm">
                <select
                  value={invoicePrefix}
                  onChange={(e) => { setInvoicePrefix(e.target.value); setInvoiceError('') }}
                  className="bg-blue-50 border-r border-blue-300 text-[13px] font-mono font-bold text-[#005fb8] outline-none px-1 h-full cursor-pointer"
                >
                  {invoicePrefixList.map((p) => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
                <input
                  ref={invoiceSeqInputRef}
                  type="text"
                  value={invoiceSeq}
                  onChange={(e) => {
                    setInvoiceSeq(e.target.value.replace(/\D/g, ''))
                    setInvoiceError('')
                  }}
                  onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); saveInvoiceNumber() } }}
                  className="w-20 text-[14px] font-mono font-extrabold text-gray-800 outline-none px-2 h-full"
                  placeholder="0000"
                />
                <button
                  type="button"
                  onClick={saveInvoiceNumber}
                  className="bg-blue-100 hover:bg-[#005fb8] hover:text-white text-[#005fb8] px-2 h-full flex items-center border-l border-blue-300 transition-colors"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7" />
                  </svg>
                </button>
                <button
                  type="button"
                  onClick={cancelInvoiceEdit}
                  className="bg-gray-100 hover:bg-gray-500 hover:text-white text-gray-600 px-2 h-full flex items-center border-l border-gray-300 transition-colors"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            </div>
          )}
          {invoiceError && (
            <span className="text-[11px] text-red-600 font-medium bg-red-50 border border-red-200 px-2 py-0.5 rounded whitespace-nowrap">
              {invoiceError}
            </span>
          )}
        </div>
      </div>

      {/* ═══ SCROLLABLE BODY ═══ */}
      <div className="flex-1 overflow-hidden flex flex-col">

        {/* ── Header Fields ── */}
        <div className="bg-white px-4 py-3 border-b border-gray-200 shrink-0 flex gap-6">

          {/* LEFT */}
          <div className="w-1/2 flex flex-col gap-3">

            {/* Customer */}
            <div>
              <div className="flex justify-between items-center mb-0.5">
                <label className={`${lbl} ${errors.customer ? 'text-red-500' : 'text-[#005fb8]'} mb-0`}>
                  {isManualLedger ? 'Customer Description *' : 'Customer Ledger *'}
                </label>
              </div>

              {isCash && !readOnly && (
                <label className="flex items-center gap-1.5 mb-1.5 px-2 py-1 bg-[#f5f5f5] border border-[#e0e0e0] rounded-[3px] cursor-pointer">
                  <input
                    type="checkbox"
                    className="accent-[#005fb8] w-3 h-3 cursor-pointer"
                    checked={isManualLedger}
                    onChange={(e) => handleManualLedgerToggle(e.target.checked)}
                  />
                  <span className="text-[10px] font-bold text-[#555] uppercase tracking-wide leading-tight">
                    Take name as description without creating ledger
                  </span>
                </label>
              )}

              {isManualLedger ? (
                <div>
                  <input
                    ref={customerRef}
                    type="text"
                    className={errors.customer ? fcErr : readOnly ? fcRo : fc}
                    placeholder="Enter Customer Name / Description..."
                    value={manualPartyName}
                    readOnly={readOnly}
                    onChange={(e) => {
                      setManualPartyName(e.target.value)
                      if (e.target.value.trim()) setErrors((p) => ({ ...p, customer: '' }))
                    }}
                    onKeyDown={(e) => handleEnterKey(e, stateRef)}
                  />
                  <ErrMsg msg={errors.customer} />
                </div>
              ) : (
                <div>
                  <Combo
                    ref={customerRef}
                    placeholder={apiLoading ? 'Loading...' : isCash ? 'Cash Ledger (Auto)' : 'Select Customer...'}
                    value={customerName}
                    onChange={(val) => setCustomerName(val)}
                    options={customerLedgers}
                    renderOption={(o) => `${o.name}${o.group ? ` (${o.group})` : ''}`}
                    onSelect={(o) => {
                      setCustomerName(o.name)
                      setCustomerId(o.id)
                      const combined = [o.address, o.mobile || o.contactPerson]
                        .filter(Boolean).join('\n')
                      setAddressFull(combined)
                      setAddressDisplay(combined.replace(/\n/g, ', '))
                      const stateName = getStateNameFromCode(o.state)
                      setStateLabel(stateName)
                      setStateCode(o.state || '')
                      if (o.creditDays && !isCash) handleCreditDaysChange(o.creditDays)
                      setErrors((p) => ({ ...p, customer: '' }))
                    }}
                    disabled={readOnly || isCash}
                    error={!!errors.customer}
                    onBlur={() => {
                      if (!customerId && !customerName.trim() && !isManualLedger)
                        setErrors((p) => ({ ...p, customer: 'Customer is required' }))
                    }}
                    onEnterMoveNext={() => stateRef.current?.focus()}
                    onAddNew={() => setQuickPartyOpen(true)}
                    addNewLabel="+ Add Party (Sundry Debtor / Creditor)"
                  />
                  <ErrMsg msg={errors.customer} />
                </div>
              )}
            </div>

            {/* Address + State */}
            <div className="grid grid-cols-3 gap-3">
              <div className="col-span-2">
                <label className={lbl}>
                  <span className="flex justify-between items-center">
                    <span>Address / Contact Info</span>
                    {!readOnly && (
                      <button
                        type="button"
                        onClick={openAddressModal}
                        className={`${btnI} text-gray-400 hover:text-[#005fb8]`}
                        title="Edit Contact Info"
                      >
                        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                        </svg>
                      </button>
                    )}
                  </span>
                </label>
                <input
                  type="text"
                  value={addressDisplay}
                  readOnly
                  onClick={readOnly ? undefined : openAddressModal}
                  placeholder="Auto-fills from ledger..."
                  className={`${fcRo} truncate ${!readOnly ? 'cursor-pointer' : ''}`}
                />
              </div>

              <div>
                <Combo
                  ref={stateRef}
                  label="Place of Supply *"
                  accentLabel
                  placeholder="Select State..."
                  value={stateLabel}
                  onChange={setStateLabel}
                  options={STATE_OPTIONS}
                  renderOption={(o) => o.label}
                  onSelect={(o) => {
                    setStateLabel(o.label)
                    setStateCode(o.value)
                    setErrors((p) => ({ ...p, state: '' }))
                  }}
                  disabled={readOnly}
                  error={!!errors.state}
                  onEnterMoveNext={() => salesLedgerRef.current?.focus()}
                />
                <ErrMsg msg={errors.state} />
              </div>
            </div>
          </div>

          {/* RIGHT */}
          <div className="w-1/2 flex flex-col gap-3">

            {/* Sales Ledger */}
            <div>
              <label className={`${lbl} ${errors.salesLedger ? 'text-red-500' : 'text-[#005fb8]'}`}>
                Sales Ledger *
              </label>
              <select
                ref={salesLedgerRef}
                className={errors.salesLedger ? fcErr : readOnly ? fcRo : fc}
                value={salesLedgerId || ''}
                disabled={readOnly}
                onChange={(e) => {
                  const val      = e.target.value
                  const selected = salesLedgerList.find((o) => String(o.id) === String(val))
                  if (selected) {
                    setSalesLedger(selected.displayName)
                    setSalesLedgerId(selected.id)
                    setErrors((p) => ({ ...p, salesLedger: '' }))
                  }
                }}
                onKeyDown={(e) => handleEnterKey(e, dateRef)}
              >
                <option value="">-- Select --</option>
                {salesLedgerList.map((l) => (
                  <option key={l.id} value={String(l.id)}>{l.displayName}</option>
                ))}
              </select>
              <ErrMsg msg={errors.salesLedger} />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className={`${lbl} ${errors.transDate ? 'text-red-500' : 'text-[#005fb8]'}`}>Date *</label>
                <input
                  ref={dateRef}
                  type="date"
                  value={transDate}
                  onChange={(e) => {
                    setTransDate(e.target.value)
                    setErrors((p) => ({ ...p, transDate: '' }))
                  }}
                  readOnly={readOnly}
                  className={errors.transDate ? fcErr : readOnly ? fcRo : fc}
                  onKeyDown={(e) => handleEnterKey(e, refNoRef)}
                />
                <ErrMsg msg={errors.transDate} />
              </div>
              <div>
                <label className={lbl}>Customer Ref / PO No.</label>
                <input
                  ref={refNoRef}
                  type="text"
                  value={referenceNo}
                  onChange={(e) => setReferenceNo(e.target.value)}
                  readOnly={readOnly}
                  placeholder="Optional"
                  className={`${readOnly ? fcRo : fc} uppercase font-medium`}
                />
              </div>
            </div>
          </div>
        </div>

        {/* ── Item Grid ── */}
        <div className="flex-1 overflow-auto bg-gray-50 relative">
          <div className="p-2 pb-2 min-h-full">

            {errors.grid && (
              <div className="mb-2 px-3 py-2 bg-red-50 border border-red-200 rounded text-[12px] text-red-600 font-medium flex items-center gap-2">
                <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
                </svg>
                {errors.grid}
              </div>
            )}

            <div className="mb-1.5 flex items-center justify-end">
              <button
                type="button"
                onClick={() => setGroupPickerOpen(true)}
                className="px-2.5 py-1 text-[11px] font-medium bg-white border border-blue-300 text-[#005fb8] rounded-[3px] hover:bg-blue-50 cursor-pointer inline-flex items-center gap-1"
              >
                Browse by Main Group / Inner Group / Series
              </button>
            </div>

            <table className="w-full bg-white border border-gray-300 shadow-sm" style={{ whiteSpace: 'nowrap', borderCollapse: 'collapse' }}>
              <thead>
                <tr className="bg-blue-50 border-b border-gray-300">
                  <th className="px-2 py-2 text-[12px] font-semibold text-gray-700 text-center border-r border-gray-300 w-10">#</th>
                  {config.sku && (
                    <th className="px-2 py-2 text-[12px] font-semibold text-gray-700 border-r border-gray-300 w-28">Item Code</th>
                  )}
                  <th className="px-2 py-2 text-[12px] font-semibold text-gray-700 border-r border-gray-300 min-w-[240px]">Item Name</th>
                  <th className="px-2 py-2 text-[12px] font-semibold text-gray-700 text-right border-r border-gray-300 w-20">Qty</th>
                  <th className="px-2 py-2 text-[12px] font-semibold text-gray-700 text-center border-r border-gray-300 w-16">Unit</th>
                  <th className="px-2 py-2 text-[12px] font-semibold text-gray-700 text-right border-r border-gray-300 w-24">Price/Unit</th>
                  {isRegularGST && (
                    <>
                      <th className="px-2 py-2 text-[12px] font-semibold text-gray-700 text-right border-r border-gray-300 w-20">Tax %</th>
                      <th className="px-2 py-2 text-[12px] font-semibold text-gray-700 text-right border-r border-gray-300 w-24">Tax Amt</th>
                    </>
                  )}
                  <th className="px-2 py-2 text-[12px] font-semibold text-gray-700 text-right w-28">Amount</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row, idx) => {
                  const isNegStock = row.currentStock !== null && row.currentStock < 0
                  return (
                    <tr
                      key={row.id}
                      className={`border-b border-gray-100 ${isNegStock ? 'bg-amber-50' : 'hover:bg-[#f2f7fd]'}`}
                    >
                      {/* Row # + Delete */}
                      <td className="px-1 py-1 border-r border-gray-100 align-middle">
                        <div className="flex items-center justify-between px-1 gap-1">
                          <span className="text-[11px] font-bold text-gray-400">{idx + 1}</span>
                          {!readOnly && (
                            <button
                              type="button"
                              onClick={() => removeRow(row.id)}
                              tabIndex={-1}
                              title="Delete this item row"
                              className="p-1 rounded text-red-500 hover:text-red-700 hover:bg-red-100 transition-colors flex-shrink-0"
                            >
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                              </svg>
                            </button>
                          )}
                        </div>
                      </td>

                      {/* SKU */}
                      {config.sku && (
                        <td className="px-1 py-1 border-r border-gray-100">
                          <input
                            type="text"
                            value={row.sku}
                            onChange={(e) => updateRow(row.id, 'sku', e.target.value)}
                            readOnly={readOnly}
                            placeholder="SKU"
                            className={`${gi} uppercase`}
                          />
                        </td>
                      )}

                      {/* Item Name */}
                      <td className="px-1 py-1 border-r border-gray-100">
                        <div className="flex items-center gap-1">
                          <ItemCombo
                            value={row.name}
                            readOnly={readOnly}
                            items={itemList}
                            onChange={(val) => updateRow(row.id, 'name', val)}
                            onSelect={(item) => selectItem(row.id, item)}
                          />
                          {row.currentStock !== null && row.name && !readOnly && (
                            <span className={`text-[9px] font-bold px-1 py-0.5 rounded whitespace-nowrap shrink-0 ${
                              isNegStock
                                ? 'bg-red-100 text-red-600'
                                : row.currentStock === 0
                                ? 'bg-gray-100 text-gray-500'
                                : 'bg-green-100 text-green-700'
                            }`}>
                              {row.currentStock}
                            </span>
                          )}
                          {hasItemDetails && (
                            <button
                              type="button"
                              tabIndex={-1}
                              onClick={() => openItemDetails(row.id)}
                              className={`${btnI} p-1 shrink-0 ${
                                (row.batch || row.expiry || row.remark)
                                  ? 'text-[#005fb8] bg-blue-100'
                                  : 'text-gray-300 hover:text-[#005fb8] hover:bg-blue-50'
                              }`}
                              title="Item Details (Batch/Expiry/Remark)"
                            >
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
                              </svg>
                            </button>
                          )}
                        </div>
                      </td>

                      {/* Qty */}
                      <td className="px-1 py-1 border-r border-gray-100">
                        <input
                          type="number"
                          value={row.qty}
                          onChange={(e) => updateRowWithStockCheck(row.id, 'qty', e.target.value)}
                          readOnly={readOnly}
                          min="0"
                          className={`${gi} text-right`}
                        />
                      </td>

                      {/* Unit */}
                      <td className="px-1 py-1 border-r border-gray-100">
                        <input
                          list={readOnly ? undefined : 'unit-list-sales'}
                          value={row.unit}
                          onChange={(e) => updateRow(row.id, 'unit', e.target.value)}
                          readOnly={readOnly}
                          className={`${gi} text-center`}
                        />
                      </td>

                      {/* Rate */}
                      <td className="px-1 py-1 border-r border-gray-100">
                        <input
                          type="number"
                          value={row.rate}
                          onChange={(e) => updateRow(row.id, 'rate', e.target.value)}
                          readOnly={readOnly}
                          step="0.01"
                          className={`${gi} text-right`}
                        />
                      </td>

                      {/* Tax % (only for Regular GST) */}
                      {isRegularGST && (
                        <>
                          <td className="px-1 py-1 border-r border-gray-100">
                            {readOnly ? (
                              <input
                                type="text"
                                value={row.tax + '%'}
                                readOnly
                                tabIndex={-1}
                                className={`${gi} text-right text-gray-600`}
                              />
                            ) : (
                              <select
                                value={row.tax}
                                onChange={(e) => updateRow(row.id, 'tax', e.target.value)}
                                className={`${gi} text-right cursor-pointer`}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    e.preventDefault()
                                    const nextRowIdx = idx + 1
                                    if (nextRowIdx < rows.length) {
                                      const tbody = e.target.closest('tbody')
                                      const nextRow = tbody?.children[nextRowIdx]
                                      const colIdx = config.sku ? '3' : '2'
                                      nextRow?.querySelector(`td:nth-child(${colIdx}) input`)?.focus()
                                    } else {
                                      const newRow = emptyRow()
                                      setRows((prev) => [...prev, newRow])
                                      setTimeout(() => {
                                        const tbody = e.target.closest('tbody')
                                        const lastRow = tbody?.lastElementChild
                                        const colIdx = config.sku ? '3' : '2'
                                        lastRow?.querySelector(`td:nth-child(${colIdx}) input`)?.focus()
                                      }, 50)
                                    }
                                  }
                                }}
                              >
                                {TAX_OPTIONS.map((t) => (
                                  <option key={t} value={t}>{t}%</option>
                                ))}
                              </select>
                            )}
                          </td>

                          {/* Tax Amt */}
                          <td className="px-1 py-1 border-r border-gray-100">
                            <input
                              type="text"
                              value={row.taxAmt}
                              readOnly
                              tabIndex={-1}
                              className={`${gi} text-right text-gray-500`}
                            />
                          </td>
                        </>
                      )}

                      {/* Total */}
                      <td className="px-1 py-1">
                        <input
                          type="text"
                          value={row.total}
                          readOnly
                          tabIndex={-1}
                          className={`${gi} text-right font-semibold text-[#005fb8]`}
                        />
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>

            {!readOnly && (
              <datalist id="unit-list-sales">
                <option value="NOS" /><option value="PCS" /><option value="KGS" />
                <option value="MTR" /><option value="LTR" />
              </datalist>
            )}
          </div>
        </div>

        {/* ── Footer Totals ── */}
        <div className="bg-white border-t border-gray-300 shrink-0 flex">
          {/* Left: Credit / Remark */}
          <div className="w-[55%] p-3 border-r border-gray-200 grid grid-cols-2 gap-3">
            <div>
              <label className={lbl}>Credit Days</label>
              <input
                ref={creditDaysRef}
                type="number"
                value={isCash ? 0 : creditDays}
                onChange={(e) => handleCreditDaysChange(e.target.value)}
                readOnly={isCash || readOnly}
                min="0"
                className={isCash || readOnly ? fcRo : fc}
                onKeyDown={(e) => handleEnterKey(e, dueDateRef)}
              />
            </div>
            <div>
              <label className={lbl}>Due Date</label>
              <input
                ref={dueDateRef}
                type="date"
                value={isCash ? '' : dueDate}
                onChange={(e) => {
                  setDueDate(e.target.value)
                  if (transDate && e.target.value) {
                    const inv  = new Date(transDate)
                    const due  = new Date(e.target.value)
                    const diff = Math.round((due - inv) / (1000 * 60 * 60 * 24))
                    setCreditDays(diff > 0 ? String(diff) : '0')
                  }
                }}
                readOnly={isCash || readOnly}
                className={isCash || readOnly ? fcRo : fc}
                onKeyDown={(e) => handleEnterKey(e, remarkRef)}
              />
            </div>
            <div className="col-span-2">
              <label className={lbl}>Overall Sales Remark</label>
              <textarea
                ref={remarkRef}
                value={transRemark}
                onChange={(e) => setTransRemark(e.target.value)}
                readOnly={readOnly}
                placeholder={readOnly ? '' : 'Add notes here...'}
                className={`${readOnly ? fcRo : fc} h-auto resize-vertical min-h-[44px]`}
              />
            </div>
          </div>

          {/* Right: Totals */}
          <div className="w-[45%] p-3 bg-gray-50 flex flex-col justify-center gap-1.5">
            <div className="flex justify-between items-center text-[13px] text-gray-600 px-2">
              <span>Total Items: <strong className="text-gray-900 ml-1">{totals.qty}</strong></span>
              <div className="flex items-center gap-4">
                <span>Total Taxable:</span>
                <span className="font-medium text-gray-900 w-24 text-right">{totals.sub.toFixed(2)}</span>
              </div>
            </div>
            {isRegularGST && (
              <div className="flex justify-end items-center text-[13px] text-gray-600 px-2">
                <div className="flex items-center gap-4">
                  <span>Total Tax:</span>
                  <span className="font-medium text-gray-900 w-24 text-right">{totals.tax.toFixed(2)}</span>
                </div>
              </div>
            )}
            <div className="flex justify-end items-center text-[12px] text-gray-600 px-2 bg-blue-50 p-1 border border-blue-100 rounded mt-1">
              <div className="flex items-center gap-2">
                <label className={`flex items-center gap-1 text-[12px] font-medium text-gray-700 ${readOnly ? 'cursor-default' : 'cursor-pointer'}`}>
                  <input
                    type="checkbox"
                    className="accent-[#005fb8] cursor-pointer"
                    checked={config.autoRoundOff}
                    disabled={readOnly}
                    onChange={() => toggleConfig('autoRoundOff')}
                  />
                  Auto Round-Off:
                </label>
                <input
                  type="number"
                  value={config.autoRoundOff ? totals.ro.toFixed(2) : roundOff}
                  onChange={(e) => setRoundOff(e.target.value)}
                  readOnly={config.autoRoundOff || readOnly}
                  step="0.01"
                  className={`${fc} !w-20 !h-6 text-right`}
                  style={{ backgroundColor: (config.autoRoundOff || readOnly) ? '#f5f5f5' : '#fff' }}
                />
              </div>
            </div>
            <div className="flex justify-end items-center px-2 pt-1">
              <div className="flex flex-col items-end">
                <div className="flex items-center gap-4">
                  <span className="text-[16px] font-bold text-[#005fb8]">Net Amount:</span>
                  <span className="text-[20px] font-bold text-[#005fb8] w-32 text-right">
                    ₹ {totals.net.toFixed(2)}
                  </span>
                </div>
                {gstSplitDisplay && (
                  <span className={`text-[11px] font-medium ${gstSplitDisplay.color}`}>
                    {gstSplitDisplay.text}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ═══ ACTION BAR ═══ */}
      <div className="p-3 bg-white border-t border-gray-300 flex justify-end items-center gap-3 shrink-0 shadow-[0_-2px_10px_rgba(0,0,0,0.05)]">
        <button
          type="button"
          onClick={onClose}
          disabled={saving}
          className={btnD}
        >
          {readOnly ? 'Close' : 'Cancel'}
        </button>
        {!readOnly && (
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className={`${btnP} px-6 ${saving ? 'opacity-60 cursor-not-allowed' : ''}`}
          >
            {saving ? 'Saving...' : isEditMode ? 'Update (F2)' : 'Save (F2)'}
          </button>
        )}
      </div>

      {/* ═══ ADDRESS MODAL ═══ */}
      {addressModal && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center"
          style={{ backgroundColor: 'rgba(0,0,0,0.4)', backdropFilter: 'blur(2px)' }}
        >
          <div className="bg-white rounded-md shadow-2xl w-[400px] flex flex-col">
            <div className="px-5 py-3 border-b border-gray-200 flex justify-between items-center bg-gray-50 rounded-t-md">
              <h3 className="font-bold text-[#005fb8]">
                {readOnly ? 'Contact Info' : 'Edit Contact Info'}
              </h3>
              <button
                onClick={() => setAddressModal(false)}
                className="text-gray-400 hover:text-gray-700 p-1 rounded hover:bg-gray-100"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="p-5">
              <label className={lbl}>Full Address &amp; Contact Info</label>
              <textarea
                value={addressModalVal}
                onChange={(e) => setAddressModalVal(e.target.value)}
                readOnly={readOnly}
                placeholder={readOnly ? '' : 'Enter complete address and contact details...'}
                autoFocus
                className={`${readOnly ? fcRo : fc} min-h-[100px] h-auto resize-vertical`}
              />
            </div>
            <div className="p-4 border-t border-gray-200 bg-gray-50 rounded-b-md flex justify-end gap-3">
              <button onClick={() => setAddressModal(false)} className={btnD}>
                {readOnly ? 'Close' : 'Cancel'}
              </button>
              {!readOnly && (
                <button onClick={saveAddress} className={`${btnP} px-6`}>
                  Update Info
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ═══ ITEM DETAILS MODAL ═══ */}
      {itemModal && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center"
          style={{ backgroundColor: 'rgba(0,0,0,0.4)', backdropFilter: 'blur(2px)' }}
        >
          <div className="bg-white rounded-md shadow-2xl w-[420px] flex flex-col">
            <div className="px-5 py-3 border-b border-gray-200 flex justify-between items-center bg-gray-50 rounded-t-md">
              <h3 className="font-bold text-[#005fb8]">Item Extra Details</h3>
              <button
                onClick={() => setItemModal(false)}
                className="text-gray-400 hover:text-gray-700 p-1 rounded hover:bg-gray-100"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="p-5 flex flex-col gap-4">
              <div className="bg-blue-50 text-[#005fb8] px-3 py-2 rounded border border-blue-100 font-semibold text-[13px]">
                {activeItemModalRow?.name || 'Unknown Item'}
              </div>
              <div className="grid grid-cols-2 gap-4">
                {config.batch && (
                  <div>
                    <label className={lbl}>Batch Code</label>
                    <input
                      type="text"
                      value={modalBatch}
                      onChange={(e) => setModalBatch(e.target.value)}
                      readOnly={readOnly}
                      autoFocus
                      placeholder={readOnly ? '' : 'Enter Batch'}
                      className={readOnly ? fcRo : fc}
                    />
                  </div>
                )}
                {config.expiry && (
                  <div>
                    <label className={lbl}>Warranty / Expiry Date</label>
                    <input
                      type="date"
                      value={modalExpiry}
                      onChange={(e) => setModalExpiry(e.target.value)}
                      readOnly={readOnly}
                      className={readOnly ? fcRo : fc}
                    />
                  </div>
                )}
              </div>
              {config.remark && (
                <div>
                  <label className={lbl}>Item Remark</label>
                  <textarea
                    value={modalRemark}
                    onChange={(e) => setModalRemark(e.target.value)}
                    readOnly={readOnly}
                    placeholder={readOnly ? '' : 'Add specific notes...'}
                    className={`${readOnly ? fcRo : fc} min-h-[60px] h-auto resize-vertical`}
                  />
                </div>
              )}
            </div>
            <div className="p-4 border-t border-gray-200 bg-gray-50 rounded-b-md flex justify-end gap-3">
              <button onClick={() => setItemModal(false)} className={btnD}>
                {readOnly ? 'Close' : 'Cancel'}
              </button>
              {!readOnly && (
                <button onClick={saveItemDetails} className={`${btnP} px-6`}>
                  Save Details
                </button>
              )}
            </div>
          </div>
        </div>
      )}
      <QuickPartyDrawer
        isOpen={quickPartyOpen}
        onClose={() => setQuickPartyOpen(false)}
        companyId={companyId}
        defaultGroup="Sundry Debtors"
        onCreated={(created) => {
          setLedgerList((prev) => [created, ...prev])
          setCustomerName(created.name)
          setCustomerId(created.id)
          const combined = [created.address, created.mobile || created.contactPerson].filter(Boolean).join('\n')
          setAddressFull(combined)
          setAddressDisplay(combined.replace(/\n/g, ', '))
          const stateName = getStateNameFromCode(created.state)
          setStateLabel(stateName)
          setStateCode(created.state || '')
          if (created.creditDays && !isCash) handleCreditDaysChange(created.creditDays)
          setErrors((p) => ({ ...p, customer: '' }))
        }}
      />

      <DynamicItemPicker
        isOpen={groupPickerOpen}
        onClose={() => setGroupPickerOpen(false)}
        companyId={companyId}
        items={itemList}
        priceMode="sales"
        onSelectItem={(item) => {
          const target = rows.find((r) => !r.name) || rows[rows.length - 1]
          if (target) selectItem(target.id, item)
        }}
      />
    </div>
  )
}

export default SalesMasterAdd
import React, { useState, useRef, useEffect, useCallback, useMemo, forwardRef, useImperativeHandle } from 'react'
import { useSettingsStore } from '../../store/settingsStore'
import { useCompanyStore } from '../../store/companyStore'
import { getItems } from '../../services/itemApi'
import DynamicItemPicker from '../../components/common/DynamicItemPicker'
import { getLedgers } from '../../services/ledgerApi'
import {
  createPurchase,
  updatePurchase,
  getPurchases,
  getNextInwardNo,
  checkInwardNoExists,
} from '../../services/purchaseApi'
import { toast, ToastContainer } from 'react-toastify'
import 'react-toastify/dist/ReactToastify.css'
import QuickPartyDrawer from '../../components/common/QuickPartyDrawer'
import PurchaseBillScanModal from '../../components/common/PurchaseBillScanModal'

// ── Constants ─────────────────────────────────────────────────────────────────

const TAX_OPTIONS       = [0, 5, 12, 18, 28]
const INWARD_PREFIXES   = ['P-', 'PUR/', 'IN-']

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

const validateHsn = (val) => {
  if (!val) return true
  const digits = val.trim()
  if (!/^\d+$/.test(digits)) return false
  return digits.length === 4 || digits.length === 6 || digits.length === 8
}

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

const fc   = 'w-full border border-[#ccc] rounded-[3px] px-2 text-[13px] outline-none bg-white h-[26px] focus:border-[#005fb8] focus:shadow-[0_0_0_1px_rgba(0,95,184,0.2)] transition-colors'
const fcRo = 'w-full border border-[#ddd] rounded-[3px] px-2 text-[13px] outline-none bg-[#f5f5f5] text-[#888] h-[26px] cursor-default'
const fcErr= 'w-full border border-red-400 rounded-[3px] px-2 text-[13px] outline-none bg-white h-[26px] focus:border-red-500 focus:shadow-[0_0_0_1px_rgba(239,68,68,0.2)] transition-colors'
const lbl  = 'block text-[11px] text-[#555] mb-0.5 font-semibold'
const gi   = 'w-full border border-transparent bg-transparent px-1 text-[12px] h-[22px] outline-none rounded-[2px] transition-all focus:border-[#005fb8] focus:bg-white focus:shadow-[0_0_0_1px_rgba(0,95,184,0.2)]'
const btn  = 'px-3.5 py-1 text-xs rounded-[3px] cursor-pointer font-medium inline-flex items-center gap-1.5 transition-all h-[28px] border'
const btnP = `${btn} bg-[#005fb8] text-white hover:bg-[#004a91] border-transparent`
const btnD = `${btn} bg-white text-[#333] border-[#ccc] hover:bg-[#f0f0f0]`
const btnI = 'p-1 rounded-[3px] cursor-pointer inline-flex items-center justify-center text-[#666] hover:bg-[#e5e5e5] hover:text-[#005fb8] border-none bg-transparent transition-colors'

// ── Combo (with forwardRef + Enter key support) ──────────────────────────────

const Combo = forwardRef(({
  label, accentLabel, placeholder, value, onChange,
  options, renderOption, onSelect, disabled = false, error = false,
  onBlur, onEnterMoveNext, onAddNew, addNewLabel = '+ Add New Party',
}, ref) => {
  const [open, setOpen]     = useState(false)
  const [search, setSearch] = useState(value)
  const [highlightIdx, setHighlightIdx] = useState(-1)
  const wrapRef             = useRef(null)
  const inputRef            = useRef(null)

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

  const handleBlur = (e) => {
    setTimeout(() => {
      if (!wrapRef.current?.contains(document.activeElement)) {
        onBlur?.()
      }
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
          <svg
            className={`w-4 h-4 absolute right-1.5 top-1.5 pointer-events-none text-[#888] transition-transform ${open ? 'rotate-180' : ''}`}
            fill="none" stroke="currentColor" viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
          </svg>
        )}
      </div>
      {open && !disabled && (filtered.length > 0 || onAddNew) && (
        <div className="absolute left-0 right-0 top-full mt-0.5 max-h-[220px] overflow-y-auto bg-white border border-[#ccc] rounded-[3px] shadow-lg z-[100]">
          {filtered.map((o, i) => (
            <div
              key={i}
              className={`px-2 py-1.5 text-[13px] cursor-pointer border-b border-[#f0f0f0] ${
                i === highlightIdx ? 'bg-[#f0f7ff] text-[#005fb8]' : 'text-[#333] hover:bg-[#f0f7ff]'
              }`}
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

// ── ItemCombo (with forwardRef + Enter key support) ──────────────────────────

const ItemCombo = forwardRef(({ value, onChange, onSelect, readOnly, items = [], onEnterMoveNext }, ref) => {
  const [open, setOpen] = useState(false)
  const [highlightIdx, setHighlightIdx] = useState(-1)
  const wrapRef         = useRef(null)
  const inputRef        = useRef(null)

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
              className={`px-2 py-1.5 text-[13px] cursor-pointer border-b border-[#f0f0f0] relative group ${
                i === highlightIdx ? 'bg-[#f0f7ff] text-[#005fb8]' : 'text-[#333] hover:bg-[#f0f7ff]'
              }`}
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
                    ₹{it.purchasePrice || it.salesPrice || '0.00'}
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

// ── Error label ───────────────────────────────────────────────────────────────

const ErrMsg = ({ msg }) =>
  msg ? <p className="text-[10px] text-red-500 mt-0.5 font-medium">{msg}</p> : null

// ── Map API record back to form state (for edit/view) ─────────────────────────

const mapRecordToForm = (record) => {
  if (!record) return null
  const pt = record.purchaseTransaction || {}

  let parsedStateCode = ''
  let parsedStateLabel = ''

  if (pt.stateCode) {
    parsedStateCode = pt.stateCode
    const stateOption = STATE_OPTIONS.find(s => s.value === pt.stateCode.split('-')[0])
    parsedStateLabel = stateOption ? stateOption.label : pt.stateLabel || ''
  } else if (pt.stateLabel) {
    parsedStateLabel = pt.stateLabel
  }

  return {
    id: record.id,
    ledgerId:         record.crLedgerId || null,
    ledger:           record.crLedger?.name || '',
    address:          pt.addressFull?.replace(/\n/g, ', ') || '',
    addressFull:      pt.addressFull || '',
    stateLabel:       parsedStateLabel,
    stateCode:        parsedStateCode,
    purchaseLedgerId: record.drLedgerId || null,
    purchaseLedger:   record.drLedger?.name || '',
    hsnCode:          pt.hsnCode    || '',
    invDate:          record.transDate   || '',
    invoiceNo:        record.docNo       || '',
    creditDays:       pt.creditDays || '0',
    dueDate:          pt.dueDate    || '',
    overallRemark:    record.transRemark || '',
    billTotal:        pt.billTotal  || '',
    inwardNo:         record.inwardNo || '',
    isCash:           pt.isCash || false,
    roundOff:         pt.roundOff || 0,
    manualPartyName:  pt.manualPartyName || '',
    isManualLedger:   !!(pt.manualPartyName && !record.crLedgerId),
    rows: (record.transItems || []).map((ti) => ({
      id:       Math.random(),
      itemId:   ti.itemId   || null,
      sku:      ti.itemSku  || '',
      name:     ti.itemName || '',
      unit:     ti.itemUom  || 'NOS',
      qty:      String(ti.itemQty    || 1),
      rate:     String(ti.itemRate   || '0.00'),
      tax:      String(ti.itemTaxrate || '0'),
      taxAmt:   String(ti.itemTaxAmt || '0.00'),
      total:    String(ti.itemTotal  || '0.00'),
      batch:    ti.itemBatch  || '',
      expiry:   ti.itemExpiry || '',
      remark:   ti.itemRemark || '',
      currentStock: null,
    })),
  }
}

// ── Main Component ────────────────────────────────────────────────────────────

const PurchaseMasterAdd = ({
  onClose,
  onSave,
  initialData    = null,
  readOnly       = false,
  showDeleteAction = false,
  onDelete       = null,
}) => {
  const isReadOnly = false

  const today = new Date().toISOString().split('T')[0]
  const { currentCompany } = useCompanyStore()
  const companyId      = currentCompany?.id
  const companyValidTo = currentCompany?.validTo || ''
  const companyRegType = currentCompany?.regType || 'Regular'
  const isRegularGST   = companyRegType === 'Regular'

  const rawSettings = useSettingsStore((s) => s.config)
  const settings = useMemo(() => ({
    sku:          rawSettings.showSku,
    batch:        rawSettings.showBatch,
    expiry:       rawSettings.showExpiry,
    remark:       rawSettings.showRemark,
    negStock:     rawSettings.allowNegativeStock,
    negStockWarn: rawSettings.negativeStockWarning,
    merge:        rawSettings.mergeSimilarItems,
    autoOpen:     rawSettings.autoOpenItemDetails,
    roundOff:     true,
    inwardPrefix: rawSettings.inwardPrefix || 'P-',
    inwardStartSeq: rawSettings.inwardStartSeq || '1001',
  }), [rawSettings])
  const getPrefixList = useSettingsStore((s) => s.getPrefixList)
  const inwardPrefixList = useMemo(
    () => getPrefixList('inwardPrefixes', 'inwardPrefix'),
    [rawSettings, getPrefixList]
  )

  const config = useMemo(() => ({
    sku:          settings.sku,
    batch:        settings.batch,
    expiry:       settings.expiry,
    remark:       settings.remark,
    negStock:     settings.negStock,
    negStockWarn: settings.negStockWarn,
    merge:        settings.merge,
    autoOpen:     settings.autoOpen,
  }), [settings])

  // ── Refs for Enter key navigation ─────────────────────────────────────────
  const ledgerRef         = useRef(null)
  const addressBtnRef     = useRef(null)
  const stateRef          = useRef(null)
  const purchaseLedgerRef = useRef(null)
  const dateRef           = useRef(null)
  const invoiceRef        = useRef(null)
  const creditDaysRef     = useRef(null)
  const dueDateRef        = useRef(null)
  const remarkRef         = useRef(null)
  const billTotalRef      = useRef(null)

  const headerFieldOrder = useMemo(() => [
    ledgerRef, stateRef, purchaseLedgerRef, dateRef, invoiceRef
  ], [])

  const focusNextHeaderField = useCallback((currentRef) => {
    const idx = headerFieldOrder.indexOf(currentRef)
    if (idx >= 0 && idx < headerFieldOrder.length - 1) {
      const nextRef = headerFieldOrder[idx + 1]
      if (nextRef?.current?.focus) {
        nextRef.current.focus()
      } else if (nextRef?.current) {
        nextRef.current.focus?.()
      }
    }
  }, [headerFieldOrder])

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
      } catch {
        // silently fail
      } finally {
        setApiLoading(false)
      }
    }
    load()
  }, [companyId])

  // ── Party ledgers (Sundry Creditors & Sundry Debtors) ────────────────────
  const partyLedgers = useMemo(() =>
    ledgerList.filter((l) =>
      l.group?.toLowerCase().includes('sundry creditors') ||
      l.group?.toLowerCase().includes('sundry debtors')
    )
  , [ledgerList])

  // ── Purchase ledgers (dynamic from Ledger Master under Purchase group) ───
  const purchaseLedgerList = useMemo(() =>
    ledgerList
      .filter((l) => l.group?.toLowerCase().includes('purchase'))
      .map((l) => ({ id: l.id, displayName: l.name }))
  , [ledgerList])

  // ── Cash ledger ───────────────────────────────────────────────────────────
  const cashLedger = useMemo(() =>
    ledgerList.find((l) =>
      (l.name?.toLowerCase().includes('cash') && l.name?.toLowerCase().includes('hand')) ||
      l.name?.toLowerCase() === 'cash'
    )
  , [ledgerList])

  // ── Parse initialData ─────────────────────────────────────────────────────
  const parsed = useMemo(() => initialData ? mapRecordToForm(initialData) : null, [initialData])

  // ── Inward No ─────────────────────────────────────────────────────────────
  const parseInward = (s) => {
    if (!s) return { prefix: settings.inwardPrefix, seq: '' }
    const match = s.match(/^([^0-9]*)([0-9].*)$/)
    return match ? { prefix: match[1] || settings.inwardPrefix, seq: match[2] } : { prefix: settings.inwardPrefix, seq: s }
  }
  const parsedInward = parseInward(parsed?.inwardNo)

  const [inwardPrefix,  setInwardPrefix]  = useState(parsedInward.prefix)
  const [inwardSeq,     setInwardSeq]     = useState(parsedInward.seq)
  const [inwardEditing, setInwardEditing] = useState(false)
  const [inwardError,   setInwardError]   = useState('')
  const [maxInwardSeq,  setMaxInwardSeq]  = useState(0)

  const inwardSeqInputRef = useRef(null)

  useEffect(() => {
    if (initialData?.id || !companyId) return
    const fetchNext = async () => {
      try {
        const result = await getNextInwardNo(companyId, inwardPrefix, settings.inwardStartSeq)
        setInwardSeq(String(result.nextSeq))
        setMaxInwardSeq(result.maxSeq || 0)
      } catch {
        setInwardSeq(settings.inwardStartSeq || '1001')
        setMaxInwardSeq(0)
      }
    }
    fetchNext()
  }, [companyId, inwardPrefix, initialData?.id, settings.inwardStartSeq])

  // ── Round-off ─────────────────────────────────────────────────────────────
  const [roundOffAuto,   setRoundOffAuto]   = useState(true)
  const [roundOffManual, setRoundOffManual] = useState(
    parsed?.roundOff ? String(parsed.roundOff) : '0.00'
  )

  // ── Form fields ───────────────────────────────────────────────────────────
  const [isCash,           setIsCash]           = useState(parsed?.isCash || false)
  const [isManualLedger,   setIsManualLedger]   = useState(parsed?.isManualLedger || false)
  const [manualPartyName,  setManualPartyName]  = useState(parsed?.manualPartyName || '')
  const [ledgerId,         setLedgerId]         = useState(parsed?.ledgerId || null)
  const [ledger,           setLedger]           = useState(parsed?.ledger  || '')
  const [address,          setAddress]          = useState(parsed?.address || '')
  const [addressFull,      setAddressFull]      = useState(parsed?.addressFull || '')
  const [stateLabel,       setStateLabel]       = useState(parsed?.stateLabel || '')
  const [stateCode,        setStateCode]        = useState(parsed?.stateCode  || '')
  const [purchaseLedgerId, setPurchaseLedgerId] = useState(parsed?.purchaseLedgerId || null)
  const [purchaseLedger,   setPurchaseLedger]   = useState(parsed?.purchaseLedger   || '')
  const [invDate,          setInvDate]          = useState(parsed?.invDate  || today)
  const [invoiceNo,        setInvoiceNo]        = useState(parsed?.invoiceNo || '')
  const [creditDays,       setCreditDays]       = useState(parsed?.creditDays || '0')
  const [dueDate,          setDueDate]          = useState(parsed?.dueDate  || '')
  const [overallRemark,    setOverallRemark]    = useState(parsed?.overallRemark || '')
  const [billTotal,        setBillTotal]        = useState(parsed?.billTotal || '')

  // ── NEW EFFECT: Auto select Local Purchase option on load ───────────────────
  useEffect(() => {
    if (!purchaseLedgerId && purchaseLedgerList.length > 0) {
      const defaultOption = purchaseLedgerList[0] // Selects Local Purchase
      setPurchaseLedgerId(defaultOption.id)
      setPurchaseLedger(defaultOption.displayName)
    }
  }, [purchaseLedgerList, purchaseLedgerId])

  // ── Grid ──────────────────────────────────────────────────────────────────
  const [rows, setRows] = useState(() => {
    if (parsed?.rows?.length) return parsed.rows
    return [emptyRow()]
  })

  // ── Validation errors ─────────────────────────────────────────────────────
  const [errors,    setErrors]    = useState({})
  const [saving,    setSaving]    = useState(false)
  const [saveError, setSaveError] = useState('')

  // ── Delete confirmation modal ─────────────────────────────────────────────
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)

  // ── Modals ────────────────────────────────────────────────────────────────
  const [quickPartyOpen, setQuickPartyOpen] = useState(false)
  const [billScanOpen,   setBillScanOpen]   = useState(false)
  const [groupPickerOpen, setGroupPickerOpen] = useState(false)
  const [addressModal,    setAddressModal]    = useState(false)
  const [addressModalVal, setAddressModalVal] = useState('')
  const [itemModal,       setItemModal]       = useState(false)
  const [itemModalRowId,  setItemModalRowId]  = useState(null)
  const [modalBatch,      setModalBatch]      = useState('')
  const [modalExpiry,     setModalExpiry]     = useState('')
  const [modalRemark,     setModalRemark]     = useState('')

  // ── Totals ────────────────────────────────────────────────────────────────
  const totals = useMemo(() => {
    let qty = 0, sub = 0, tax = 0
    rows.forEach((r) => {
      const q  = parseFloat(r.qty)  || 0
      const rt = parseFloat(r.rate) || 0
      const tx = isRegularGST ? (parseFloat(r.tax) || 0) : 0
      const base   = q * rt
      const taxAmt = base * (tx / 100)
      qty += q; sub += base; tax += taxAmt
    })
    const ro = roundOffAuto
      ? (() => {
          const raw = sub + tax
          const dec = raw - Math.floor(raw)
          return dec >= 0.5
            ? parseFloat((1 - dec).toFixed(2))
            : parseFloat((-dec).toFixed(2))
        })()
      : (parseFloat(roundOffManual) || 0)
    return { qty, sub, tax, ro, net: sub + tax + ro }
  }, [rows, roundOffAuto, roundOffManual, isRegularGST])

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
    if (config.merge) {
      const existing = rows.find((r) => r.name === item.name && r.id !== rowId)
      if (existing) {
        setRows((prev) => prev.map((r) => {
          if (r.id === existing.id) return calcRow({ ...r, qty: String(parseFloat(r.qty) + 1) })
          if (r.id === rowId)       return { ...r, name: '', sku: '', itemId: null }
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
          hsn:          item.hsn  || '',
          rate:         item.purchasePrice || item.salesPrice || '0.00',
          tax:          item.gst  || '0',
          qty:          '1',
          currentStock: item.currentStock ?? null,
        })
      })
      if (prev[prev.length - 1].id === rowId) updated.push(emptyRow())
      return updated
    })

    if (config.autoOpen && (config.batch || config.expiry || config.remark)) {
      setTimeout(() => {
        setItemModalRowId(rowId)
        setModalBatch('')
        setModalExpiry('')
        setModalRemark('')
        setItemModal(true)
      }, 0)
    }
  }, [rows, config])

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

  // ── Credit days ───────────────────────────────────────────────────────────
  const handleCreditDaysChange = (val) => {
    setCreditDays(val)
    const d    = new Date(invDate)
    const days = parseInt(val) || 0
    if (days > 0 && !isNaN(d)) {
      d.setDate(d.getDate() + days)
      const computed = d.toISOString().split('T')[0]
      if (companyValidTo && computed > companyValidTo) {
        setDueDate(companyValidTo)
        toast.warn(`Due date capped at company validity: ${companyValidTo}`)
      } else {
        setDueDate(computed)
      }
    } else {
      setDueDate('')
    }
  }

  // ── Address modal ─────────────────────────────────────────────────────────
  const openAddressModal = () => { setAddressModalVal(addressFull); setAddressModal(true) }
  const saveAddress = () => {
    setAddressFull(addressModalVal)
    setAddress(addressModalVal.replace(/\n/g, ', '))
    setAddressModal(false)
  }

  // ── Cash toggle ───────────────────────────────────────────────────────────
  const handleCashToggle = (v) => {
    setIsCash(v)
    if (v) {
      if (!isManualLedger && cashLedger) {
        setLedger(cashLedger.name)
        setLedgerId(cashLedger.id)
        const combined = [cashLedger.address, cashLedger.mobile]
          .filter(Boolean).join('\n')
        setAddressFull(combined)
        setAddress(combined.replace(/\n/g, ', '))
        const stateName = getStateNameFromCode(cashLedger.state)
        setStateLabel(stateName)
        setStateCode(cashLedger.state || '')
      }
      setCreditDays('0')
      setDueDate('')
    } else {
      setIsManualLedger(false)
      setManualPartyName('')
      if (cashLedger && ledgerId === cashLedger.id) {
        setLedger('')
        setLedgerId(null)
        setAddress('')
        setAddressFull('')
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
      setLedger('')
      setLedgerId(null)
      setManualPartyName('')
      setAddress('')
      setAddressFull('')
      setStateLabel('')
      setStateCode('')
      setErrors((p) => ({ ...p, ledger: '' }))
    } else {
      setManualPartyName('')
      if (cashLedger) {
        setLedger(cashLedger.name)
        setLedgerId(cashLedger.id)
        const combined = [cashLedger.address, cashLedger.mobile]
          .filter(Boolean).join('\n')
        setAddressFull(combined)
        setAddress(combined.replace(/\n/g, ', '))
        const stateName = getStateNameFromCode(cashLedger.state)
        setStateLabel(stateName)
        setStateCode(cashLedger.state || '')
      }
    }
  }

  // ── GST split ─────────────────────────────────────────────────────────────
  const gstSplit = useMemo(() => {
    if (!isRegularGST || totals.tax <= 0) return null
    const companyStateCode = currentCompany?.stateCode?.split('-')[0]
    const partyStateCode   = stateCode?.split('-')[0]
    if (partyStateCode && partyStateCode === companyStateCode) {
      const h = (totals.tax / 2).toFixed(2)
      return { text: `Includes ₹${h} CGST & ₹${h} SGST`, color: 'text-green-600' }
    }
    if (stateCode) return { text: `Includes ₹${totals.tax.toFixed(2)} IGST`, color: 'text-blue-600' }
    return { text: 'Select State to preview GST split', color: 'text-red-500' }
  }, [totals.tax, stateCode, currentCompany, isRegularGST])

  const hsnError = ''

  // ── Immediate field validation (onBlur) ───────────────────────────────────
  const validateField = useCallback((field) => {
    switch (field) {
      case 'ledger':
        if (!isManualLedger && !ledgerId && !ledger.trim()) {
          setErrors((p) => ({ ...p, ledger: 'Party Ledger is required' }))
        } else if (isManualLedger && !manualPartyName.trim()) {
          setErrors((p) => ({ ...p, ledger: 'Party description is required' }))
        }
        break
      case 'purchaseLedger':
        if (!purchaseLedgerId) {
          setErrors((p) => ({ ...p, purchaseLedger: 'Purchase Ledger is required' }))
        }
        break
      case 'invoiceNo':
        if (!invoiceNo.trim()) {
          setErrors((p) => ({ ...p, invoiceNo: 'Invoice No is required' }))
        }
        break
      case 'invDate':
        if (!invDate) {
          setErrors((p) => ({ ...p, invDate: 'Date is required' }))
        }
        break
      case 'dueDate':
        if (dueDate) {
          if (dueDate < invDate) {
            setErrors((p) => ({ ...p, dueDate: 'Due date cannot be before invoice date' }))
          } else if (companyValidTo && dueDate > companyValidTo) {
            setErrors((p) => ({ ...p, dueDate: `Due date cannot exceed company validity (${companyValidTo})` }))
          }
        }
        break
      default:
        break
    }
  }, [ledgerId, ledger, isManualLedger, manualPartyName, purchaseLedgerId, invoiceNo, invDate, dueDate, companyValidTo])

  // ── Validate all ──────────────────────────────────────────────────────────
  const validate = () => {
    const e = {}
    if (isManualLedger) {
      if (!manualPartyName.trim()) e.ledger = 'Party description is required'
    } else {
      if (!ledgerId && !ledger.trim()) e.ledger = 'Party Ledger is required'
    }
    if (!purchaseLedgerId)               e.purchaseLedger = 'Purchase Ledger is required'
    if (!invoiceNo.trim())               e.invoiceNo = 'Invoice No is required'
    if (!invDate)                        e.invDate   = 'Date is required'
    if (dueDate) {
      if (dueDate < invDate) e.dueDate = 'Due date cannot be before invoice date'
      if (companyValidTo && dueDate > companyValidTo)
        e.dueDate = `Due date cannot exceed company validity (${companyValidTo})`
    }
    const validRows = rows.filter(
      (r) => r.name.trim() && (parseFloat(r.qty) || 0) > 0 && (parseFloat(r.rate) || 0) > 0
    )
    if (!validRows.length)
      e.grid = 'At least one item with Name, Qty > 0 and Rate > 0 is required'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  // ── Inward display/edit helpers ───────────────────────────────────────────
  const showInwardEdit = () => {
    setInwardEditing(true)
    setInwardError('')
    setTimeout(() => inwardSeqInputRef.current?.focus(), 30)
  }

  const saveInward = () => {
    const seqNum = parseInt(inwardSeq) || 0
    if (!inwardSeq.trim()) {
      setInwardError('Inward No sequence cannot be empty.')
      return
    }
    if (seqNum <= 0) {
      setInwardError('Inward No must be greater than 0.')
      return
    }
    if (!initialData?.id && seqNum < maxInwardSeq) {
      setInwardError(`Cannot be less than current max (${inwardPrefix}${maxInwardSeq}).`)
      return
    }
    setInwardError('')
    setInwardEditing(false)
  }

  const cancelInwardEdit = () => {
    setInwardEditing(false)
    setInwardError('')
  }

  // ── Save ──────────────────────────────────────────────────────────────────
  const handleSave = async () => {
    if (!validate()) {
      toast.warn('Please fix the highlighted errors before saving.')
      return
    }

    const fullInward = `${inwardPrefix}${inwardSeq}`
    const seqNum     = parseInt(inwardSeq) || 0

    if (!initialData?.id && seqNum < maxInwardSeq) {
      toast.error(`Inward No cannot be less than current maximum (${inwardPrefix}${maxInwardSeq})`)
      return
    }

    if (!initialData?.id) {
      try {
        const exists = await checkInwardNoExists(companyId, fullInward)
        if (exists) {
          toast.error(`Inward No "${fullInward}" already exists. Please use a different number.`)
          return
        }
      } catch {
        // proceed
      }
    }

    setSaving(true)
    setSaveError('')

    const validRows = rows.filter(
      (r) => r.name.trim() && (parseFloat(r.qty) || 0) > 0
    )

    const payload = {
      companyId,
      transType:   'Purchase',
      docNo:       invoiceNo.trim(),
      transDate:   invDate,
      crLedgerId:  isManualLedger ? null : ledgerId,
      drLedgerId:  purchaseLedgerId,
      inwardNo:    fullInward,
      transRemark: overallRemark,
      netAmount:   totals.net,
      creditDays,
      dueDate,
      roundOff:    totals.ro,
      billTotal,
      stateCode,
      stateLabel,
      addressFull,
      isCash,
      manualPartyName: isManualLedger ? manualPartyName.trim() : null,
      items: validRows.map((r) => ({
        itemId:      r.itemId || null,
        itemName:    r.name,
        itemSku:     r.sku,
        itemUom:     r.unit,
        itemHsn:     r.hsn || r.itemHsn || null,
        itemQty:     parseFloat(r.qty)    || 0,
        itemRate:    parseFloat(r.rate)   || 0,
        itemTaxrate: parseFloat(r.tax)    || 0,
        itemTaxAmt:  parseFloat(r.taxAmt) || 0,
        itemTotal:   parseFloat(r.total)  || 0,
        itemBatch:   r.batch  || null,
        itemExpiry:  r.expiry || null,
        itemRemark:  r.remark || null,
      })),
    }

    try {
      if (initialData?.id) {
        await updatePurchase(initialData.id, payload)
        toast.success('Purchase updated successfully!')
      } else {
        await createPurchase(payload)
        toast.success('Purchase saved successfully!')
      }
      setTimeout(() => onSave?.(), 800)
    } catch (err) {
      setSaveError(err.message || 'Save failed. Please try again.')
      toast.error(err.message || 'Save failed.')
    } finally {
      setSaving(false)
    }
  }

  // ── Keyboard shortcuts ────────────────────────────────────────────────────
  useEffect(() => {
    const handler = (e) => {
      if (e.key === 'Escape') {
        if (showDeleteConfirm) { setShowDeleteConfirm(false); return }
        if (itemModal)    { setItemModal(false);    return }
        if (addressModal) { setAddressModal(false); return }
        onClose()
        return
      }
      if (e.key === 'F2' && !itemModal && !addressModal && !readOnly && !showDeleteConfirm) {
        e.preventDefault()
        handleSave()
      }
    }
    document.addEventListener('keydown', handler)
    return () => document.removeEventListener('keydown', handler)
  }, [itemModal, addressModal, rows, ledger, invoiceNo, readOnly, saving, showDeleteConfirm])

  const activeItemModalRow = rows.find((r) => r.id === itemModalRowId)
  const hasItemDetails     = config.batch || config.expiry || config.remark

  // ── Generic Enter handler for non-combo inputs ────────────────────────────
  const handleEnterKey = (e, nextRef) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      if (nextRef?.current?.focus) {
        nextRef.current.focus()
      }
    }
  }

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <>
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

      <div className="flex-1 flex flex-col overflow-hidden">

        {/* ── TOP BAR ─────────────────────────────────────────────────────── */}
        <div className="px-4 py-2 bg-white border-b border-[#d1d1d1] flex items-center justify-between shrink-0 shadow-sm z-20">
          <div className="flex items-center gap-4 flex-wrap">
            <button
              type="button"
              onClick={onClose}
              className="flex items-center gap-1.5 px-2.5 py-1 text-[12px] font-medium text-gray-700 bg-white border border-gray-300 rounded-[3px] hover:bg-gray-50 h-[28px] cursor-pointer"
              title="Back to Purchase Master"
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
              </svg>
              Back
            </button>
            <span className="text-[17px] font-bold text-[#005fb8]">
              {readOnly && showDeleteAction
                ? 'Delete Purchase'
                : readOnly
                ? 'View Purchase'
                : initialData?.id
                ? 'Edit Purchase'
                : 'Purchase Entry'}
            </span>
            <div className="h-5 w-px bg-gray-300" />

            {/* Cash Toggle */}
            {!readOnly && (
              <label className="flex items-center gap-2 text-[13px] font-semibold text-gray-700 cursor-pointer select-none">
                <span className="relative inline-block w-[34px] h-[18px]">
                  <input
                    type="checkbox"
                    className="opacity-0 w-0 h-0 absolute"
                    checked={isCash}
                    onChange={(e) => handleCashToggle(e.target.checked)}
                  />
                  <span
                    className="absolute inset-0 rounded-full transition-colors duration-200"
                    style={{ backgroundColor: isCash ? '#005fb8' : '#ccc' }}
                  />
                  <span
                    className="absolute w-[14px] h-[14px] bg-white rounded-full top-[2px] transition-transform duration-200"
                    style={{ left: isCash ? '18px' : '2px' }}
                  />
                </span>
                Cash
              </label>
            )}

            {!readOnly && (
              <button
                type="button"
                onClick={() => setBillScanOpen(true)}
                className="px-2.5 py-1 text-[11px] font-semibold rounded-[3px] bg-emerald-50 text-emerald-700 border border-emerald-300 hover:bg-emerald-600 hover:text-white transition-colors inline-flex items-center gap-1"
                title="Upload any GST Purchase Bill PDF or Image to auto-fill party, invoice, and items"
              >
                Upload Purchase Bill (PDF)
              </button>
            )}

            {readOnly && (
              <span className={`px-2 py-0.5 text-[11px] font-bold rounded-full border uppercase ${
                isCash
                  ? 'bg-blue-100 text-blue-800 border-blue-200'
                  : 'bg-purple-100 text-purple-800 border-purple-200'
              }`}>
                {isCash ? '💵 Cash' : '🏦 Credit'}
              </span>
            )}

            {saveError && (
              <span className="text-[12px] text-red-600 font-medium bg-red-50 border border-red-200 px-2 py-0.5 rounded">
                {saveError}
              </span>
            )}
          </div>

          {/* ── Inward No ─────────────────────────────────────────────────── */}
          <div className="flex items-center gap-2 shrink-0 flex-wrap">
            {!inwardEditing ? (
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-bold text-green-800 uppercase tracking-wide whitespace-nowrap">
                  INWARD NO
                </span>
                <div className="relative">
                  <input
                    type="text"
                    className="w-[140px] pr-7 h-[28px] border border-[#16a34a] rounded-[3px] px-2 text-[14px] font-extrabold font-mono text-[#b91c1c] text-center outline-none cursor-default"
                    style={{ background: '#ecfdf5' }}
                    value={`${inwardPrefix}${inwardSeq}`}
                    readOnly
                    tabIndex={-1}
                  />
                  {!readOnly && (
                    <button
                      className="absolute right-1 top-1/2 -translate-y-1/2 p-1 rounded-[2px] text-[#16a34a] hover:bg-[#dcfce7] transition-colors"
                      onClick={showInwardEdit}
                      title="Edit Inward Number"
                    >
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                      </svg>
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-bold text-[#005fb8] uppercase tracking-wide whitespace-nowrap">
                  SET INWARD
                </span>
                <div className="flex items-center border border-[#93c5fd] rounded-[3px] overflow-hidden h-[27px] bg-white">
                  <select
                    value={inwardPrefix}
                    onChange={(e) => { setInwardPrefix(e.target.value); setInwardError('') }}
                    className="h-full border-none border-r border-[#93c5fd] bg-[#eff6ff] text-[#005fb8] font-bold font-mono text-[13px] px-1.5 outline-none cursor-pointer"
                    style={{ borderRight: '1px solid #93c5fd' }}
                  >
                    {inwardPrefixList.map((p) => <option key={p} value={p}>{p}</option>)}
                  </select>
                  <input
                    ref={inwardSeqInputRef}
                    type="text"
                    className="w-[72px] h-full border-none text-[14px] font-extrabold font-mono text-[#1e293b] px-2 outline-none text-center"
                    value={inwardSeq}
                    onChange={(e) => {
                      const val = e.target.value.replace(/\D/g, '')
                      setInwardSeq(val)
                      setInwardError('')
                    }}
                    onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); saveInward() } }}
                  />
                  <button
                    className="h-full px-2 border-none bg-[#eff6ff] text-[#005fb8] flex items-center cursor-pointer transition-colors hover:bg-[#005fb8] hover:text-white"
                    style={{ borderLeft: '1px solid #93c5fd' }}
                    onClick={saveInward}
                    title="Save"
                  >
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7" />
                    </svg>
                  </button>
                  <button
                    className="h-full px-2 border-none bg-[#f5f5f5] text-[#666] flex items-center cursor-pointer transition-colors hover:bg-[#6b7280] hover:text-white"
                    style={{ borderLeft: '1px solid #ccc' }}
                    onClick={cancelInwardEdit}
                    title="Cancel"
                  >
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
              </div>
            )}

            {inwardError && (
              <span className="text-[11px] text-red-600 font-medium bg-red-50 border border-red-200 px-2 py-0.5 rounded whitespace-nowrap">
                {inwardError}
              </span>
            )}
          </div>
        </div>

        {/* ── BODY ────────────────────────────────────────────────────────── */}
        <div className="flex-1 overflow-hidden flex flex-col">

          {/* Header Fields */}
          <div className="bg-white px-4 py-3 border-b border-gray-200 shrink-0 flex gap-8">

            {/* LEFT */}
            <div className="w-1/2 flex flex-col gap-3">
              <div>
                <div className="flex justify-between items-center">
                  <span className={`${lbl} ${errors.ledger ? 'text-red-500' : 'text-[#005fb8]'}`}>
                    {isManualLedger ? 'Party Description *' : 'Party Ledger *'}
                  </span>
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
                      ref={ledgerRef}
                      type="text"
                      className={errors.ledger ? fcErr : readOnly ? fcRo : fc}
                      placeholder="Enter Party Name / Description..."
                      value={manualPartyName}
                      readOnly={readOnly}
                      onChange={(e) => {
                        setManualPartyName(e.target.value)
                        if (e.target.value.trim()) setErrors((p) => ({ ...p, ledger: '' }))
                      }}
                      onBlur={() => validateField('ledger')}
                      onKeyDown={(e) => handleEnterKey(e, stateRef)}
                    />
                    <ErrMsg msg={errors.ledger} />
                  </div>
                ) : (
                  <div>
                    <Combo
                      ref={ledgerRef}
                      placeholder={apiLoading ? 'Loading ledgers...' : isCash ? 'Cash Ledger (Auto)' : 'Select Ledger...'}
                      value={ledger}
                      onChange={(val) => setLedger(val)}
                      options={partyLedgers}
                      renderOption={(o) => `${o.name}${o.group ? ` (${o.group})` : ''}`}
                      onSelect={(o) => {
                        setLedger(o.name)
                        setLedgerId(o.id)
                        const combined = [o.address, o.mobile || o.contactPerson]
                          .filter(Boolean).join('\n')
                        setAddressFull(combined)
                        setAddress(combined.replace(/\n/g, ', '))
                        const stateName = getStateNameFromCode(o.state)
                        setStateLabel(stateName)
                        setStateCode(o.state || '')
                        if (o.creditDays && !isCash) {
                          handleCreditDaysChange(o.creditDays)
                        }
                        setErrors((p) => ({ ...p, ledger: '' }))
                      }}
                      disabled={readOnly || isCash}
                      error={!!errors.ledger}
                      onBlur={() => validateField('ledger')}
                      onEnterMoveNext={() => stateRef.current?.focus()}
                      onAddNew={() => setQuickPartyOpen(true)}
                      addNewLabel="+ Add Party (Sundry Creditor / Debtor)"
                    />
                    <ErrMsg msg={errors.ledger} />
                  </div>
                )}
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-2">
                  <label className={lbl}>
                    <span className="flex justify-between items-center">
                      <span>Address / Contact Info</span>
                      {!readOnly && (
                        <button
                          className={`${btnI} text-gray-400 hover:text-[#005fb8]`}
                          onClick={openAddressModal}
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
                    className={`${fcRo} text-[12px] truncate ${!readOnly ? 'cursor-pointer' : ''}`}
                    readOnly
                    value={address}
                    placeholder="Auto-fills from ledger..."
                    onClick={!readOnly ? openAddressModal : undefined}
                  />
                </div>
                <div>
                  <Combo
                    ref={stateRef}
                    label="State of Supply *"
                    accentLabel
                    placeholder="Select State..."
                    value={stateLabel}
                    onChange={setStateLabel}
                    options={STATE_OPTIONS}
                    renderOption={(o) => o.label}
                    onSelect={(o) => { setStateLabel(o.label); setStateCode(o.value) }}
                    disabled={readOnly}
                    onEnterMoveNext={() => purchaseLedgerRef.current?.focus()}
                  />
                </div>
              </div>
            </div>

            {/* RIGHT */}
            <div className="w-1/2 flex flex-col gap-3">
              <div className="grid grid-cols-2 gap-3">

                {/* Purchase Ledger Grid Component */}
                <div>
                  <label className={`${lbl} ${errors.purchaseLedger ? 'text-red-500' : 'text-[#005fb8]'}`}>
                    Purchase Ledger *
                  </label>
                  <select
                    ref={purchaseLedgerRef}
                    className={errors.purchaseLedger ? fcErr : readOnly ? fcRo : fc}
                    value={purchaseLedgerId || ''}
                    disabled={readOnly}
                    onChange={(e) => {
                      const val = e.target.value
                      const selected = purchaseLedgerList.find(
                        (o) => String(o.id) === String(val)
                      )
                      if (selected) {
                        setPurchaseLedger(selected.displayName)
                        setPurchaseLedgerId(selected.id)
                        setErrors((p) => ({ ...p, purchaseLedger: '' }))
                      }
                    }}
                    onBlur={() => validateField('purchaseLedger')}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault()
                        dateRef.current?.focus()
                      }
                    }}
                  >
                    <option value="">
                      {purchaseLedgerList.length === 0 ? '-- Create Purchase Ledger First --' : '-- Select --'}
                    </option>
                    {purchaseLedgerList.map((ledgerItem) => (
                      <option key={ledgerItem.id} value={String(ledgerItem.id)}>
                        {ledgerItem.displayName}
                      </option>
                    ))}
                  </select>
                  <ErrMsg msg={errors.purchaseLedger} />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className={`${lbl} ${errors.invDate ? 'text-red-500' : 'text-[#005fb8]'}`}>Date *</label>
                  <input
                    ref={dateRef}
                    type="date"
                    className={errors.invDate ? fcErr : readOnly ? fcRo : fc}
                    value={invDate}
                    readOnly={readOnly}
                    max={companyValidTo || undefined}
                    onChange={(e) => { setInvDate(e.target.value); setErrors((p) => ({ ...p, invDate: '' })) }}
                    onBlur={() => validateField('invDate')}
                    onKeyDown={(e) => handleEnterKey(e, invoiceRef)}
                  />
                  <ErrMsg msg={errors.invDate} />
                </div>
                <div>
                  <label className={`${lbl} ${errors.invoiceNo ? 'text-red-500' : 'text-[#005fb8]'}`}>Invoice No. *</label>
                  <input
                    ref={invoiceRef}
                    type="text"
                    className={`${errors.invoiceNo ? fcErr : readOnly ? fcRo : fc} uppercase font-medium`}
                    value={invoiceNo}
                    readOnly={readOnly}
                    onChange={(e) => { setInvoiceNo(e.target.value); setErrors((p) => ({ ...p, invoiceNo: '' })) }}
                    onBlur={() => validateField('invoiceNo')}
                  />
                  <ErrMsg msg={errors.invoiceNo} />
                </div>
              </div>
            </div>
          </div>

          {/* ── ITEM GRID ─────────────────────────────────────────────────── */}
          <div className="flex-1 overflow-auto bg-gray-50 p-2 pb-2">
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

            <table
              className="w-full bg-white border border-gray-300 shadow-sm"
              style={{ whiteSpace: 'nowrap', borderCollapse: 'collapse' }}
            >
              <thead>
                <tr className="bg-blue-50 border-b border-gray-300">
                  <th style={{ width: 40, textAlign: 'center', padding: '8px 6px', fontSize: 12, fontWeight: 600, borderRight: '1px solid #d1d5db' }}>#</th>
                  {config.sku && (
                    <th style={{ width: 120, padding: '8px 6px', fontSize: 12, fontWeight: 600, borderRight: '1px solid #d1d5db' }}>Item Code</th>
                  )}
                  <th style={{ minWidth: 250, padding: '8px 6px', fontSize: 12, fontWeight: 600, borderRight: '1px solid #d1d5db' }}>Item Name</th>
                  <th style={{ width: 80,  padding: '8px 6px', fontSize: 12, fontWeight: 600, textAlign: 'right', borderRight: '1px solid #d1d5db' }}>Qty</th>
                  <th style={{ width: 70,  padding: '8px 6px', fontSize: 12, fontWeight: 600, textAlign: 'center', borderRight: '1px solid #d1d5db' }}>Unit</th>
                  <th style={{ width: 90,  padding: '8px 6px', fontSize: 12, fontWeight: 600, textAlign: 'right', borderRight: '1px solid #d1d5db' }}>Price/Unit</th>
                  {isRegularGST && (
                    <>
                      <th style={{ width: 70,  padding: '8px 6px', fontSize: 12, fontWeight: 600, textAlign: 'right', borderRight: '1px solid #d1d5db' }}>Tax %</th>
                      <th style={{ width: 90,  padding: '8px 6px', fontSize: 12, fontWeight: 600, textAlign: 'right', borderRight: '1px solid #d1d5db' }}>Tax Amt</th>
                    </>
                  )}
                  <th style={{ width: 100, padding: '8px 6px', fontSize: 12, fontWeight: 600, textAlign: 'right' }}>Amount</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row, idx) => {
                  const isNegStock = row.currentStock !== null && row.currentStock < 0
                  return (
                    <tr
                      key={row.id}
                      className={`border-b border-gray-200 ${
                        isNegStock ? 'bg-amber-50' : 'hover:bg-[#f2f7fd]'
                      }`}
                    >
                      <td style={{ padding: '3px 4px', borderRight: '1px solid #eee', textAlign: 'center' }}>
                        <div className="flex items-center justify-between px-0.5">
                          <span className="text-[11px] font-bold text-gray-400 w-4">{idx + 1}</span>
                          {!readOnly && (
                            <button
                              className={`${btnI} text-red-400 hover:bg-red-50 hover:text-red-600 p-0.5`}
                              onClick={() => removeRow(row.id)}
                              tabIndex={-1}
                            >
                              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                              </svg>
                            </button>
                          )}
                        </div>
                      </td>

                      {config.sku && (
                        <td style={{ padding: '3px 4px', borderRight: '1px solid #eee' }}>
                          <input
                            className={`${gi} uppercase`}
                            value={row.sku}
                            readOnly={readOnly}
                            tabIndex={readOnly ? -1 : undefined}
                            onChange={(e) => updateRow(row.id, 'sku', e.target.value)}
                            placeholder="SKU"
                          />
                        </td>
                      )}

                      <td style={{ padding: '3px 4px', borderRight: '1px solid #eee' }}>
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
                              className={`${btnI} p-1 shrink-0 ${
                                (row.batch || row.expiry || row.remark)
                                  ? 'text-[#005fb8] bg-blue-100'
                                  : 'text-gray-400'
                              }`}
                              tabIndex={-1}
                              onClick={() => openItemDetails(row.id)}
                              title="Item Details"
                            >
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
                              </svg>
                            </button>
                          )}
                        </div>
                      </td>

                      <td style={{ padding: '3px 4px', borderRight: '1px solid #eee' }}>
                        <input
                          className={`${gi} text-right`}
                          type="number"
                          value={row.qty}
                          readOnly={readOnly}
                          tabIndex={readOnly ? -1 : undefined}
                          min="0"
                          onChange={(e) => updateRow(row.id, 'qty', e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault()
                              e.target.closest('td')?.nextElementSibling?.querySelector('input,select')?.focus()
                            }
                          }}
                        />
                      </td>

                      <td style={{ padding: '3px 4px', borderRight: '1px solid #eee' }}>
                        <input
                          className={`${gi} text-center`}
                          list={readOnly ? undefined : 'unit-list-pm'}
                          value={row.unit}
                          readOnly={readOnly}
                          tabIndex={readOnly ? -1 : undefined}
                          onChange={(e) => updateRow(row.id, 'unit', e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault()
                              e.target.closest('td')?.nextElementSibling?.querySelector('input,select')?.focus()
                            }
                          }}
                        />
                      </td>

                      <td style={{ padding: '3px 4px', borderRight: '1px solid #eee' }}>
                        <input
                          className={`${gi} text-right`}
                          type="number"
                          step="0.01"
                          value={row.rate}
                          readOnly={readOnly}
                          tabIndex={readOnly ? -1 : undefined}
                          onChange={(e) => updateRow(row.id, 'rate', e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault()
                              e.target.closest('td')?.nextElementSibling?.querySelector('input,select')?.focus()
                            }
                          }}
                        />
                      </td>

                      {isRegularGST && (
                        <>
                          <td style={{ padding: '3px 4px', borderRight: '1px solid #eee' }}>
                            {readOnly
                              ? <input className={`${gi} text-right cursor-default pointer-events-none`} value={`${row.tax}%`} readOnly tabIndex={-1} />
                              : (
                                <select
                                  className={`${gi} text-right cursor-pointer`}
                                  value={row.tax}
                                  onChange={(e) => updateRow(row.id, 'tax', e.target.value)}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                      e.preventDefault()
                                      const nextRowIdx = idx + 1
                                      if (nextRowIdx < rows.length) {
                                        const tbody = e.target.closest('tbody')
                                        const nextRow = tbody?.children[nextRowIdx]
                                        const itemNameInput = nextRow?.querySelector(
                                          'td:nth-child(' + (config.sku ? '3' : '2') + ') input'
                                        )
                                        itemNameInput?.focus()
                                      } else {
                                        const newRow = emptyRow()
                                        setRows((prev) => [...prev, newRow])
                                        setTimeout(() => {
                                          const tbody = e.target.closest('tbody')
                                          const lastRow = tbody?.lastElementChild
                                          const itemNameInput = lastRow?.querySelector(
                                            'td:nth-child(' + (config.sku ? '3' : '2') + ') input'
                                          )
                                          itemNameInput?.focus()
                                        }, 50)
                                      }
                                    }
                                  }}
                                >
                                  {TAX_OPTIONS.map((t) => <option key={t} value={t}>{t}%</option>)}
                                </select>
                              )
                            }
                          </td>

                          <td style={{ padding: '3px 4px', borderRight: '1px solid #eee' }}>
                            <input
                              className={`${gi} text-right text-gray-400 cursor-default pointer-events-none`}
                              value={row.taxAmt}
                              readOnly
                              tabIndex={-1}
                            />
                          </td>
                        </>
                      )}

                      <td style={{ padding: '3px 4px' }}>
                        <input
                          className={`${gi} text-right font-semibold text-[#005fb8] cursor-default pointer-events-none`}
                          value={row.total}
                          readOnly
                          tabIndex={-1}
                        />
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>

            {!readOnly && (
              <datalist id="unit-list-pm">
                <option value="NOS" /><option value="PCS" /><option value="KGS" />
                <option value="MTR" /><option value="LTR" />
              </datalist>
            )}
          </div>

          {/* ── FOOTER TOTALS ───────────────────────────────────────────────── */}
          <div className="bg-white border-t border-gray-300 shrink-0 flex">
            {/* Left */}
            <div className="w-[55%] p-3 border-r border-gray-200 grid grid-cols-2 gap-3">
              <div>
                <label className={lbl}>Credit Days</label>
                <input
                  ref={creditDaysRef}
                  type="number"
                  className={readOnly || isCash ? fcRo : fc}
                  value={isCash ? '0' : creditDays}
                  min="0"
                  readOnly={readOnly || isCash}
                  onChange={(e) => handleCreditDaysChange(e.target.value)}
                  onKeyDown={(e) => handleEnterKey(e, dueDateRef)}
                />
              </div>
              <div>
                <label className={`${lbl} ${errors.dueDate ? 'text-red-500' : ''}`}>Due Date</label>
                <input
                  ref={dueDateRef}
                  type="date"
                  className={errors.dueDate ? fcErr : readOnly || isCash ? fcRo : fc}
                  value={isCash ? '' : dueDate}
                  readOnly={readOnly || isCash}
                  min={invDate}
                  max={companyValidTo || undefined}
                  onChange={(e) => {
                    const val = e.target.value
                    setDueDate(val)
                    setErrors((p) => ({ ...p, dueDate: '' }))
                    const d1 = new Date(invDate), d2 = new Date(val)
                    if (!isNaN(d1) && !isNaN(d2))
                      setCreditDays(String(Math.max(0, Math.round((d2 - d1) / 86400000))))
                  }}
                  onBlur={() => validateField('dueDate')}
                  onKeyDown={(e) => handleEnterKey(e, remarkRef)}
                />
                <ErrMsg msg={errors.dueDate} />
              </div>
              <div className="col-span-2">
                <label className={lbl}>Overall Purchase Remark</label>
                <textarea
                  ref={remarkRef}
                  className={`${readOnly ? fcRo : fc} h-auto resize-vertical min-h-[44px]`}
                  placeholder={readOnly ? '' : 'Add notes here...'}
                  value={overallRemark}
                  readOnly={readOnly}
                  onChange={(e) => setOverallRemark(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && e.ctrlKey) {
                      e.preventDefault()
                      billTotalRef.current?.focus()
                    }
                  }}
                />
              </div>
            </div>

            {/* Right */}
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
              <div className="flex justify-between items-center text-[12px] text-gray-600 px-2 bg-blue-50 p-1 border border-blue-100 rounded mt-1">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-[#005fb8]">Physical Bill Total:</span>
                  <input
                    ref={billTotalRef}
                    type="number"
                    className={`${readOnly ? fcRo : fc} !w-24 !h-6 text-right font-bold text-[#005fb8] shadow-inner`}
                    placeholder="0.00"
                    value={billTotal}
                    readOnly={readOnly}
                    onChange={(e) => setBillTotal(e.target.value)}
                  />
                </div>
                <div className="flex items-center gap-2">
                  <label className={`flex items-center gap-1 text-[12px] font-medium text-gray-700 ${readOnly ? 'cursor-default' : 'cursor-pointer'}`}>
                    <input
                      type="checkbox"
                      className="accent-[#005fb8] cursor-pointer"
                      checked={roundOffAuto}
                      disabled={readOnly}
                      onChange={() => setRoundOffAuto((p) => !p)}
                    />
                    Auto Round-Off:
                  </label>
                  <input
                    type="number"
                    className={`${fc} !w-20 !h-6 text-right`}
                    step="0.01"
                    value={roundOffAuto ? totals.ro.toFixed(2) : roundOffManual}
                    readOnly={roundOffAuto || readOnly}
                    style={{ backgroundColor: (roundOffAuto || readOnly) ? '#f5f5f5' : '#fff' }}
                    onChange={(e) => setRoundOffManual(e.target.value)}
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
                  {gstSplit && (
                    <div className={`text-[11px] font-medium ${gstSplit.color}`}>{gstSplit.text}</div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ── ACTION BAR ──────────────────────────────────────────────────── */}
        <div className="p-3 bg-white border-t border-[#d1d1d1] flex justify-end items-center gap-3 shrink-0 shadow-[0_-2px_10px_rgba(0,0,0,0.05)]">
          <button className={btnD} onClick={onClose} disabled={saving}>
            {readOnly ? 'Close' : 'Cancel'}
          </button>
          {readOnly && showDeleteAction && onDelete && (
            <button
              className={`${btn} bg-red-600 text-white border-transparent hover:bg-red-700 px-5`}
              onClick={() => setShowDeleteConfirm(true)}
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
              Delete Purchase
            </button>
          )}
          {!readOnly && (
            <button
              className={`${btnP} px-6 ${saving ? 'opacity-60 cursor-not-allowed' : ''}`}
              onClick={handleSave}
              disabled={saving}
            >
              {saving ? 'Saving...' : 'Save (F2)'}
            </button>
          )}
        </div>
      </div>

      {/* ── DELETE CONFIRMATION MODAL ────────────────────────────────────── */}
      {showDeleteConfirm && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center"
          style={{ backgroundColor: 'rgba(0,0,0,0.4)', backdropFilter: 'blur(2px)' }}
        >
          <div className="bg-white rounded-md shadow-2xl w-[400px] flex flex-col">
            <div className="px-5 py-3 border-b border-gray-200 flex justify-between items-center bg-gray-50 rounded-t-md">
              <h3 className="font-bold text-red-600 flex items-center gap-2 text-[14px]">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
                Delete Purchase
              </h3>
              <button
                className="text-gray-400 hover:text-gray-700 p-1 rounded hover:bg-gray-100"
                onClick={() => setShowDeleteConfirm(false)}
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="px-5 py-4">
              <div className="bg-gray-50 border border-gray-200 rounded-[4px] p-3 mb-3 text-[13px] flex flex-col gap-1.5">
                <div className="flex justify-between">
                  <span className="text-gray-500 font-medium">Invoice No:</span>
                  <span className="font-semibold text-gray-800">{invoiceNo}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500 font-medium">Ledger:</span>
                  <span className="font-semibold text-[#005fb8]">{isManualLedger ? manualPartyName : ledger}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500 font-medium">Date:</span>
                  <span className="font-semibold text-gray-800">{invDate}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500 font-medium">Amount:</span>
                  <span className="font-bold text-gray-900">₹ {totals.net.toFixed(2)}</span>
                </div>
              </div>
              <div className="bg-amber-50 border border-amber-200 rounded-[4px] p-3">
                <div className="flex items-start gap-2">
                  <svg className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
                  </svg>
                  <div>
                    <p className="text-[13px] font-bold text-amber-700">Move to Deleted Purchases</p>
                    <p className="text-[12px] text-amber-600 mt-0.5">
                      This record will be moved to the deleted list. You can restore or clear it permanently later.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="px-5 py-3 border-t border-gray-200 bg-gray-50 rounded-b-md flex justify-end gap-2">
              <button
                className="px-3.5 py-1 text-xs rounded-[3px] cursor-pointer font-medium inline-flex items-center gap-1.5 h-[28px] border bg-white text-gray-600 border-gray-300 hover:bg-gray-100 transition-colors"
                onClick={() => setShowDeleteConfirm(false)}
              >
                Cancel
              </button>
              <button
                className="px-3.5 py-1 text-xs rounded-[3px] cursor-pointer font-medium inline-flex items-center gap-1.5 h-[28px] border bg-red-600 text-white border-transparent hover:bg-red-700 transition-colors"
                onClick={() => {
                  setShowDeleteConfirm(false)
                  onDelete(initialData?.id)
                }}
              >
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── ADDRESS MODAL ────────────────────────────────────────────────── */}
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
              <button className={`${btnI} text-gray-400 hover:text-gray-700`} onClick={() => setAddressModal(false)}>
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="p-5">
              <label className={lbl}>Full Address &amp; Contact Info</label>
              <textarea
                className={`${readOnly ? fcRo : fc} min-h-[100px] h-auto resize-vertical`}
                value={addressModalVal}
                readOnly={readOnly}
                onChange={(e) => setAddressModalVal(e.target.value)}
                placeholder={readOnly ? '' : 'Enter complete address...'}
              />
            </div>
            <div className="p-4 border-t border-gray-200 bg-gray-50 rounded-b-md flex justify-end gap-3">
              <button className={btnD} onClick={() => setAddressModal(false)}>
                {readOnly ? 'Close' : 'Cancel'}
              </button>
              {!readOnly && (
                <button className={`${btnP} px-6`} onClick={saveAddress}>Update Info</button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── ITEM DETAILS MODAL ───────────────────────────────────────────── */}
      {itemModal && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center"
          style={{ backgroundColor: 'rgba(0,0,0,0.4)', backdropFilter: 'blur(2px)' }}
        >
          <div className="bg-white rounded-md shadow-2xl w-[420px] flex flex-col">
            <div className="px-5 py-3 border-b border-gray-200 flex justify-between items-center bg-gray-50 rounded-t-md">
              <h3 className="font-bold text-[#005fb8]">Item Extra Details</h3>
              <button className={`${btnI} text-gray-400 hover:text-gray-700`} onClick={() => setItemModal(false)}>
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
                      className={readOnly ? fcRo : fc}
                      value={modalBatch}
                      readOnly={readOnly}
                      onChange={(e) => setModalBatch(e.target.value)}
                      placeholder={readOnly ? '' : 'Enter Batch'}
                    />
                  </div>
                )}
                {config.expiry && (
                  <div>
                    <label className={lbl}>Expiry Date</label>
                    <input
                      type="date"
                      className={readOnly ? fcRo : fc}
                      value={modalExpiry}
                      readOnly={readOnly}
                      onChange={(e) => setModalExpiry(e.target.value)}
                    />
                  </div>
                )}
              </div>
              {config.remark && (
                <div>
                  <label className={lbl}>Item Remark</label>
                  <textarea
                    className={`${readOnly ? fcRo : fc} min-h-[60px] h-auto resize-vertical`}
                    value={modalRemark}
                    readOnly={readOnly}
                    onChange={(e) => setModalRemark(e.target.value)}
                    placeholder={readOnly ? '' : 'Add specific notes...'}
                  />
                </div>
              )}
            </div>
            <div className="p-4 border-t border-gray-200 bg-gray-50 rounded-b-md flex justify-end gap-3">
              <button className={btnD} onClick={() => setItemModal(false)}>
                {readOnly ? 'Close' : 'Cancel'}
              </button>
              {!readOnly && (
                <button className={`${btnP} px-6`} onClick={saveItemDetails}>Save Details</button>
              )}
            </div>
          </div>
        </div>
      )}
      <QuickPartyDrawer
        isOpen={quickPartyOpen}
        onClose={() => setQuickPartyOpen(false)}
        companyId={companyId}
        defaultGroup="Sundry Creditors"
        onCreated={(created) => {
          setLedgerList((prev) => [created, ...prev])
          setLedger(created.name)
          setLedgerId(created.id)
          const combined = [created.address, created.mobile || created.contactPerson].filter(Boolean).join('\n')
          setAddressFull(combined)
          setAddress(combined.replace(/\n/g, ', '))
          const stateName = getStateNameFromCode(created.state)
          setStateLabel(stateName)
          setStateCode(created.state || '')
          if (created.creditDays && !isCash) handleCreditDaysChange(created.creditDays)
          setErrors((p) => ({ ...p, ledger: '' }))
        }}
      />

      <DynamicItemPicker
        isOpen={groupPickerOpen}
        onClose={() => setGroupPickerOpen(false)}
        companyId={companyId}
        items={itemList}
        priceMode="purchase"
        onSelectItem={(item) => {
          const target = rows.find((r) => !r.name) || rows[rows.length - 1]
          if (target) selectItem(target.id, item)
        }}
      />

      <PurchaseBillScanModal
        isOpen={billScanOpen}
        onClose={() => setBillScanOpen(false)}
        companyId={companyId}
        partyLedgers={partyLedgers}
        onLedgerCreated={(created) => {
          setLedgerList((prev) => [created, ...prev])
        }}
        onApplyToPurchase={({ supplier, invoice, items, matchedLedger }) => {
          if (isCash) handleCashToggle(false)

          const scannedAddrLine = [supplier?.address, supplier?.city].filter(Boolean).join(', ')
          const scannedContact = [supplier?.mobile, supplier?.email].filter(Boolean).join(' | ')
          const ledgerAddrLine = matchedLedger?.address || ''
          const ledgerContact = matchedLedger?.mobile || matchedLedger?.contactPerson || ''

          const finalAddrLines = [
            scannedAddrLine || ledgerAddrLine,
            scannedContact || ledgerContact,
            !matchedLedger && supplier?.gstin ? `GSTIN: ${supplier.gstin}` : '',
          ].filter(Boolean)

          if (finalAddrLines.length > 0) {
            const full = finalAddrLines.join('\n')
            setAddressFull(full)
            setAddress(full.replace(/\n/g, ', '))
          }

          // Resolve State code + label
          const rawStateCode =
            (matchedLedger?.state ? String(matchedLedger.state).split('-')[0].trim() : '') ||
            supplier?.stateCode ||
            STATE_OPTIONS.find((s) => s.label.toLowerCase() === String(supplier?.state || '').toLowerCase().trim())?.value ||
            ''
          if (rawStateCode) {
            setStateCode(rawStateCode)
            setStateLabel(getStateNameFromCode(rawStateCode) || supplier?.state || '')
          } else if (supplier?.state) {
            setStateLabel(supplier.state)
          }

          if (matchedLedger) {
            setLedger(matchedLedger.name)
            setLedgerId(matchedLedger.id)
          } else {
            toast.info(`Supplier "${supplier?.name || 'Unknown'}" not in Ledgers yet — click "+ Add Party" or "+ Save Supplier as Sundry Creditor" in the scanner.`)
          }

          // Auto-select Local vs Interstate Purchase Ledger if available
          const isInterstate = Number(invoice?.igstAmount || 0) > 0
          if (purchaseLedgerList.length > 0) {
            const preferredPur = purchaseLedgerList.find((pl) =>
              isInterstate
                ? /igst|inter\s*state|oms/i.test(pl.displayName)
                : /local|cgst|gst\s*purchase/i.test(pl.displayName)
            )
            if (preferredPur) {
              setPurchaseLedgerId(preferredPur.id)
              setPurchaseLedger(preferredPur.displayName)
            }
          }

          if (invoice?.invoiceNo) setInvoiceNo(invoice.invoiceNo)
          if (invoice?.invoiceDate) setInvDate(invoice.invoiceDate)
          if (invoice?.dueDate) {
            setDueDate(invoice.dueDate)
          }
          if (invoice?.creditDays > 0) {
            setCreditDays(String(invoice.creditDays))
          } else if (matchedLedger?.creditDays && !isCash) {
            handleCreditDaysChange(matchedLedger.creditDays)
          }

          if (invoice?.grandTotal) setBillTotal(String(invoice.grandTotal))
          if (invoice?.roundOff !== undefined && invoice?.roundOff !== 0) {
            setRoundOffAuto(false)
            setRoundOffManual(String(invoice.roundOff))
          }

          const taxSummaryParts = []
          if (supplier?.gstin) taxSummaryParts.push(`Supplier GSTIN: ${supplier.gstin}`)
          if (Number(invoice?.cgstAmount) > 0) taxSummaryParts.push(`CGST: ₹${Number(invoice.cgstAmount).toFixed(2)}`)
          if (Number(invoice?.sgstAmount) > 0) taxSummaryParts.push(`SGST: ₹${Number(invoice.sgstAmount).toFixed(2)}`)
          if (Number(invoice?.igstAmount) > 0) taxSummaryParts.push(`IGST: ₹${Number(invoice.igstAmount).toFixed(2)}`)
          if (taxSummaryParts.length > 0) {
            setOverallRemark(taxSummaryParts.join(' | '))
          }

          if (Array.isArray(items) && items.length > 0) {
            const mappedRows = items.map((it) => {
              const nameLower = String(it.name || '').toLowerCase().trim()
              const matchedItem = itemList.find(
                (m) =>
                  (m.name && m.name.toLowerCase().trim() === nameLower) ||
                  (m.sku && m.sku.toLowerCase().trim() === nameLower) ||
                  (it.hsn && m.hsn && String(m.hsn).trim() === String(it.hsn).trim() && nameLower && m.name?.toLowerCase().includes(nameLower.slice(0, 6)))
              )
              const qty = Number(it.qty) || 1
              const rate = Number(it.rate) || 0
              const gstRate = Number(it.gstRate ?? matchedItem?.gst ?? 0)
              const base = qty * rate
              const taxAmt = base * (gstRate / 100)
              return {
                id: Math.random(),
                itemId: matchedItem?.id || null,
                sku: matchedItem?.sku || it.hsn || '',
                name: matchedItem?.name || it.name || '',
                unit: matchedItem?.unit || it.unit || 'NOS',
                qty: String(qty),
                rate: rate.toFixed(2),
                tax: String(gstRate),
                taxAmt: taxAmt.toFixed(2),
                total: (base + taxAmt).toFixed(2),
                batch: '',
                expiry: '',
                remark: it.hsn ? `HSN ${it.hsn}` : '',
                currentStock: matchedItem?.currentStock ?? null,
              }
            })
            setRows(mappedRows)
          }

          setErrors({})
          toast.success('Purchase bill scanned and auto-filled! Please verify and Save.')
        }}
      />
    </>
  )
}

export default PurchaseMasterAdd
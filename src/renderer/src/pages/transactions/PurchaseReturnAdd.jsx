

import React, { useState, useRef, useEffect, useCallback, useMemo, forwardRef, useImperativeHandle } from 'react'
import { useSettingsStore } from '../../store/settingsStore'
import { useCompanyStore } from '../../store/companyStore'
import { getItems } from '../../services/itemApi'
import { getLedgers } from '../../services/ledgerApi'
import {
  createPurchaseReturn,
  updatePurchaseReturn,
  getPurchases,
  getNextInwardNo,
  checkInwardNoExists,
} from '../../services/purchaseApi'
import { toast, ToastContainer } from 'react-toastify'
import 'react-toastify/dist/ReactToastify.css'

// ── Constants ─────────────────────────────────────────────────────────────────

const TAX_OPTIONS   = [0, 0.25, 3, 5, 18, 40]
const DN_PREFIXES   = ['DN-', 'PR/', 'RET-']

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

const ErrMsg = ({ msg }) => {
  if (!msg) return null
  return <span className="text-[11px] text-red-500 font-medium block mt-0.5">{msg}</span>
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

// ── Combo Component (with forwardRef + Enter support) ─────────────────────────

const Combo = forwardRef(({
  label, accentLabel, placeholder, value, onChange,
  options, renderOption, onSelect, disabled = false, error = false,
  onBlur, onEnterMoveNext,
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

  const getLabel = (o) =>
    typeof o === 'string' ? o : (o.displayName || o.label || o.value || o.name || '')

  const filtered = options.filter((o) => {
    const text = getLabel(o)
    return text.toLowerCase().includes((search || '').toLowerCase())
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
    } else if (e.key === 'Escape') {
      setOpen(false)
    }
  }

  const handleBlur = () => {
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
      {open && !disabled && filtered.length > 0 && (
        <div className="absolute left-0 right-0 top-full mt-0.5 max-h-[200px] overflow-y-auto bg-white border border-[#ccc] rounded-[3px] shadow-lg z-[100]">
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
        </div>
      )}
    </div>
  )
})

// ── ItemCombo Component (with forwardRef + Enter support) ─────────────────────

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
                <span className="text-[12px] font-semibold text-[#005fb8]">
                  ₹{it.purchasePrice || it.salesPrice || '0.00'}
                </span>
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

// ── Helper: parse state structures ───────────────────────────────────────────

const parseStateFromCode = (stateCode, stateLabel) => {
  if (stateCode) {
    const codeOnly = stateCode.split('-')[0]
    const opt      = STATE_OPTIONS.find((s) => s.value === codeOnly)
    return { label: opt ? opt.label : (stateLabel || ''), code: stateCode }
  }
  if (stateLabel) {
    const opt = STATE_OPTIONS.find((s) => s.label === stateLabel)
    return { label: stateLabel, code: opt ? opt.value : '' }
  }
  return { label: '', code: '' }
}

const parseStateFromLedger = (rawState) => {
  if (!rawState) return { label: '', code: '' }
  const parts    = rawState.split('-')
  const codeOnly = parts[0] || ''
  const opt      = STATE_OPTIONS.find((s) => s.value === codeOnly)
  return { label: opt ? opt.label : parts.slice(1).join('-') || rawState, code: rawState }
}

// ── Map API record → form state ───────────────────────────────────────────────

const mapRecordToForm = (record) => {
  if (!record) return null
  const pt = record.purchaseTransaction || {}
  const { label: parsedStateLabel, code: parsedStateCode } = parseStateFromCode(pt.stateCode, pt.stateLabel)

  return {
    id:               record.id,
    ledgerId:         record.crLedgerId    || null,
    ledger:           record.crLedger?.name || '',
    address:          pt.addressFull?.replace(/\n/g, ', ') || '',
    addressFull:      pt.addressFull       || '',
    stateLabel:       parsedStateLabel,
    stateCode:        parsedStateCode,
    purchaseLedgerId: record.drLedgerId    || null,
    purchaseLedger:   record.drLedger?.name || '',
    hsnCode:          pt.hsnCode           || '',
    returnDate:       record.transDate     || '',
    debitNoteNo:      record.docNo         || '',
    origInvNo:        record.inwardNo      || '',
    overallRemark:    record.transRemark   || '',
    roundOff:         pt.roundOff          || 0,
    isCash:           pt.isCash            || false,
    manualPartyName:  pt.manualPartyName   || '',
    isManualLedger:   !!(pt.manualPartyName && !record.crLedgerId),
    rows: (record.transItems || []).map((ti) => ({
      id:       Math.random(),
      itemId:   ti.itemId     || null,
      sku:      ti.itemSku    || '',
      name:     ti.itemName   || '',
      unit:     ti.itemUom    || 'NOS',
      qty:      String(ti.itemQty     || 1),
      rate:     String(ti.itemRate    || '0.00'),
      tax:      String(ti.itemTaxrate || '0'),
      taxAmt:   String(ti.itemTaxAmt  || '0.00'),
      total:    String(ti.itemTotal   || '0.00'),
      batch:    ti.itemBatch  || '',
      expiry:   ti.itemExpiry || '',
      remark:   ti.itemRemark || '',
      currentStock: null,
    })),
  }
}

// ── Main Component ────────────────────────────────────────────────────────────

const PurchaseReturnAdd = ({
  onClose,
  onSave,
  initialData      = null,
  readOnly         = false,
  selectedPurchase = null,
}) => {
  const today = new Date().toISOString().split('T')[0]
  const { currentCompany } = useCompanyStore()
  const companyId      = currentCompany?.id
  const companyValidFrom = currentCompany?.validFrom || ''
  const companyValidTo = currentCompany?.validTo || ''

  const rawSettings = useSettingsStore((s) => s.config)
  const getPrefixList = useSettingsStore((s) => s.getPrefixList)
  const dnPrefixList = useMemo(
    () => getPrefixList('debitNotePrefixes', 'debitNotePrefix'),
    [rawSettings, getPrefixList]
  )

  const settings = useMemo(() => ({
    sku:              rawSettings.showReturnSku ?? true,
    batch:            rawSettings.showReturnBatch ?? true,
    expiry:           rawSettings.showReturnExpiry ?? true,
    remark:           rawSettings.showReturnRemark ?? true,
    negStock:         rawSettings.allowNegativeStock,
    negStockWarn:     rawSettings.negativeStockWarning,
    merge:            rawSettings.mergeSimilarItems,
    autoOpen:         rawSettings.autoOpenItemDetails,
    debitNotePrefix:  rawSettings.debitNotePrefix || 'DN-',
  }), [rawSettings])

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

  // ── Refs for Keyboard Enter Routing Matrix ─────────────────────────────────
  const ledgerRef         = useRef(null)
  const stateRef          = useRef(null)
  const purchaseLedgerRef = useRef(null)
  const hsnRef            = useRef(null)
  const dateRef           = useRef(null)
  const origInvoiceRef    = useRef(null)
  const remarkRef         = useRef(null)
  const dnSeqInputRef      = useRef(null)

  // ── API States ─────────────────────────────────────────────────────────────
  const [itemList,   setItemList]   = useState([])
  const [ledgerList, setLedgerList] = useState([])
  const [purchaseList, setPurchaseList] = useState([])
  const [apiLoading,   setApiLoading]   = useState(true)

  useEffect(() => {
    if (!companyId) return
    const load = async () => {
      setApiLoading(true)
      try {
        const [items, ledgers, purchases] = await Promise.all([
          getItems(companyId),
          getLedgers(companyId),
          getPurchases(companyId, { transType: 'Purchase' }),
        ])
        setItemList(items)
        setLedgerList(ledgers)
        setPurchaseList(purchases)
      } catch {
        // silently fail
      } finally {
        setApiLoading(false)
      }
    }
    load()
  }, [companyId])

  const partyLedgers = useMemo(() =>
    ledgerList.filter((l) =>
      l.group?.toLowerCase().includes('sundry creditors') ||
      l.group?.toLowerCase().includes('sundry debtors')
    )
  , [ledgerList])

  const purchaseLedgerList = useMemo(() =>
    ledgerList
      .filter((l) => l.group?.toLowerCase().includes('purchase'))
      .map((l) => ({ id: l.id, displayName: l.name }))
  , [ledgerList])

  const cashLedger = useMemo(() =>
    ledgerList.find((l) =>
      (l.name?.toLowerCase().includes('cash') && l.name?.toLowerCase().includes('hand')) ||
      l.name?.toLowerCase() === 'cash'
    )
  , [ledgerList])

  const origInvOptions = useMemo(() =>
    purchaseList.map((p) => ({
      id:          p.id,
      label:       p.docNo || '',
      docNo:       p.docNo || '',
      ledgerId:    p.crLedgerId,
      ledgerName:  p.crLedger?.name || '',
      addressFull: p.purchaseTransaction?.addressFull || '',
      stateLabel:  p.purchaseTransaction?.stateLabel  || '',
      stateCode:   p.purchaseTransaction?.stateCode   || '',
      items:       p.transItems || [],
    }))
  , [purchaseList])

  // ── Parse Initial Structs ──────────────────────────────────────────────────
  const parsed = useMemo(() => initialData ? mapRecordToForm(initialData) : null, [initialData])

  // ── Debit Note Mechanics ───────────────────────────────────────────────────
  const parseDebitNote = (s) => {
    if (!s) return { prefix: settings.debitNotePrefix, seq: '' }
    const match = s.match(/^([^0-9]*)([0-9].*)$/)
    return match ? { prefix: match[1] || settings.debitNotePrefix, seq: match[2] } : { prefix: settings.debitNotePrefix, seq: s }
  }
  const parsedDN = parseDebitNote(parsed?.debitNoteNo)

  const [dnPrefix,   setDnPrefix]  = useState(parsedDN.prefix)
  const [dnSeq,      setDnSeq]     = useState(parsedDN.seq)
  const [dnEditing, setDnEditing] = useState(false)
  const [dnError,   setDnError]   = useState('')
  const [maxDnSeq,  setMaxDnSeq]  = useState(0)

  useEffect(() => {
    if (!initialData?.id) setDnPrefix(settings.debitNotePrefix)
  }, [settings.debitNotePrefix, initialData?.id])

  useEffect(() => {
    if (initialData?.id || !companyId) return
    const fetchNext = async () => {
      try {
        const result = await getNextInwardNo(companyId, dnPrefix)
        setDnSeq(String(result.nextSeq))
        setMaxDnSeq(result.maxSeq || 0)
      } catch {
        setDnSeq('1001')
        setMaxDnSeq(0)
      }
    }
    fetchNext()
  }, [companyId, dnPrefix, initialData?.id])

  // ── Round-Off Hooks ────────────────────────────────────────────────────────
  const [roundOffAuto,   setRoundOffAuto]   = useState(true)
  const [roundOffManual, setRoundOffManual] = useState(parsed?.roundOff ? String(parsed.roundOff) : '0.00')

  // ── Form Model Hooks ───────────────────────────────────────────────────────
  const [isCash,           setIsCash]           = useState(parsed?.isCash || false)
  const [isManualLedger,   setIsManualLedger]   = useState(parsed?.isManualLedger || false)
  const [manualPartyName,  setManualPartyName]  = useState(parsed?.manualPartyName || '')
  const [ledgerId,         setLedgerId]         = useState(parsed?.ledgerId || null)
  const [ledger,           setLedger]           = useState(parsed?.ledger  || '')
  const [address,          setAddress]          = useState(parsed?.address || '')
  const [addressFull,      setAddressFull]      = useState(parsed?.addressFull || '')
  const [stateLabel,       setStateLabel]       = useState(parsed?.stateLabel || '')
  const [stateCode,        setStateCode]        = useState(parsed?.stateCode  || '')
  const [purchaseLedgerId, setPurchaseLedgerId] = useState(parsed?.purchaseLedgerId || purchaseLedgerList[0].id)
  const [purchaseLedger,   setPurchaseLedger]   = useState(parsed?.purchaseLedger   || purchaseLedgerList[0].displayName)
  const [hsnCode,          setHsnCode]          = useState(parsed?.hsnCode  || '')
  const [returnDate,       setReturnDate]       = useState(parsed?.returnDate || today)
  const [origInvNo,        setOrigInvNo]        = useState(parsed?.origInvNo || '')
  const [overallRemark,    setOverallRemark]    = useState(parsed?.overallRemark || '')

  useEffect(() => {
    if (!parsed?.purchaseLedgerId && purchaseLedgerList.length > 0) {
      setPurchaseLedgerId(purchaseLedgerList[0].id)
      setPurchaseLedger(purchaseLedgerList[0].displayName)
    }
  }, [purchaseLedgerList, parsed])

  // ── Line Items State ───────────────────────────────────────────────────────
  const [rows, setRows] = useState(() => parsed?.rows?.length ? parsed.rows : [emptyRow()])

  // ── Error Boundary Dictionaries ────────────────────────────────────────────
  const [errors,    setErrors]    = useState({})
  const [saving,    setSaving]    = useState(false)
  const [saveError, setSaveError] = useState('')

  // ── Modal Display Toggles ──────────────────────────────────────────────────
  const [addressModal,    setAddressModal]    = useState(false)
  const [addressModalVal, setAddressModalVal] = useState('')
  const [itemModal,       setItemModal]       = useState(false)
  const [itemModalRowId,  setItemModalRowId]  = useState(null)
  const [modalBatch,      setModalBatch]      = useState('')
  const [modalExpiry,     setModalExpiry]     = useState('')
  const [modalRemark,     setModalRemark]     = useState('')

  // ── Async Pre-fill Pipeline from chosen lookup references ──────────────────
  useEffect(() => {
    if (!selectedPurchase || initialData?.id || apiLoading) return
    const pt = selectedPurchase.purchaseTransaction || {}

    if (selectedPurchase.crLedgerId) {
      const matchedLedger = partyLedgers.find((l) => l.id === selectedPurchase.crLedgerId)
      if (matchedLedger) {
        setLedger(matchedLedger.name)
        setLedgerId(matchedLedger.id)
      }
    }

    if (pt.addressFull) {
      setAddressFull(pt.addressFull)
      setAddress(pt.addressFull.replace(/\n/g, ', '))
    } else if (selectedPurchase.crLedgerId) {
      const matchedLedger = partyLedgers.find((l) => l.id === selectedPurchase.crLedgerId)
      if (matchedLedger) {
        const combined = [matchedLedger.address, matchedLedger.mobile || matchedLedger.contactPerson].filter(Boolean).join('\n')
        setAddressFull(combined)
        setAddress(combined.replace(/\n/g, ', '))
      }
    }

    if (pt.stateCode) {
      const { label, code } = parseStateFromCode(pt.stateCode, pt.stateLabel)
      setStateLabel(label)
      setStateCode(code)
    } else if (pt.stateLabel) {
      const { label, code } = parseStateFromCode('', pt.stateLabel)
      setStateLabel(label)
      setStateCode(code)
    } else if (selectedPurchase.crLedgerId) {
      const matchedLedger = partyLedgers.find((l) => l.id === selectedPurchase.crLedgerId)
      if (matchedLedger?.state) {
        const { label, code } = parseStateFromLedger(matchedLedger.state)
        setStateLabel(label)
        setStateCode(code)
      }
    }

    if (selectedPurchase.drLedgerId) {
      const matchedPurchaseLedger = purchaseLedgerList.find((l) => l.id === selectedPurchase.drLedgerId)
      if (matchedPurchaseLedger) {
        setPurchaseLedger(matchedPurchaseLedger.displayName)
        setPurchaseLedgerId(matchedPurchaseLedger.id)
      }
    }

    if (selectedPurchase.inwardNo) setOrigInvNo(selectedPurchase.inwardNo)
    if (selectedPurchase.transItems?.[0]?.itemHsn) setHsnCode(selectedPurchase.transItems[0].itemHsn)

    if (selectedPurchase.transItems && selectedPurchase.transItems.length > 0) {
      const mappedRows = selectedPurchase.transItems.map((ti) => ({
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
      }))
      mappedRows.push(emptyRow())
      setRows(mappedRows)
    }
  }, [selectedPurchase, apiLoading, partyLedgers, purchaseLedgerList, initialData?.id])

  // ── Matrix Calculations ────────────────────────────────────────────────────
  const totals = useMemo(() => {
    let qty = 0, sub = 0, tax = 0
    rows.forEach((r) => {
      const q  = parseFloat(r.qty)  || 0
      const rt = parseFloat(r.rate) || 0
      const tx = parseFloat(r.tax)  || 0
      const base   = q * rt
      const taxAmt = base * (tx / 100)
      qty += q; sub += base; tax += taxAmt
    })
    const ro = roundOffAuto
      ? (() => {
          const raw = sub + tax
          const dec = raw - Math.floor(raw)
          return dec >= 0.5 ? parseFloat((1 - dec).toFixed(2)) : parseFloat((-dec).toFixed(2))
        })()
      : (parseFloat(roundOffManual) || 0)
    return { qty, sub, tax, ro, net: sub + tax + ro }
  }, [rows, roundOffAuto, roundOffManual])

  const calcRow = (r) => {
    const q  = parseFloat(r.qty)  || 0
    const rt = parseFloat(r.rate) || 0
    const tx = parseFloat(r.tax)  || 0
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

  // ── Select Line Item ───────────────────────────────────────────────────────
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
          sku:          item.sku   || '',
          unit:         item.uom   || 'NOS',
          rate:         item.purchasePrice || item.salesPrice || '0.00',
          tax:          item.gst   || '0',
          qty:          '1',
          currentStock: item.currentStock ?? null,
        })
      })
      if (prev[prev.length - 1].id === rowId) updated.push(emptyRow())
      return updated
    })

    if (item.hsn && item.hsn.trim()) setHsnCode(item.hsn.trim())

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
      r.id === itemModalRowId ? { ...r, batch: modalBatch, expiry: modalExpiry, remark: modalRemark } : r
    ))
    setItemModal(false)
  }

  // ── Address Handlers ───────────────────────────────────────────────────────
  const openAddressModal = () => { setAddressModalVal(addressFull); setAddressModal(true) }
  const saveAddress = () => {
    setAddressFull(addressModalVal)
    setAddress(addressModalVal.replace(/\n/g, ', '))
    setAddressModal(false)
  }

  // ── Cash Layout Conversions ────────────────────────────────────────────────
  const handleCashToggle = (v) => {
    setIsCash(v)
    if (v) {
      if (!isManualLedger && cashLedger) {
        setLedger(cashLedger.name)
        setLedgerId(cashLedger.id)
        const combined = [cashLedger.address, cashLedger.mobile].filter(Boolean).join('\n')
        setAddressFull(combined)
        setAddress(combined.replace(/\n/g, ', '))
        const { label, code } = parseStateFromLedger(cashLedger.state || '')
        setStateLabel(label)
        setStateCode(code)
      }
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
    }
  }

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
        const combined = [cashLedger.address, cashLedger.mobile].filter(Boolean).join('\n')
        setAddressFull(combined)
        setAddress(combined.replace(/\n/g, ', '))
        const { label, code } = parseStateFromLedger(cashLedger.state || '')
        setStateLabel(label)
        setStateCode(code)
      }
    }
  }

  // ── Select Original Invoice ───────────────────────────────────────────────
  const handleOrigInvSelect = (inv) => {
    setOrigInvNo(inv.docNo)
    if (inv.ledgerId) {
      const matchedLedger = partyLedgers.find((l) => l.id === inv.ledgerId)
      if (matchedLedger) {
        setLedger(matchedLedger.name)
        setLedgerId(matchedLedger.id)
        const combined = [matchedLedger.address, matchedLedger.mobile || matchedLedger.contactPerson].filter(Boolean).join('\n')
        setAddressFull(combined)
        setAddress(combined.replace(/\n/g, ', '))
      } else if (inv.ledgerName) {
        setLedger(inv.ledgerName)
      }
    }

    if (inv.addressFull) {
      setAddressFull(inv.addressFull)
      setAddress(inv.addressFull.replace(/\n/g, ', '))
    }

    if (inv.stateCode) {
      const { label, code } = parseStateFromCode(inv.stateCode, inv.stateLabel)
      setStateLabel(label)
      setStateCode(code)
    } else if (inv.stateLabel) {
      const { label, code } = parseStateFromCode('', inv.stateLabel)
      setStateLabel(label)
      setStateCode(code)
    }
    setErrors((p) => ({ ...p, origInvNo: '' }))
  }

  // ── Regional Tax Split ─────────────────────────────────────────────────────
  const gstSplit = useMemo(() => {
    if (totals.tax <= 0) return null
    const companyStateCode = currentCompany?.stateCode?.split('-')[0]
    const partyStateCode   = stateCode?.split('-')[0]
    if (partyStateCode && partyStateCode === companyStateCode) {
      const h = (totals.tax / 2).toFixed(2)
      return { text: `Includes ₹${h} CGST & ₹${h} SGST`, color: 'text-green-600' }
    }
    if (stateCode) return { text: `Includes ₹${totals.tax.toFixed(2)} IGST`, color: 'text-blue-600' }
    return { text: 'Select State to preview GST split', color: 'text-red-500' }
  }, [totals.tax, stateCode, currentCompany])

  const hsnError = hsnCode && !validateHsn(hsnCode)
    ? `HSN must be 4, 6 or 8 digits (currently ${hsnCode.trim().length})`
    : ''

  // ── Field Isolation Boundary Validation (Immediate & onBlur Hooks) ────────
  const validateField = useCallback((field, directVal = null) => {
    setErrors((p) => {
      const currentErrors = { ...p }

      switch (field) {
        case 'ledger':
          if (!isManualLedger && !ledgerId && !ledger.trim()) {
            currentErrors.ledger = 'Party Ledger is required'
          } else if (isManualLedger && !manualPartyName.trim()) {
            currentErrors.ledger = 'Party description is required'
          } else {
            delete currentErrors.ledger
          }
          break
        case 'purchaseLedger':
          if (!purchaseLedgerId) {
            currentErrors.purchaseLedger = 'Purchase Ledger is required'
          } else {
            delete currentErrors.purchaseLedger
          }
          break
        case 'origInvNo':
          if (!origInvNo.trim()) {
            currentErrors.origInvNo = 'Original Invoice No is required'
          } else {
            delete currentErrors.origInvNo
          }
          break
        case 'returnDate':
          const targetDate = directVal !== null ? directVal : returnDate
          if (!targetDate) {
            currentErrors.returnDate = 'Return Date is required'
          } else {
            const todayStr = new Date().toISOString().split('T')[0]
            if (targetDate > todayStr) {
              currentErrors.returnDate = 'Future date entries are strictly blocked'
              toast.warn('Future date entries are strictly blocked', { containerId: 'purchase-return-toast' })
            } else if (companyValidFrom && targetDate < companyValidFrom) {
              currentErrors.returnDate = `Date is before company active period (${companyValidFrom})`
              toast.warn(`Date is before company active period (${companyValidFrom})`, { containerId: 'purchase-return-toast' })
            } else if (companyValidTo && targetDate > companyValidTo) {
              currentErrors.returnDate = `Date is after company active period (${companyValidTo})`
              toast.warn(`Date is after company active period (${companyValidTo})`, { containerId: 'purchase-return-toast' })
            } else {
              delete currentErrors.returnDate
            }
          }
          break
        case 'hsnCode':
          if (hsnCode && !validateHsn(hsnCode)) {
            currentErrors.hsnCode = 'HSN must be 4, 6 or 8 digits'
          } else {
            delete currentErrors.hsnCode
          }
          break
        default:
          break
      }
      return currentErrors
    })
  }, [ledgerId, ledger, isManualLedger, manualPartyName, purchaseLedgerId, origInvNo, returnDate, hsnCode, companyValidFrom, companyValidTo])

  // ── Structural Form Asserts ────────────────────────────────────────────────
  const validate = () => {
    const e = {}
    if (isManualLedger) {
      if (!manualPartyName.trim()) e.ledger = 'Party description is required'
    } else {
      if (!ledgerId && !ledger.trim()) e.ledger = 'Party Ledger is required'
    }
    if (!purchaseLedgerId)                 e.purchaseLedger = 'Purchase Ledger is required'
    if (!origInvNo.trim())                 e.origInvNo = 'Original Invoice No is required'

    if (!returnDate) {
      e.returnDate = 'Return Date is required'
    } else {
      const todayStr = new Date().toISOString().split('T')[0]
      if (returnDate > todayStr) e.returnDate = 'Future date entries are strictly blocked'
      else if (companyValidFrom && returnDate < companyValidFrom) e.returnDate = `Date is before company active period (${companyValidFrom})`
      else if (companyValidTo && returnDate > companyValidTo) e.returnDate = `Date is after company active period (${companyValidTo})`
    }

    if (hsnCode && !validateHsn(hsnCode)) e.hsnCode = 'HSN must be 4, 6 or 8 digits'

    const validRows = rows.filter((r) => r.name.trim() && (parseFloat(r.qty) || 0) > 0 && (parseFloat(r.rate) || 0) > 0)
    if (!validRows.length) e.grid = 'At least one item with Name, Qty > 0 and Rate > 0 is required'

    setErrors(e)
    return Object.keys(e).length === 0
  }

  // ── Debit Note Commit Routines ─────────────────────────────────────────────
  const showDnEdit = () => {
    setDnEditing(true)
    setDnError('')
    setTimeout(() => dnSeqInputRef.current?.focus(), 30)
  }

  const saveDebitNoteNo = () => {
    const seqNum = parseInt(dnSeq) || 0
    if (!dnSeq.trim()) { setDnError('Debit Note sequence cannot be empty.'); return }
    if (seqNum <= 0)   { setDnError('Debit Note No must be greater than 0.'); return }
    if (!initialData?.id && seqNum < maxDnSeq) {
      setDnError(`Cannot be less than current max (${dnPrefix}${maxDnSeq}).`)
      return
    }
    setDnError('')
    setDnEditing(false)
  }

  const cancelDnEdit = () => {
    setDnEditing(false)
    setDnError('')
  }

  // ── Save/Commit Payload (Matched exactly to Master design criteria) ────────
  const handleSave = async () => {
    if (!validate()) {
      toast.warn('Please fix highlighted form layout anomalies.', { containerId: 'purchase-return-toast' })
      return
    }

    const fullDN = `${dnPrefix}${dnSeq}`
    const seqNum = parseInt(dnSeq) || 0

    if (!initialData?.id && seqNum < maxDnSeq) {
      toast.error(`Debit Note No cannot be less than current maximum (${dnPrefix}${maxDnSeq})`, { containerId: 'purchase-return-toast' })
      return
    }

    if (!initialData?.id) {
      try {
        const exists = await checkInwardNoExists(companyId, fullDN)
        if (exists) {
          toast.error(`Debit Note No "${fullDN}" already exists.`, { containerId: 'purchase-return-toast' })
          return
        }
      } catch { /* proceed */ }
    }

    setSaving(true)
    setSaveError('')

    const validRows = rows.filter((r) => r.name.trim() && (parseFloat(r.qty) || 0) > 0)

    const payload = {
      companyId,
      transType:   'PurchaseReturn',
      docNo:       fullDN,
      transDate:   returnDate,
      crLedgerId:  isManualLedger ? null : ledgerId,
      drLedgerId:  purchaseLedgerId,
      inwardNo:    origInvNo.trim(),
      transRemark: overallRemark,
      netAmount:   totals.net,
      hsnCode,
      roundOff:    totals.ro,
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
        itemHsn:     hsnCode || null,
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
        await updatePurchaseReturn(initialData.id, payload)
        toast.success('Purchase Return updated successfully!', { containerId: 'purchase-return-toast' })
      } else {
        await createPurchaseReturn(payload)
        toast.success('Purchase Return saved successfully!', { containerId: 'purchase-return-toast' })
      }
      setTimeout(() => onSave?.(), 800)
    } catch (err) {
      setSaveError(err.message || 'Save execution failure.')
      toast.error(err.message || 'Save execution failure.', { containerId: 'purchase-return-toast' })
    } finally {
      setSaving(false)
    }
  }

  // ── Shortcuts Hook ─────────────────────────────────────────────────────────
  useEffect(() => {
    const handler = (e) => {
      if (e.key === 'Escape') {
        if (itemModal)    { setItemModal(false);    return }
        if (addressModal) { setAddressModal(false); return }
        onClose()
        return
      }
      if (e.key === 'F2' && !itemModal && !addressModal && !readOnly && !saving) {
        e.preventDefault()
        handleSave()
      }
    }
    document.addEventListener('keydown', handler)
    return () => document.removeEventListener('keydown', handler)
  }, [itemModal, addressModal, rows, ledger, origInvNo, readOnly, saving])

  const activeItemModalRow = rows.find((r) => r.id === itemModalRowId)
  const hasItemDetails     = config.batch || config.expiry || config.remark

  const handleEnterKey = (e, nextRef) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      nextRef?.current?.focus?.()
    }
  }

  return (
    <>
      <ToastContainer
        containerId="purchase-return-toast"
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

        {/* ── TOP BAR ───────────────────────────────────────────────────────── */}
        <div className="px-4 py-2 bg-white border-b border-[#d1d1d1] flex items-center justify-between shrink-0 shadow-sm z-20">
          <div className="flex items-center gap-4 flex-wrap">
            <button
              type="button"
              onClick={onClose}
              className="flex items-center gap-1.5 px-2.5 py-1 text-[12px] font-medium text-gray-700 bg-white border border-gray-300 rounded-[3px] hover:bg-gray-50 h-[28px] cursor-pointer"
              title="Back to Purchase Return"
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
              </svg>
              Back
            </button>
            <span className="text-[17px] font-bold text-[#005fb8]">
              {readOnly ? 'View Purchase Return' : initialData?.id ? 'Edit Purchase Return' : 'Purchase Return Entry'}
            </span>
            <div className="h-5 w-px bg-gray-300" />

            {/* Cash Toggle Option */}
            {!readOnly && (
              <label className="flex items-center gap-2 text-[13px] font-semibold text-gray-700 cursor-pointer select-none">
                <span className="relative inline-block w-[34px] h-[18px]">
                  <input
                    type="checkbox"
                    className="opacity-0 w-0 h-0 absolute"
                    checked={isCash}
                    onChange={(e) => handleCashToggle(e.target.checked)}
                  />
                  <span className="absolute inset-0 rounded-full transition-colors duration-200" style={{ backgroundColor: isCash ? '#005fb8' : '#ccc' }} />
                  <span className="absolute w-[14px] h-[14px] bg-white rounded-full top-[2px] transition-transform duration-200" style={{ left: isCash ? '18px' : '2px' }} />
                </span>
                Cash
              </label>
            )}

            {readOnly && (
              <span className={`px-2 py-0.5 text-[11px] font-bold rounded-full border uppercase ${isCash ? 'bg-blue-100 text-blue-800 border-blue-200' : 'bg-purple-100 text-purple-800 border-purple-200'}`}>
                {isCash ? '💵 Cash' : '🏦 Credit'}
              </span>
            )}

            {saveError && (
              <span className="text-[12px] text-red-600 font-medium bg-red-50 border border-red-200 px-2 py-0.5 rounded">
                {saveError}
              </span>
            )}
          </div>

          {/* Compound Debit Note Number Wrapper Layout */}
          <div className="flex items-center gap-2 shrink-0 flex-wrap">
            {!dnEditing ? (
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-bold text-red-800 uppercase tracking-wide whitespace-nowrap">
                  DEBIT NOTE NO
                </span>
                <div className="relative">
                  <input
                    type="text"
                    className="w-[160px] pr-7 h-[28px] border border-red-300 rounded-[3px] px-2 text-[14px] font-extrabold font-mono text-red-700 text-center outline-none cursor-default"
                    style={{ background: '#fff5f5' }}
                    value={`${dnPrefix}${dnSeq}`}
                    readOnly
                    tabIndex={-1}
                  />
                  {!readOnly && (
                    <button
                      className="absolute right-1 top-1/2 -translate-y-1/2 p-1 rounded-[2px] text-red-700 hover:bg-red-100 transition-colors"
                      onClick={showDnEdit}
                      title="Edit Debit Note Sequence No"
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
                  SET DEBIT NOTE
                </span>
                <div className="flex items-center border border-[#93c5fd] rounded-[3px] overflow-hidden h-[27px] bg-white">
                  <select
                    value={dnPrefix}
                    onChange={(e) => { setDnPrefix(e.target.value); setDnError('') }}
                    className="h-full border-none border-r border-[#93c5fd] bg-[#eff6ff] text-[#005fb8] font-bold font-mono text-[13px] px-1.5 outline-none cursor-pointer"
                  >
                    {dnPrefixList.map((p) => <option key={p} value={p}>{p}</option>)}
                  </select>
                  <input
                    ref={dnSeqInputRef}
                    type="text"
                    className="w-[72px] h-full border-none text-[14px] font-extrabold font-mono text-[#1e293b] px-2 outline-none text-center"
                    value={dnSeq}
                    onChange={(e) => {
                      setDnSeq(e.target.value.replace(/\D/g, ''))
                      setDnError('')
                    }}
                    onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); saveDebitNoteNo() } }}
                  />
                  <button className="h-full px-2 border-none bg-[#eff6ff] text-[#005fb8] flex items-center cursor-pointer transition-colors hover:bg-[#005fb8] hover:text-white" onClick={saveDebitNoteNo} title="Save">
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7" /></svg>
                  </button>
                  <button className="h-full px-2 border-none bg-[#f5f5f5] text-[#666] flex items-center cursor-pointer transition-colors hover:bg-[#6b7280] hover:text-white" onClick={cancelDnEdit} title="Cancel">
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>
                  </button>
                </div>
              </div>
            )}

            {dnError && (
              <span className="text-[11px] text-red-600 font-medium bg-red-50 border border-red-200 px-2 py-0.5 rounded whitespace-nowrap">
                {dnError}
              </span>
            )}
          </div>
        </div>

        {/* ── BODY FORM LAYOUT ──────────────────────────────────────────────── */}
        <div className="flex-1 overflow-hidden flex flex-col">

          {/* Header Form Input Fields */}
          <div className="bg-white px-4 py-3 border-b border-gray-200 shrink-0 flex gap-8">

            {/* LEFT SIDE COLUMN CONTAINER */}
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
                      renderOption={(o) => `${o.name || ''}${o.group ? ` (${o.group})` : ''}`}
                      onSelect={(o) => {
                        setLedger(o.name)
                        setLedgerId(o.id)
                        const combined = [o.address, o.mobile || o.contactPerson].filter(Boolean).join('\n')
                        setAddressFull(combined)
                        setAddress(combined.replace(/\n/g, ', '))
                        const { label, code } = parseStateFromLedger(o.state || '')
                        setStateLabel(label)
                        setStateCode(code)
                        setErrors((p) => ({ ...p, ledger: '' }))
                      }}
                      disabled={readOnly || isCash}
                      error={!!errors.ledger}
                      onBlur={() => validateField('ledger')}
                      onEnterMoveNext={() => stateRef.current?.focus()}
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
                        <button className={`${btnI} text-gray-400 hover:text-[#005fb8]`} onClick={openAddressModal} title="Edit Contact Info">
                          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" /></svg>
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

            {/* RIGHT SIDE COLUMN CONTAINER */}
            <div className="w-1/2 flex flex-col gap-3">
              <div className="grid grid-cols-2 gap-3">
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
                      const selected = purchaseLedgerList.find((o) => String(o.id) === String(val))
                      if (selected) {
                        setPurchaseLedger(selected.displayName)
                        setPurchaseLedgerId(selected.id)
                        setErrors((p) => ({ ...p, purchaseLedger: '' }))
                      }
                    }}
                    onBlur={() => validateField('purchaseLedger')}
                    onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); hsnRef.current?.focus() } }}
                  >
                    <option value="">-- Select --</option>
                    {purchaseLedgerList.map((item) => (
                      <option key={item.id} value={String(item.id)}>{item.displayName}</option>
                    ))}
                  </select>
                  <ErrMsg msg={errors.purchaseLedger} />
                </div>
                <div>
                  <label className={`${lbl} ${hsnError ? 'text-red-500' : 'text-[#005fb8]'}`}>HSN Code</label>
                  <input
                    ref={hsnRef}
                    type="text"
                    inputMode="numeric"
                    maxLength={8}
                    className={hsnError ? fcErr : readOnly ? fcRo : fc}
                    placeholder="4 / 6 / 8 digits"
                    value={hsnCode}
                    readOnly={readOnly}
                    onChange={(e) => setHsnCode(e.target.value.replace(/\D/g, '').slice(0, 8))}
                    onBlur={() => validateField('hsnCode')}
                    onKeyDown={(e) => handleEnterKey(e, dateRef)}
                  />
                  <ErrMsg msg={hsnError || errors.hsnCode} />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className={`${lbl} ${errors.returnDate ? 'text-red-500' : 'text-[#005fb8]'}`}>Return Date *</label>
                  <input
                    ref={dateRef}
                    type="date"
                    className={errors.returnDate ? fcErr : readOnly ? fcRo : fc}
                    value={returnDate}
                    readOnly={readOnly}
                    onChange={(e) => {
                      const val = e.target.value
                      setReturnDate(val)
                      validateField('returnDate', val)
                    }}
                    onBlur={() => validateField('returnDate')}
                    onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); origInvoiceRef.current?.focus() } }}
                  />
                  <ErrMsg msg={errors.returnDate} />
                </div>
                <div>
                  <Combo
                    ref={origInvoiceRef}
                    label="Original Invoice No. *"
                    accentLabel
                    placeholder={apiLoading ? 'Invoices loading...' : 'Select Invoice...'}
                    value={origInvNo}
                    onChange={(val) => { setOrigInvNo(val); setErrors((p) => ({ ...p, origInvNo: '' })) }}
                    options={origInvOptions}
                    renderOption={(o) => o.docNo}
                    onSelect={handleOrigInvSelect}
                    disabled={readOnly}
                    error={!!errors.origInvNo}
                    onBlur={() => validateField('origInvNo')}
                    onEnterMoveNext={() => {
                      const firstItemRowInput = document.querySelector('tbody tr:first-child td:nth-child(' + (config.sku ? '3' : '2') + ') input')
                      firstItemRowInput?.focus()
                    }}
                  />
                  <ErrMsg msg={errors.origInvNo} />
                </div>
              </div>
            </div>
          </div>

          {/* ── ITEM DATA ENTRY MATRIX TABULAR GRID ────────────────────────── */}
          <div className="flex-1 overflow-auto bg-gray-50 p-2 pb-2">
            {errors.grid && (
              <div className="mb-2 px-3 py-2 bg-red-50 border border-red-200 rounded text-[12px] text-red-600 font-medium flex items-center gap-2">
                <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" /></svg>
                {errors.grid}
              </div>
            )}

            <table className="w-full bg-white border border-gray-300 shadow-sm" style={{ whiteSpace: 'nowrap', borderCollapse: 'collapse' }}>
              <thead>
                <tr className="bg-red-50 border-b border-gray-300">
                  <th style={{ width: 40, textAlign: 'center', padding: '8px 6px', fontSize: 12, fontWeight: 600, borderRight: '1px solid #d1d5db' }}>#</th>
                  {config.sku && ( <th style={{ width: 120, padding: '8px 6px', fontSize: 12, fontWeight: 600, borderRight: '1px solid #d1d5db' }}>Item Code</th> )}
                  <th style={{ minWidth: 250, padding: '8px 6px', fontSize: 12, fontWeight: 600, borderRight: '1px solid #d1d5db' }}>Item Name</th>
                  <th style={{ width: 80, padding: '8px 6px', fontSize: 12, fontWeight: 600, textAlign: 'right', borderRight: '1px solid #d1d5db' }}>Qty</th>
                  <th style={{ width: 70, padding: '8px 6px', fontSize: 12, fontWeight: 600, textAlign: 'center', borderRight: '1px solid #d1d5db' }}>Unit</th>
                  <th style={{ width: 90, padding: '8px 6px', fontSize: 12, fontWeight: 600, textAlign: 'right', borderRight: '1px solid #d1d5db' }}>Price/Unit</th>
                  <th style={{ width: 70, padding: '8px 6px', fontSize: 12, fontWeight: 600, textAlign: 'right', borderRight: '1px solid #d1d5db' }}>Tax %</th>
                  <th style={{ width: 90, padding: '8px 6px', fontSize: 12, fontWeight: 600, textAlign: 'right', borderRight: '1px solid #d1d5db' }}>Tax Amt</th>
                  <th style={{ width: 100, padding: '8px 6px', fontSize: 12, fontWeight: 600, textAlign: 'right' }}>Amount</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row, idx) => (
                  <tr key={row.id} className="border-b border-gray-200 hover:bg-[#fff5f5] transition-colors">
                    <td style={{ padding: '3px 4px', borderRight: '1px solid #eee', textAlign: 'center' }}>
                      <div className="flex items-center justify-between px-0.5">
                        <span className="text-[11px] font-bold text-gray-400 w-4">{idx + 1}</span>
                        {!readOnly && (
                          <button className={`${btnI} text-red-400 hover:bg-red-50 hover:text-red-600 p-0.5`} onClick={() => removeRow(row.id)} tabIndex={-1}>
                            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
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
                        {hasItemDetails && (
                          <button className={`${btnI} p-1 shrink-0 ${(row.batch || row.expiry || row.remark) ? 'text-[#005fb8] bg-blue-100' : 'text-gray-400'}`} tabIndex={-1} onClick={() => openItemDetails(row.id)} title="Item Specifications">
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" /></svg>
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
                        list={readOnly ? undefined : 'unit-list-pr'}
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

                    <td style={{ padding: '3px 4px', borderRight: '1px solid #eee' }}>
                      {readOnly ? (
                        <input className={`${gi} text-right cursor-default pointer-events-none`} value={`${row.tax}%`} readOnly tabIndex={-1} />
                      ) : (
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
                                const itemNameInput = nextRow?.querySelector('td:nth-child(' + (config.sku ? '3' : '2') + ') input')
                                itemNameInput?.focus()
                              } else {
                                const newRow = emptyRow()
                                setRows((prev) => [...prev, newRow])
                                setTimeout(() => {
                                  const tbody = e.target.closest('tbody')
                                  const lastRow = tbody?.lastElementChild
                                  const itemNameInput = lastRow?.querySelector('td:nth-child(' + (config.sku ? '3' : '2') + ') input')
                                  itemNameInput?.focus()
                                }, 50)
                              }
                            }
                          }}
                        >
                          {TAX_OPTIONS.map((t) => <option key={t} value={t}>{t}%</option>)}
                        </select>
                      )}
                    </td>

                    <td style={{ padding: '3px 4px', borderRight: '1px solid #eee' }}>
                      <input className={`${gi} text-right text-gray-400 cursor-default pointer-events-none`} value={row.taxAmt} readOnly tabIndex={-1} />
                    </td>

                    <td style={{ padding: '3px 4px' }}>
                      <input className={`${gi} text-right font-semibold text-red-600 cursor-default pointer-events-none`} value={row.total} readOnly tabIndex={-1} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {!readOnly && (
              <datalist id="unit-list-pr">
                <option value="NOS" /><option value="PCS" /><option value="KGS" /><option value="MTR" /><option value="LTR" />
              </datalist>
            )}
          </div>

          {/* ── FOOTER TOTALS SEGMENT ───────────────────────────────────────── */}
          <div className="bg-white border-t border-gray-300 shrink-0 flex">
            <div className="w-[55%] p-3 border-r border-gray-200">
              <label className={lbl}>Overall Return Remark</label>
              <textarea
                ref={remarkRef}
                className={`${readOnly ? fcRo : fc} h-auto resize-vertical min-h-[60px]`}
                placeholder={readOnly ? '' : 'Add generic transaction details...'}
                value={overallRemark}
                readOnly={readOnly}
                onChange={(e) => setOverallRemark(e.target.value)}
              />
            </div>

            <div className="w-[45%] p-3 bg-gray-50 flex flex-col justify-center gap-1.5">
              <div className="flex justify-between items-center text-[13px] text-gray-600 px-2">
                <span>Total Items: <strong className="text-gray-900 ml-1">{totals.qty}</strong></span>
                <div className="flex items-center gap-4">
                  <span>Total Taxable:</span>
                  <span className="font-medium text-gray-900 w-24 text-right">{totals.sub.toFixed(2)}</span>
                </div>
              </div>
              <div className="flex justify-end items-center text-[13px] text-gray-600 px-2">
                <div className="flex items-center gap-4">
                  <span>Total Tax:</span>
                  <span className="font-medium text-gray-900 w-24 text-right">{totals.tax.toFixed(2)}</span>
                </div>
              </div>
              <div className="flex justify-end items-center text-[13px] text-gray-600 px-2">
                <div className="flex items-center gap-4">
                  <label className={`flex items-center gap-1 text-[12px] font-medium text-gray-700 ${readOnly ? 'cursor-default' : 'cursor-pointer'}`}>
                    <input type="checkbox" className="accent-[#005fb8] cursor-pointer" checked={roundOffAuto} disabled={readOnly} onChange={() => setRoundOffAuto((p) => !p)} />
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
                    <span className="text-[16px] font-bold text-red-700">Return Amount:</span>
                    <span className="text-[20px] font-bold text-red-700 w-32 text-right">
                      - ₹ {totals.net.toFixed(2)}
                    </span>
                  </div>
                  {gstSplit && ( <div className={`text-[11px] font-medium ${gstSplit.color}`}>{gstSplit.text}</div> )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ── LOWER VIEWPORT ACTION CONTAINER ─────────────────────────────── */}
        <div className="p-3 bg-white border-t border-[#d1d1d1] flex justify-end items-center gap-3 shrink-0 shadow-[0_-2px_10px_rgba(0,0,0,0.05)]">
          <button className={btnD} onClick={onClose} disabled={saving}>{readOnly ? 'Close' : 'Cancel'}</button>
          {!readOnly && (
            <button className={`${btnP} px-6 ${saving ? 'opacity-60 cursor-not-allowed' : ''}`} onClick={handleSave} disabled={saving}>
              {saving ? 'Saving...' : 'Save (F2)'}
            </button>
          )}
        </div>
      </div>

      {/* ── ADDRESS MODAL ────────────────────────────────────────────────── */}
      {addressModal && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center" style={{ backgroundColor: 'rgba(0,0,0,0.4)', backdropFilter: 'blur(2px)' }}>
          <div className="bg-white rounded-md shadow-2xl w-[400px] flex flex-col">
            <div className="px-5 py-3 border-b border-gray-200 flex justify-between items-center bg-gray-50 rounded-t-md">
              <h3 className="font-bold text-[#005fb8]">{readOnly ? 'Contact Info' : 'Edit Contact Info'}</h3>
              <button className={`${btnI} text-gray-400 hover:text-gray-700`} onClick={() => setAddressModal(false)}>
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>
            <div className="p-5">
              <label className={lbl}>Full Address &amp; Contact Info</label>
              <textarea className={`${readOnly ? fcRo : fc} min-h-[100px] h-auto resize-vertical`} value={addressModalVal} readOnly={readOnly} onChange={(e) => setAddressModalVal(e.target.value)} placeholder="Complete business address..." />
            </div>
            <div className="p-4 border-t border-gray-200 bg-gray-50 rounded-b-md flex justify-end gap-3">
              <button className={btnD} onClick={() => setAddressModal(false)}>{readOnly ? 'Close' : 'Cancel'}</button>
              {!readOnly && ( <button className={`${btnP} px-6`} onClick={saveAddress}>Update Info</button> )}
            </div>
          </div>
        </div>
      )}

      {/* ── ITEM SPECIFICATIONS MODAL LAYER ─────────────────────────────── */}
      {itemModal && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center" style={{ backgroundColor: 'rgba(0,0,0,0.4)', backdropFilter: 'blur(2px)' }}>
          <div className="bg-white rounded-md shadow-2xl w-[420px] flex flex-col">
            <div className="px-5 py-3 border-b border-gray-200 flex justify-between items-center bg-gray-50 rounded-t-md">
              <h3 className="font-bold text-[#005fb8]">Item Extra Details</h3>
              <button className={`${btnI} text-gray-400 hover:text-gray-700`} onClick={() => setItemModal(false)}>
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>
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
                    <input type="text" className={readOnly ? fcRo : fc} value={modalBatch} readOnly={readOnly} onChange={(e) => setModalBatch(e.target.value)} placeholder="Batch Code" />
                  </div>
                )}
                {config.expiry && (
                  <div>
                    <label className={lbl}>Expiry Date</label>
                    <input type="date" className={readOnly ? fcRo : fc} value={modalExpiry} readOnly={readOnly} onChange={(e) => setModalExpiry(e.target.value)} />
                  </div>
                )}
              </div>
              {config.remark && (
                <div>
                  <label className={lbl}>Item Remark</label>
                  <textarea className={`${readOnly ? fcRo : fc} min-h-[60px] h-auto resize-vertical`} value={modalRemark} readOnly={readOnly} onChange={(e) => setModalRemark(e.target.value)} placeholder="Add remarks..." />
                </div>
              )}
            </div>
            <div className="p-4 border-t border-gray-200 bg-gray-50 rounded-b-md flex justify-end gap-3">
              <button className={btnD} onClick={() => setItemModal(false)}>{readOnly ? 'Close' : 'Cancel'}</button>
              {!readOnly && ( <button className={`${btnP} px-6`} onClick={saveItemDetails}>Save Details</button> )}
            </div>
          </div>
        </div>
      )}
    </>
  )
}

export default PurchaseReturnAdd


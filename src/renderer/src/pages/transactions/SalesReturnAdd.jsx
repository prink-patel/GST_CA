import React, {
  useState, useEffect, useRef, useCallback, useMemo,
  forwardRef, useImperativeHandle,
} from 'react'
import { useSettingsStore } from '../../store/settingsStore'
import { useCompanyStore } from '../../store/companyStore'
import { getItems } from '../../services/itemApi'
import { getLedgers } from '../../services/ledgerApi'
import { getAvailableSalesForReturn } from '../../services/salesApi'
import {
  createSalesReturn,
  updateSalesReturn,
  getNextCreditNoteNo,
  checkCreditNoteNoExists,
} from '../../services/salesApi'
import { toast, ToastContainer } from 'react-toastify'
import 'react-toastify/dist/ReactToastify.css'

// ── Constants ─────────────────────────────────────────────────────────────────

const TAX_OPTIONS = [0, 0.25, 3, 5, 18, 40]
const CN_PREFIXES = ['CN-', 'CN/26-27/', 'RET-', 'CR-']

// ── FIXED RETURN LEDGER OPTIONS ───────────────────────────────────────────────
const RETURN_LEDGER_OPTIONS = [
  { id: 'LOCAL_SALES_RETURN', displayName: 'Local Sales Return' },
  { id: 'INTERSTATE_SALES_RETURN', displayName: 'Interstate Sales Return' },
]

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

const ErrMsg = ({ msg }) =>
  msg ? <p className="text-[10px] text-red-500 mt-0.5 font-medium">{msg}</p> : null

// ── Combo ─────────────────────────────────────────────────────────────────────

const Combo = forwardRef(({
  label, accentLabel, placeholder, value, onChange,
  options, renderOption, onSelect, disabled = false, error = false,
  onBlur, onEnterMoveNext,
}, ref) => {
  const [open, setOpen]               = useState(false)
  const [search, setSearch]           = useState(value)
  const [highlightIdx, setHighlightIdx] = useState(-1)
  const wrapRef  = useRef(null)
  const inputRef = useRef(null)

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

  const filtered = options.filter((o) =>
    getLabel(o).toLowerCase().includes((search || '').toLowerCase())
  )

  useEffect(() => { setHighlightIdx(-1) }, [filtered.length])

  const baseClass = error ? `${fcErr} pr-6` : disabled ? `${fcRo} pr-6` : `${fc} pr-6`

  const handleKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      if (!open) { setOpen(true); setHighlightIdx(0); return }
      setHighlightIdx((p) => Math.min(p + 1, filtered.length - 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setHighlightIdx((p) => Math.max(p - 1, 0))
    } else if (e.key === 'Enter') {
      e.preventDefault()
      if (open && highlightIdx >= 0 && filtered[highlightIdx]) {
        const o = filtered[highlightIdx]
        onSelect(o)
        setSearch(renderOption ? renderOption(o) : getLabel(o))
        setOpen(false); setHighlightIdx(-1)
        setTimeout(() => onEnterMoveNext?.(), 50)
      } else if (open && filtered.length === 1) {
        const o = filtered[0]
        onSelect(o)
        setSearch(renderOption ? renderOption(o) : getLabel(o))
        setOpen(false); setHighlightIdx(-1)
        setTimeout(() => onEnterMoveNext?.(), 50)
      } else if (!open) {
        onEnterMoveNext?.()
      }
    } else if (e.key === 'Escape') {
      setOpen(false)
    }
  }

  return (
    <div ref={wrapRef} className="relative w-full">
      {label && (
        <label className={`${lbl} ${accentLabel ? (error ? 'text-red-500' : 'text-[#005fb8]') : (error ? 'text-red-500' : '')}`}>
          {label}
        </label>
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
          onBlur={() => {
            setTimeout(() => {
              if (!wrapRef.current?.contains(document.activeElement)) onBlur?.()
            }, 150)
          }}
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
              className={`px-2 py-1.5 text-[13px] cursor-pointer border-b border-[#f0f0f0] ${i === highlightIdx ? 'bg-[#f0f7ff] text-[#005fb8]' : 'text-[#333] hover:bg-[#f0f7ff]'}`}
              onMouseDown={(e) => {
                e.preventDefault()
                onSelect(o)
                setSearch(renderOption ? renderOption(o) : getLabel(o))
                setOpen(false); setHighlightIdx(-1)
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

// ── ItemCombo ─────────────────────────────────────────────────────────────────

const ItemCombo = forwardRef(({ value, onChange, onSelect, readOnly, items = [], onEnterMoveNext }, ref) => {
  const [open, setOpen]               = useState(false)
  const [highlightIdx, setHighlightIdx] = useState(-1)
  const wrapRef  = useRef(null)
  const inputRef = useRef(null)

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
      setHighlightIdx((p) => Math.min(p + 1, filtered.length - 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setHighlightIdx((p) => Math.max(p - 1, 0))
    } else if (e.key === 'Enter') {
      e.preventDefault()
      if (open && highlightIdx >= 0 && filtered[highlightIdx]) {
        onSelect(filtered[highlightIdx]); setOpen(false); setHighlightIdx(-1)
        setTimeout(() => onEnterMoveNext?.(), 50)
      } else if (open && filtered.length === 1) {
        onSelect(filtered[0]); setOpen(false); setHighlightIdx(-1)
        setTimeout(() => onEnterMoveNext?.(), 50)
      } else if (!open) { onEnterMoveNext?.() }
    } else if (e.key === 'Escape') { setOpen(false) }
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
        placeholder="Search item..."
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
                <span className="text-[12px] font-semibold text-[#005fb8]">
                  ₹{it.salesPrice || it.purchasePrice || '0.00'}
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

// ── Helpers ───────────────────────────────────────────────────────────────────

const emptyRow = () => ({
  id: Math.random(),
  itemId: null,
  sku: '', name: '', unit: 'NOS',
  returnQty: '1', maxQty: 9999,
  rate: '0.00', tax: '0',
  taxAmt: '0.00', total: '0.00',
  batch: '', expiry: '', remark: '',
  selected: true,
})

const calcRow = (r, isRegularGST) => {
  const qty    = parseFloat(r.returnQty) || 0
  const rate   = parseFloat(r.rate)      || 0
  const tax    = isRegularGST ? (parseFloat(r.tax) || 0) : 0
  const base   = qty * rate
  const taxAmt = base * (tax / 100)
  return { ...r, taxAmt: taxAmt.toFixed(2), total: (base + taxAmt).toFixed(2) }
}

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
  return {
    label: opt ? opt.label : parts.slice(1).join('-') || rawState,
    code:  rawState,
  }
}

const mapRecordToForm = (record) => {
  if (!record) return null
  const st = record.salesTransaction || {}
  const { label: parsedStateLabel, code: parsedStateCode } =
    parseStateFromCode(st.stateCode, st.stateLabel)

  return {
    id:               record.id,
    refTransId:       record.refTransId    || null,
    customerLedgerId: record.crLedgerId    || null,
    customerName:     record.crLedger?.name || '',
    returnLedgerId:   record.drLedgerId    || null,
    returnLedger:     record.drLedger?.name || '',
    addressFull:      st.addressFull       || '',
    stateLabel:       parsedStateLabel,
    stateCode:        parsedStateCode,
    cnNo:             record.docNo         || '',
    transDate:        record.transDate     || '',
    origInvNo:        record.inwardNo      || '',
    overallRemark:    record.transRemark   || '',
    isCash:           st.isCash            || false,
    manualPartyName:  st.manualPartyName   || '',
    isManualLedger:   !!(st.manualPartyName && !record.crLedgerId),
    creditDays:       st.creditDays        || '0',
    dueDate:          st.dueDate           || '',
    roundOff:         st.roundOff          || 0,
    rows: (record.transItems || []).map((ti) => ({
      id:        Math.random(),
      itemId:    ti.itemId     || null,
      sku:       ti.itemSku    || '',
      name:      ti.itemName   || '',
      unit:      ti.itemUom    || 'NOS',
      returnQty: String(ti.itemQty     || 1),
      maxQty:    9999,
      rate:      String(ti.itemRate    || '0.00'),
      tax:       String(ti.itemTaxrate || '0'),
      taxAmt:    String(ti.itemTaxAmt  || '0.00'),
      total:     String(ti.itemTotal   || '0.00'),
      batch:     ti.itemBatch  || '',
      expiry:    ti.itemExpiry || '',
      remark:    ti.itemRemark || '',
      selected:  true,
    })),
  }
}

// ── Main Component ────────────────────────────────────────────────────────────

const SalesReturnAdd = ({
  onSave,
  onClose,
  initialData = null,
  isEditMode  = false,
  readOnly    = false,
}) => {
  const today              = new Date().toISOString().split('T')[0]
  const { currentCompany } = useCompanyStore()
  const companyId          = currentCompany?.id
  const companyRegType     = currentCompany?.regType || 'Regular'
  const isRegularGST       = companyRegType === 'Regular'
  const companyStateCode   = currentCompany?.stateCode?.split('-')[0] || ''

  const rawSettings = useSettingsStore((s) => s.config)
  const getPrefixList = useSettingsStore((s) => s.getPrefixList)
  const cnPrefixList = useMemo(
    () => getPrefixList('creditNotePrefixes', 'creditNotePrefix'),
    [rawSettings, getPrefixList]
  )

  const salesReturnConfig = useMemo(() => ({
    sku:                rawSettings.showSalesReturnSku     ?? true,
    batch:              rawSettings.showSalesReturnBatch   ?? true,
    expiry:             rawSettings.showSalesReturnExpiry  ?? true,
    remark:             rawSettings.showSalesReturnRemark  ?? true,
    merge:              rawSettings.mergeSalesSimilarItems ?? true,
    autoOpen:           rawSettings.autoOpenSalesItemDetails ?? true,
    creditNotePrefix:   rawSettings.creditNotePrefix       || 'CN-',
    creditNoteStartSeq: rawSettings.creditNoteStartSeq     || '1001',
  }), [rawSettings])

  // ── Phase ─────────────────────────────────────────────────────────────────
  const [phase, setPhase] = useState(isEditMode || readOnly ? 'form' : 'select')

  // ── Picker state ──────────────────────────────────────────────────────────
  const [pickerSearch,   setPickerSearch]   = useState('')
  const [pickerFromDate, setPickerFromDate] = useState('')
  const [pickerToDate,   setPickerToDate]   = useState('')

  // ── API data ──────────────────────────────────────────────────────────────
  const [itemList,   setItemList]   = useState([])
  const [ledgerList, setLedgerList] = useState([])
  const [salesList,  setSalesList]  = useState([])
  const [apiLoading, setApiLoading] = useState(true)

  useEffect(() => {
    if (!companyId) return
    const load = async () => {
      setApiLoading(true)
      try {
        const [items, ledgers, sales] = await Promise.all([
          getItems(companyId),
          getLedgers(companyId),
          getAvailableSalesForReturn(companyId),
        ])
        
        setItemList(items)
        setLedgerList(ledgers)
        setSalesList(sales)
      } catch (err) {
        console.error('[SalesReturnAdd] Load error:', err)
        toast.error('Failed to load data: ' + (err.message || ''))
      } finally {
        setApiLoading(false)
      }
    }
    load()
  }, [companyId])

  // ── Customer ledgers (Sundry Debtors & Sundry Creditors) ───────────────────
  const customerLedgers = useMemo(() =>
    ledgerList
      .filter((l) =>
        l.group?.toLowerCase().includes('sundry debtors') ||
        l.group?.toLowerCase().includes('sundry creditors')
      )
      .map((l) => ({
        ...l,
        displayName: l.name || l.ledgerName || l.partyName || l.accountName || l.title || `Ledger ${l.id}`,
        name: l.name || l.ledgerName || l.partyName || l.accountName || l.title || '',
      }))
  , [ledgerList])

  // ── Cash ledger detection ─────────────────────────────────────────────────
  const cashLedger = useMemo(() =>
    ledgerList.find((l) => {
      const name = (l.name || l.ledgerName || '').toLowerCase()
      return (
        name === 'cash' ||
        name === 'cash in hand' ||
        (name.includes('cash') && name.includes('hand')) ||
        name.startsWith('cash')
      )
    })
  , [ledgerList])

  // ── Sales invoice options for picker ──────────────────────────────────────
  const salesInvoiceOptions = useMemo(() =>
    salesList.map((s) => {
      const st = s.salesTransaction || {}
      return {
        id:          s.id,
        invNo:       s.docNo           || '',
        invDate:     s.transDate       || '',
        customer:    s.crLedger?.name  || st.manualPartyName || '',
        ledgerId:    s.crLedgerId,
        ledgerName:  s.crLedger?.name  || '',
        addressFull: st.addressFull    || '',
        stateCode:   st.stateCode      || '',
        stateLabel:  st.stateLabel     || '',
        taxableAmt:  s.netAmount       || 0,
        items:       s.transItems      || [],
      }
    })
  , [salesList])

  // ── Parsed initial data ───────────────────────────────────────────────────
  const parsed = useMemo(() => initialData ? mapRecordToForm(initialData) : null, [initialData])

  // ── Credit Note number ────────────────────────────────────────────────────
  const parseCnNo = (s) => {
    if (!s) return { prefix: salesReturnConfig.creditNotePrefix, seq: '' }
    const match = s.match(/^([^0-9]*)([0-9].*)$/)
    return match
      ? { prefix: match[1] || salesReturnConfig.creditNotePrefix, seq: match[2] }
      : { prefix: salesReturnConfig.creditNotePrefix, seq: s }
  }
  const parsedCn = parseCnNo(parsed?.cnNo)

  const [cnPrefix,  setCnPrefix]  = useState(parsedCn.prefix)
  const [cnSeq,     setCnSeq]     = useState(parsedCn.seq)
  const [cnEditing, setCnEditing] = useState(false)
  const [cnError,   setCnError]   = useState('')
  const [maxCnSeq,  setMaxCnSeq]  = useState(0)
  const cnSeqRef = useRef(null)

  useEffect(() => {
    if (initialData?.id || !companyId) return
    const fetchNext = async () => {
      try {
        const result = await getNextCreditNoteNo(
          companyId, cnPrefix, salesReturnConfig.creditNoteStartSeq
        )
        setCnSeq(String(result.nextSeq))
        setMaxCnSeq(result.maxSeq || 0)
      } catch {
        setCnSeq(salesReturnConfig.creditNoteStartSeq || '1001')
        setMaxCnSeq(0)
      }
    }
    fetchNext()
  }, [companyId, cnPrefix, initialData?.id, salesReturnConfig.creditNoteStartSeq])

  // ── Form state ────────────────────────────────────────────────────────────
  const [selectedSaleId,  setSelectedSaleId]  = useState(parsed?.refTransId       || null)
  const [isCash,          setIsCash]          = useState(parsed?.isCash            || false)
  const [isManualLedger,  setIsManualLedger]  = useState(parsed?.isManualLedger    || false)
  const [manualPartyName, setManualPartyName] = useState(parsed?.manualPartyName   || '')
  const [customerId,      setCustomerId]      = useState(parsed?.customerLedgerId  || null)
  const [customerName,    setCustomerName]    = useState(parsed?.customerName      || '')
  const [addressFull,     setAddressFull]     = useState(parsed?.addressFull       || '')
  const [addressDisplay,  setAddressDisplay]  = useState((parsed?.addressFull || '').replace(/\n/g, ', '))
  const [stateLabel,      setStateLabel]      = useState(parsed?.stateLabel        || '')
  const [stateCode,       setStateCode]       = useState(parsed?.stateCode         || '')
  const [returnLedgerId,  setReturnLedgerId]  = useState(parsed?.returnLedgerId    || 'LOCAL_SALES_RETURN')
  const [returnLedger,    setReturnLedger]    = useState(parsed?.returnLedger      || 'Local Sales Return')
  const [transDate,       setTransDate]       = useState(parsed?.transDate         || today)
  const [origInvNo,       setOrigInvNo]       = useState(parsed?.origInvNo         || '')
  const [overallRemark,   setOverallRemark]   = useState(parsed?.overallRemark     || '')
  const [creditDays,      setCreditDays]      = useState(parsed?.creditDays        || '0')
  const [dueDate,         setDueDate]         = useState(parsed?.dueDate           || '')

  // ── Auto-update return ledger based on state ──────────────────────────────
  useEffect(() => {
    if (!stateCode || !companyStateCode) return
    
    const partyStateCode = stateCode.split('-')[0]
    const isLocal = partyStateCode === companyStateCode
    
    if (isLocal) {
      setReturnLedgerId('LOCAL_SALES_RETURN')
      setReturnLedger('Local Sales Return')
    } else {
      setReturnLedgerId('INTERSTATE_SALES_RETURN')
      setReturnLedger('Interstate Sales Return')
    }
  }, [stateCode, companyStateCode])

  // ── Rows ──────────────────────────────────────────────────────────────────
  const [rows, setRows] = useState(() => {
    if (parsed?.rows?.length) return parsed.rows
    return [emptyRow()]
  })

  // ── UI state ──────────────────────────────────────────────────────────────
  const [errors,    setErrors]    = useState({})
  const [saving,    setSaving]    = useState(false)
  const [saveError, setSaveError] = useState('')

  const [addressModal,    setAddressModal]    = useState(false)
  const [addressModalVal, setAddressModalVal] = useState('')
  const [itemModal,       setItemModal]       = useState(false)
  const [itemModalRowId,  setItemModalRowId]  = useState(null)
  const [modalBatch,      setModalBatch]      = useState('')
  const [modalExpiry,     setModalExpiry]     = useState('')
  const [modalRemark,     setModalRemark]     = useState('')

  // ── Refs ──────────────────────────────────────────────────────────────────
  const customerRef   = useRef(null)
  const stateRef      = useRef(null)
  const returnLedRef  = useRef(null)
  const dateRef       = useRef(null)
  const origInvRef    = useRef(null)
  const creditDaysRef = useRef(null)
  const dueDateRef    = useRef(null)
  const remarkRef     = useRef(null)

  // ── Totals ────────────────────────────────────────────────────────────────
  const totals = useMemo(() => {
    let qty = 0, sub = 0, tax = 0
    rows.forEach((r) => {
      if (!r.selected) return
      const q    = parseFloat(r.returnQty) || 0
      const rate = parseFloat(r.rate)      || 0
      const t    = isRegularGST ? (parseFloat(r.tax) || 0) : 0
      const base = q * rate
      qty += q
      sub += base
      tax += base * (t / 100)
    })
    const raw = sub + tax
    const dec = raw - Math.floor(raw)
    const ro  = dec >= 0.5
      ? parseFloat((1 - dec).toFixed(2))
      : parseFloat((-dec).toFixed(2))
    return { qty, sub, tax, ro, net: raw + ro }
  }, [rows, isRegularGST])

  // ── Row helpers ───────────────────────────────────────────────────────────
  const updateRow = useCallback((id, field, val) => {
    setRows((prev) =>
      prev.map((r) => r.id === id ? calcRow({ ...r, [field]: val }, isRegularGST) : r)
    )
  }, [isRegularGST])

  const toggleRow = useCallback((id, checked) => {
    setRows((prev) => prev.map((r) => r.id === id ? { ...r, selected: checked } : r))
  }, [])

  const removeRow = useCallback((id) => {
    setRows((prev) => {
      const next = prev.filter((r) => r.id !== id)
      return next.length ? next : [emptyRow()]
    })
  }, [])

  const updateQty = useCallback((id, value) => {
    setRows((prev) =>
      prev.map((r) => {
        if (r.id !== id) return r
        let val = parseFloat(value)
        if (isNaN(val) || val <= 0) val = 1
        if (val > r.maxQty) {
          toast.warn(`Cannot return more than originally sold (${r.maxQty}).`)
          val = r.maxQty
        }
        return calcRow({ ...r, returnQty: String(val) }, isRegularGST)
      })
    )
  }, [isRegularGST])

  // ── Select item ───────────────────────────────────────────────────────────
  const selectItem = useCallback((rowId, item) => {
    if (salesReturnConfig.merge) {
      const existing = rows.find((r) => r.name === item.name && r.id !== rowId && r.selected)
      if (existing) {
        setRows((prev) =>
          prev.map((r) => {
            if (r.id === existing.id)
              return calcRow({ ...r, returnQty: String(parseFloat(r.returnQty) + 1) }, isRegularGST)
            if (r.id === rowId)
              return { ...r, name: '', sku: '', itemId: null }
            return r
          })
        )
        return
      }
    }
    setRows((prev) => {
      const updated = prev.map((r) => {
        if (r.id !== rowId) return r
        return calcRow({
          ...r,
          itemId:    item.id   || null,
          name:      item.name,
          sku:       item.sku  || '',
          unit:      item.uom  || 'NOS',
          rate:      item.salesPrice || item.purchasePrice || '0.00',
          tax:       item.gst  || '0',
          returnQty: '1',
          maxQty:    9999,
          selected:  true,
        }, isRegularGST)
      })
      if (prev[prev.length - 1].id === rowId) updated.push(emptyRow())
      return updated
    })
    if (errors.grid) setErrors((p) => ({ ...p, grid: '' }))
    if (salesReturnConfig.autoOpen && (salesReturnConfig.batch || salesReturnConfig.expiry || salesReturnConfig.remark)) {
      setTimeout(() => {
        setItemModalRowId(rowId)
        setModalBatch('')
        setModalExpiry('')
        setModalRemark('')
        setItemModal(true)
      }, 0)
    }
  }, [rows, salesReturnConfig, isRegularGST, errors.grid])

  // ── Item detail modal ─────────────────────────────────────────────────────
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
    setRows((prev) =>
      prev.map((r) =>
        r.id === itemModalRowId
          ? { ...r, batch: modalBatch, expiry: modalExpiry, remark: modalRemark }
          : r
      )
    )
    setItemModal(false)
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
        setCustomerName(cashLedger.name || cashLedger.ledgerName || 'Cash')
        setCustomerId(cashLedger.id)
        const combined = [
          cashLedger.address,
          cashLedger.mobile || cashLedger.phone
        ].filter(Boolean).join('\n')
        setAddressFull(combined)
        setAddressDisplay(combined.replace(/\n/g, ', '))
        const { label, code } = parseStateFromLedger(cashLedger.state || '')
        setStateLabel(label); setStateCode(code)
      }
      setCreditDays('0'); setDueDate('')
    } else {
      setIsManualLedger(false); setManualPartyName('')
      if (cashLedger && customerId === cashLedger.id) {
        setCustomerName(''); setCustomerId(null)
        setAddressFull(''); setAddressDisplay('')
        setStateLabel(''); setStateCode('')
      }
      setCreditDays('0'); setDueDate('')
    }
  }

  // ── Manual ledger toggle ──────────────────────────────────────────────────
  const handleManualLedgerToggle = (checked) => {
    setIsManualLedger(checked)
    if (checked) {
      setCustomerName(''); setCustomerId(null); setManualPartyName('')
      setErrors((p) => ({ ...p, customer: '' }))
    } else {
      setManualPartyName('')
    }
  }

  // ── Credit days ───────────────────────────────────────────────────────────
  const handleCreditDaysChange = (val) => {
    setCreditDays(val)
    const d = new Date(transDate)
    const days = parseInt(val) || 0
    if (days > 0 && !isNaN(d)) {
      d.setDate(d.getDate() + days)
      setDueDate(d.toISOString().split('T')[0])
    } else {
      setDueDate('')
    }
  }

  // ── Load invoice into form ────────────────────────────────────────────────
  const loadInvoiceData = (inv) => {
    setSelectedSaleId(inv.id)

    if (inv.ledgerId) {
      const matchedLedger = ledgerList.find((l) => l.id === inv.ledgerId)
      if (matchedLedger) {
        setCustomerName(matchedLedger.name || matchedLedger.ledgerName || 'Unknown')
        setCustomerId(matchedLedger.id)
        const combined = [
          matchedLedger.address,
          matchedLedger.mobile || matchedLedger.phone || matchedLedger.contactPerson
        ].filter(Boolean).join('\n')
        setAddressFull(combined)
        setAddressDisplay(combined.replace(/\n/g, ', '))
        if (matchedLedger.creditDays) handleCreditDaysChange(matchedLedger.creditDays)
      } else if (inv.ledgerName) {
        setCustomerName(inv.ledgerName)
      }
    }

    const { label, code } = parseStateFromCode(inv.stateCode, inv.stateLabel)
    setStateLabel(label || '')
    setStateCode(code || '')
    setOrigInvNo(inv.invNo)
    setIsManualLedger(false)
    setErrors({})

    if (inv.items && inv.items.length > 0) {
      setRows(
        inv.items.map((ti) =>
          calcRow({
            id:        Math.random(),
            itemId:    ti.itemId    || null,
            sku:       ti.itemSku   || '',
            name:      ti.itemName  || '',
            unit:      ti.itemUom   || 'NOS',
            returnQty: String(ti.itemQty || 1),
            maxQty:    parseFloat(ti.itemQty) || 9999,
            rate:      String(ti.itemRate    || '0.00'),
            tax:       String(ti.itemTaxrate || '0'),
            taxAmt:    '0.00',
            total:     '0.00',
            batch:     ti.itemBatch  || '',
            expiry:    ti.itemExpiry || '',
            remark:    ti.itemRemark || '',
            selected:  true,
          }, isRegularGST)
        )
      )
    } else {
      setRows([emptyRow()])
    }

    setPhase('form')
  }

  // ── Manual (skip) ─────────────────────────────────────────────────────────
  const loadManual = () => {
    setSelectedSaleId(null)
    setIsManualLedger(true)
    setCustomerName(''); setCustomerId(null)
    setAddressFull(''); setAddressDisplay('')
    setStateLabel(''); setStateCode('')
    setOrigInvNo('')
    setRows([emptyRow()])
    setErrors({})
    setPhase('form')
  }

  // ── CN number helpers ─────────────────────────────────────────────────────
  const showCnEdit = () => {
    if (readOnly) return
    setCnEditing(true); setCnError('')
    setTimeout(() => cnSeqRef.current?.focus(), 30)
  }

  const saveCnNumber = () => {
    const seqNum = parseInt(cnSeq) || 0
    if (!cnSeq.trim()) { setCnError('Credit note sequence cannot be empty.'); return }
    if (seqNum <= 0)   { setCnError('Credit note number must be greater than 0.'); return }
    if (!initialData?.id && seqNum < maxCnSeq) {
      setCnError(`Cannot be less than current max (${cnPrefix}${maxCnSeq}).`); return
    }
    setCnError(''); setCnEditing(false)
  }

  const cancelCnEdit = () => { setCnEditing(false); setCnError('') }

  // ── GST split display ─────────────────────────────────────────────────────
  const gstSplitDisplay = useMemo(() => {
    if (!isRegularGST) return null
    if (totals.tax <= 0) return null
    const partyStateCode = stateCode?.split('-')[0]
    if (!stateCode) return { text: 'Select State to preview GST split', color: 'text-red-500' }
    if (partyStateCode && partyStateCode === companyStateCode) {
      const half = (totals.tax / 2).toFixed(2)
      return { text: `Includes ₹${half} CGST & ₹${half} SGST`, color: 'text-green-600' }
    }
    return { text: `Includes ₹${totals.tax.toFixed(2)} IGST`, color: 'text-blue-600' }
  }, [totals.tax, stateCode, companyStateCode, isRegularGST])

  // ── Validate ──────────────────────────────────────────────────────────────
  const validate = () => {
    const e = {}
    if (isManualLedger) {
      if (!manualPartyName.trim()) e.customer = 'Customer description is required'
    } else {
      if (!customerId && !customerName.trim()) e.customer = 'Customer is required'
    }
    if (!returnLedgerId) e.returnLedger = 'Return Ledger is required'
    if (!transDate)      e.transDate    = 'Date is required'
    if (!stateCode && !stateLabel.trim()) e.state = 'Place of Supply is required'
    const fullCn = `${cnPrefix}${cnSeq}`
    if (!fullCn.trim() || !cnSeq.trim()) e.cnNo = 'Credit Note No. is required'
    const selectedRows = rows.filter(
      (r) => r.selected && r.name.trim() && (parseFloat(r.returnQty) || 0) > 0
    )
    if (!selectedRows.length) e.grid = 'At least one item must be selected with Qty > 0'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  // ── Save ──────────────────────────────────────────────────────────────────
  const handleSave = useCallback(async () => {
    if (readOnly) return
    if (!validate()) {
      toast.warn('Please fix the highlighted errors before saving.')
      return
    }

    const fullCn = `${cnPrefix}${cnSeq}`
    const seqNum = parseInt(cnSeq) || 0

    if (!initialData?.id && seqNum < maxCnSeq) {
      toast.error(`Credit Note No cannot be less than current maximum (${cnPrefix}${maxCnSeq})`)
      return
    }

    if (!initialData?.id) {
      try {
        const exists = await checkCreditNoteNoExists(companyId, fullCn)
        if (exists) {
          toast.error(`Credit Note No "${fullCn}" already exists. Please use a different number.`)
          return
        }
      } catch (err) {
        console.warn('[handleSave] CN check failed:', err)
      }
    }

    setSaving(true)
    setSaveError('')

    const selectedRows = rows.filter(
      (r) => r.selected && r.name.trim() && (parseFloat(r.returnQty) || 0) > 0
    )

    const payload = {
      companyId,
      transType:       'SalesReturn',
      refTransId:      selectedSaleId,
      docNo:           fullCn,
      transDate,
      inwardNo:        origInvNo.trim() || null,
      crLedgerId:      isManualLedger ? null : customerId,
      drLedgerId:      returnLedgerId,
      drLedgerName:    returnLedger,
      transRemark:     overallRemark,
      netAmount:       totals.net,
      roundOff:        totals.ro,
      stateCode,
      stateLabel,
      addressFull,
      isCash,
      manualPartyName: isManualLedger ? manualPartyName.trim() : null,
      creditDays:      String(creditDays),
      dueDate:         dueDate || null,
      items: selectedRows.map((r, i) => ({
        itemId:      r.itemId || null,
        itemName:    r.name,
        itemSku:     r.sku,
        itemUom:     r.unit,
        itemQty:     parseFloat(r.returnQty) || 0,
        itemRate:    parseFloat(r.rate)       || 0,
        itemTaxrate: isRegularGST ? (parseFloat(r.tax) || 0) : 0,
        itemTaxAmt:  parseFloat(r.taxAmt)     || 0,
        itemTotal:   parseFloat(r.total)      || 0,
        itemBatch:   r.batch  || null,
        itemExpiry:  r.expiry || null,
        itemRemark:  r.remark || null,
        sortOrder:   i,
      })),
    }

    try {
      if (initialData?.id) {
        await updateSalesReturn(initialData.id, payload)
        toast.success('Sales return updated successfully!')
      } else {
        await createSalesReturn(payload)
        toast.success('Sales return saved successfully!')
      }
      setTimeout(() => onSave?.(), 800)
    } catch (err) {
      console.error('[handleSave] Save error:', err)
      setSaveError(err.message || 'Save failed. Please try again.')
      toast.error(err.message || 'Save failed.')
    } finally {
      setSaving(false)
    }
  }, [
    readOnly, rows, transDate, cnPrefix, cnSeq, customerId, customerName,
    isManualLedger, manualPartyName, returnLedgerId, returnLedger, stateCode, stateLabel,
    addressFull, origInvNo, overallRemark, isCash, creditDays, dueDate,
    totals, initialData, companyId, onSave, maxCnSeq, isRegularGST, selectedSaleId,
  ])

  // ── Keyboard shortcuts ────────────────────────────────────────────────────
  useEffect(() => {
    const handler = (e) => {
      if (e.key === 'Escape') {
        if (itemModal)    { setItemModal(false);    return }
        if (addressModal) { setAddressModal(false); return }
        if (cnEditing)    { setCnEditing(false);    return }
        if (phase === 'form' && !isEditMode && !readOnly) { setPhase('select'); return }
        onClose(); return
      }
      if (e.key === 'F2' && phase === 'form' && !itemModal && !addressModal && !readOnly) {
        e.preventDefault(); handleSave()
      }
    }
    document.addEventListener('keydown', handler)
    return () => document.removeEventListener('keydown', handler)
  }, [itemModal, addressModal, cnEditing, phase, isEditMode, readOnly, handleSave, onClose])

  const handleEnterKey = (e, nextRef) => {
    if (e.key === 'Enter') { e.preventDefault(); nextRef?.current?.focus?.() }
  }

  // ── Filtered picker list ──────────────────────────────────────────────────
  const filteredInvoices = useMemo(() => {
    let list = salesInvoiceOptions
    if (pickerFromDate) list = list.filter((inv) => inv.invDate >= pickerFromDate)
    if (pickerToDate)   list = list.filter((inv) => inv.invDate <= pickerToDate)
    if (pickerSearch.trim()) {
      const s = pickerSearch.toLowerCase()
      list = list.filter(
        (inv) =>
          inv.customer.toLowerCase().includes(s) ||
          inv.invNo.toLowerCase().includes(s)
      )
    }
    return list
  }, [salesInvoiceOptions, pickerSearch, pickerFromDate, pickerToDate])

  const activeItemModalRow = rows.find((r) => r.id === itemModalRowId)
  const hasItemDetails     = salesReturnConfig.batch || salesReturnConfig.expiry || salesReturnConfig.remark
  const fmt = (n) => Number(n).toLocaleString('en-IN', { minimumFractionDigits: 2 })

  // ══════════════════════════════════════════════════════════════════════════
  // PHASE 1 — SELECT INVOICE
  // ══════════════════════════════════════════════════════════════════════════
  if (phase === 'select') {
    return (
      <div className="flex flex-col h-full bg-gray-50">

        <div className="px-4 py-3 bg-white border-b border-gray-200 flex items-center justify-between shrink-0 shadow-sm">
          <div className="flex items-center gap-4">
            <button
              className="flex items-center gap-1.5 px-3 py-1.5 text-[12px] font-medium text-gray-600 bg-white border border-gray-300 rounded-[3px] hover:bg-gray-50 h-[28px] transition-colors"
              onClick={onClose}
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
              </svg>
              Back
            </button>
            <div className="h-5 w-px bg-gray-300" />
            <span className="text-[16px] font-bold text-[#005fb8]">Select Sales Invoice to Return</span>
            {apiLoading && <span className="text-[12px] text-gray-400 animate-pulse">Loading invoices...</span>}
          </div>
          <button
            className="px-3 py-1.5 text-[12px] font-medium text-[#005fb8] bg-white border border-blue-200 rounded-[3px] hover:bg-blue-50 h-[28px] transition-colors"
            onClick={loadManual}
          >
            + Skip / Manual Return
          </button>
        </div>

        <div className="bg-white px-4 py-3 border-b border-gray-200 flex gap-4 items-end shrink-0">
          <div>
            <label className="block text-[11px] font-semibold text-gray-500 mb-1">From Date</label>
            <input type="date" className="border border-gray-300 rounded-[3px] px-2 py-1 text-[12px] h-[26px] outline-none focus:border-[#005fb8] w-32" value={pickerFromDate} onChange={(e) => setPickerFromDate(e.target.value)} />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-gray-500 mb-1">To Date</label>
            <input type="date" className="border border-gray-300 rounded-[3px] px-2 py-1 text-[12px] h-[26px] outline-none focus:border-[#005fb8] w-32" value={pickerToDate} onChange={(e) => setPickerToDate(e.target.value)} />
          </div>
          <div className="flex-1 max-w-sm">
            <label className="block text-[11px] font-semibold text-gray-500 mb-1">Search Customer / Invoice No.</label>
            <input type="text" className="w-full border border-gray-300 rounded-[3px] px-2 py-1 text-[12px] h-[26px] outline-none focus:border-[#005fb8]" placeholder="Search..." value={pickerSearch} onChange={(e) => setPickerSearch(e.target.value)} />
          </div>
        </div>

        <div className="flex-1 overflow-auto">
          <table className="w-full border-collapse whitespace-nowrap">
            <thead>
              <tr>
                {['Invoice No.', 'Date', 'Customer', 'Amount', 'Action'].map((h, i) => (
                  <th key={i} className="sticky top-0 bg-[#f0f0f0] text-gray-800 text-[12px] font-semibold px-3 py-2 border-b border-r border-gray-300 z-[5]"
                    style={{ textAlign: i === 3 ? 'right' : i === 4 ? 'center' : 'left' }}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filteredInvoices.map((inv) => (
                <tr key={inv.id} className="hover:bg-blue-50 transition-colors">
                  <td className="px-3 py-2 border-b border-r border-gray-100 text-[12px] font-medium text-gray-700">{inv.invNo}</td>
                  <td className="px-3 py-2 border-b border-r border-gray-100 text-[12px] text-gray-600">{inv.invDate}</td>
                  <td className="px-3 py-2 border-b border-r border-gray-100 text-[12px] font-medium text-[#005fb8]">{inv.customer}</td>
                  <td className="px-3 py-2 border-b border-r border-gray-100 text-[12px] font-bold text-gray-800 text-right">₹ {fmt(inv.taxableAmt)}</td>
                  <td className="px-3 py-2 border-b border-r border-gray-100 text-center">
                    <button
                      className="px-3 py-0.5 text-[11px] font-medium text-white bg-[#005fb8] hover:bg-[#004a91] rounded-[3px] h-[22px] transition-colors"
                      onClick={() => loadInvoiceData(inv)}
                    >
                      Create Return →
                    </button>
                  </td>
                </tr>
              ))}
              {filteredInvoices.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-[13px] text-gray-400">
                    {apiLoading ? 'Loading invoices...' : 'No invoices available for return.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    )
  }

  // ══════════════════════════════════════════════════════════════════════════
  // PHASE 2 — ENTRY FORM
  // ══════════════════════════════════════════════════════════════════════════
  return (
    <div className="flex flex-col h-full bg-white">

      {/* ═══ TOP TOOLBAR ═══ */}
      <div className="px-4 py-2 bg-white border-b border-gray-300 flex items-center justify-between shrink-0 shadow-sm z-20">
        <div className="flex items-center gap-4 flex-wrap">
          {!isEditMode && !readOnly && (
            <button
              className="flex items-center gap-1 px-2 py-1 text-[11px] text-gray-500 hover:text-[#005fb8] hover:bg-gray-100 rounded transition-colors"
              onClick={() => setPhase('select')}
              title="Back to invoice selection"
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
              </svg>
            </button>
          )}

          <span className="text-[17px] font-bold text-[#005fb8]">
            {readOnly ? 'View Sales Return' : isEditMode ? 'Edit Sales Return' : 'Sales Return Entry'}
          </span>
          <div className="h-5 w-px bg-gray-300" />

          {/* Cash toggle */}
          <label className="flex items-center gap-2 text-[13px] text-gray-700 font-semibold cursor-pointer select-none">
            <span className="relative inline-block w-[34px] h-[18px]">
              <input type="checkbox" checked={isCash} onChange={(e) => handleCashToggle(e.target.checked)} disabled={readOnly} className="opacity-0 w-0 h-0 absolute" />
              <span className="absolute inset-0 rounded-full transition-colors duration-200" style={{ backgroundColor: isCash ? '#005fb8' : '#ccc' }} />
              <span className="absolute w-[14px] h-[14px] bg-white rounded-full top-[2px] transition-transform duration-200" style={{ left: isCash ? '18px' : '2px' }} />
            </span>
            Cash Return
          </label>

          {saveError && (
            <span className="text-[12px] text-red-600 font-medium bg-red-50 border border-red-200 px-2 py-0.5 rounded">
              {saveError}
            </span>
          )}
        </div>

        {/* Credit Note Number */}
        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          {!cnEditing ? (
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-bold text-red-800 uppercase tracking-wide whitespace-nowrap">CREDIT NOTE NO</span>
              <div className="relative">
                <input
                  type="text"
                  value={`${cnPrefix}${cnSeq}`}
                  readOnly
                  tabIndex={-1}
                  className={`w-36 text-center text-[14px] font-mono font-extrabold bg-red-100 border rounded px-2 h-[26px] pr-8 outline-none ${errors.cnNo ? 'border-red-500 text-red-700' : 'border-red-500 text-red-800'}`}
                />
                {!readOnly && (
                  <button type="button" onClick={showCnEdit} className="absolute right-1 top-1/2 -translate-y-1/2 text-red-700 hover:text-red-900 hover:bg-red-200 p-1 rounded transition-colors" title="Edit Credit Note Number">
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                    </svg>
                  </button>
                )}
              </div>
              {errors.cnNo && <span className="text-[11px] text-red-500 font-medium">{errors.cnNo}</span>}
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-bold text-[#005fb8] uppercase tracking-wide whitespace-nowrap">SET CR. NOTE</span>
              <div className="flex items-center border border-blue-400 rounded overflow-hidden bg-white h-[26px] shadow-sm">
                <select
                  value={cnPrefix}
                  onChange={(e) => { setCnPrefix(e.target.value); setCnError('') }}
                  className="bg-blue-50 border-r border-blue-300 text-[13px] font-mono font-bold text-[#005fb8] outline-none px-1 h-full cursor-pointer"
                >
                  {cnPrefixList.map((p) => <option key={p} value={p}>{p}</option>)}
                </select>
                <input
                  ref={cnSeqRef}
                  type="text"
                  value={cnSeq}
                  onChange={(e) => { setCnSeq(e.target.value.replace(/\D/g, '')); setCnError('') }}
                  onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); saveCnNumber() } }}
                  className="w-20 text-[14px] font-mono font-extrabold text-gray-800 outline-none px-2 h-full"
                  placeholder="0000"
                />
                <button type="button" onClick={saveCnNumber} className="bg-blue-100 hover:bg-[#005fb8] hover:text-white text-[#005fb8] px-2 h-full flex items-center border-l border-blue-300 transition-colors">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7" />
                  </svg>
                </button>
                <button type="button" onClick={cancelCnEdit} className="bg-gray-100 hover:bg-gray-500 hover:text-white text-gray-600 px-2 h-full flex items-center border-l border-gray-300 transition-colors">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            </div>
          )}
          {cnError && (
            <span className="text-[11px] text-red-600 font-medium bg-red-50 border border-red-200 px-2 py-0.5 rounded whitespace-nowrap">
              {cnError}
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
                  <input type="checkbox" className="accent-[#005fb8] w-3 h-3 cursor-pointer" checked={isManualLedger} onChange={(e) => handleManualLedgerToggle(e.target.checked)} />
                  <span className="text-[10px] font-bold text-[#555] uppercase tracking-wide leading-tight">Take name as description without creating ledger</span>
                </label>
              )}

              {isManualLedger ? (
                <div>
                  <input
                    ref={customerRef}
                    type="text"
                    list="ledger-suggestions-datalist"
                    className={errors.customer ? fcErr : readOnly ? fcRo : fc}
                    placeholder="Enter or select customer name..."
                    value={manualPartyName}
                    readOnly={readOnly}
                    onChange={(e) => {
                      setManualPartyName(e.target.value)
                      if (e.target.value.trim()) setErrors((p) => ({ ...p, customer: '' }))
                    }}
                    onKeyDown={(e) => handleEnterKey(e, stateRef)}
                  />
                  {!readOnly && (
                    <datalist id="ledger-suggestions-datalist">
                      {customerLedgers.map((l, i) => (
                        <option key={i} value={l.displayName} />
                      ))}
                    </datalist>
                  )}
                  <ErrMsg msg={errors.customer} />
                </div>
              ) : (
                <div>
                  <Combo
                    ref={customerRef}
                    placeholder={
                      apiLoading
                        ? 'Loading...'
                        : isCash
                        ? 'Cash Ledger (Auto)'
                        : 'Select Customer...'
                    }
                    value={customerName}
                    onChange={(val) => setCustomerName(val)}
                    options={customerLedgers}
                    renderOption={(o) => {
                      const n = o.name || o.ledgerName || o.partyName || o.displayName || ''
                      return `${n}${o.group ? ` (${o.group})` : ''}`
                    }}
                    onSelect={(o) => {
                      const resolvedName =
                        o.name || o.ledgerName || o.partyName || o.displayName || ''
                      setCustomerName(resolvedName)
                      setCustomerId(o.id)
                      const combined = [
                        o.address,
                        o.mobile || o.phone || o.contactPerson,
                      ]
                        .filter(Boolean)
                        .join('\n')
                      setAddressFull(combined)
                      setAddressDisplay(combined.replace(/\n/g, ', '))
                      const { label, code } = parseStateFromLedger(o.state || '')
                      setStateLabel(label)
                      setStateCode(code)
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
                      <button type="button" onClick={openAddressModal} className={`${btnI} text-gray-400 hover:text-[#005fb8]`} title="Edit Contact Info">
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
                    setStateLabel(o.label); setStateCode(o.value)
                    setErrors((p) => ({ ...p, state: '' }))
                  }}
                  disabled={readOnly}
                  error={!!errors.state}
                  onEnterMoveNext={() => returnLedRef.current?.focus()}
                />
                <ErrMsg msg={errors.state} />
              </div>
            </div>
          </div>

          {/* RIGHT */}
          <div className="w-1/2 flex flex-col gap-3">

            {/* Return Ledger - FIXED 2 OPTIONS */}
            <div>
              <label className={`${lbl} ${errors.returnLedger ? 'text-red-500' : 'text-[#005fb8]'}`}>Return Ledger *</label>
              <select
                ref={returnLedRef}
                className={errors.returnLedger ? fcErr : readOnly ? fcRo : fc}
                value={returnLedgerId || ''}
                disabled={readOnly}
                onChange={(e) => {
                  const val = e.target.value
                  const selected = RETURN_LEDGER_OPTIONS.find((o) => o.id === val)
                  if (selected) {
                    setReturnLedger(selected.displayName)
                    setReturnLedgerId(selected.id)
                    setErrors((p) => ({ ...p, returnLedger: '' }))
                  }
                }}
                onKeyDown={(e) => handleEnterKey(e, dateRef)}
              >
                <option value="">-- Select --</option>
                {RETURN_LEDGER_OPTIONS.map((l) => (
                  <option key={l.id} value={l.id}>{l.displayName}</option>
                ))}
              </select>
              <ErrMsg msg={errors.returnLedger} />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className={`${lbl} ${errors.transDate ? 'text-red-500' : 'text-[#005fb8]'}`}>Return Date *</label>
                <input
                  ref={dateRef}
                  type="date"
                  value={transDate}
                  max={today}
                  onChange={(e) => { setTransDate(e.target.value); setErrors((p) => ({ ...p, transDate: '' })) }}
                  readOnly={readOnly}
                  className={errors.transDate ? fcErr : readOnly ? fcRo : fc}
                  onKeyDown={(e) => handleEnterKey(e, origInvRef)}
                />
                <ErrMsg msg={errors.transDate} />
              </div>
              <div>
                <label className={lbl}>Original Invoice No.</label>
                <input
                  ref={origInvRef}
                  type="text"
                  value={origInvNo}
                  onChange={(e) => setOrigInvNo(e.target.value)}
                  readOnly={readOnly}
                  placeholder="SAL-XXXXX"
                  className={`${readOnly ? fcRo : fc} uppercase font-medium`}
                  onKeyDown={(e) => handleEnterKey(e, creditDaysRef)}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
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

            <table className="w-full bg-white border border-gray-300 shadow-sm" style={{ whiteSpace: 'nowrap', borderCollapse: 'collapse' }}>
              <thead>
                <tr className="bg-red-50 border-b border-gray-300">
                  <th className="px-2 py-2 text-[12px] font-semibold text-gray-700 text-center border-r border-gray-300 w-10">Sel</th>
                  <th className="px-2 py-2 text-[12px] font-semibold text-gray-700 text-center border-r border-gray-300 w-10">#</th>
                  {salesReturnConfig.sku && (
                    <th className="px-2 py-2 text-[12px] font-semibold text-gray-700 border-r border-gray-300 w-28">Item Code</th>
                  )}
                  <th className="px-2 py-2 text-[12px] font-semibold text-gray-700 border-r border-gray-300 min-w-[240px]">Item Name</th>
                  <th className="px-2 py-2 text-[12px] font-semibold text-gray-700 text-right border-r border-gray-300 w-20">Ret. Qty</th>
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
                {rows.map((row, idx) => (
                  <tr
                    key={row.id}
                    className={`border-b border-gray-100 transition-colors ${!row.selected ? 'opacity-50 bg-gray-50' : 'hover:bg-[#fff5f5]'}`}
                  >
                    <td className="px-1 py-1 border-r border-gray-100 text-center align-middle">
                      <input
                        type="checkbox"
                        checked={!!row.selected}
                        onChange={(e) => !readOnly && toggleRow(row.id, e.target.checked)}
                        disabled={readOnly}
                        className="accent-[#005fb8] w-[15px] h-[15px] cursor-pointer"
                      />
                    </td>

                    <td className="px-1 py-1 border-r border-gray-100 align-middle">
                      <div className="flex items-center justify-between px-1 gap-1">
                        <span className="text-[11px] font-bold text-gray-400">{idx + 1}</span>
                        {!readOnly && (
                          <button type="button" onClick={() => removeRow(row.id)} tabIndex={-1} className="p-1 rounded text-red-500 hover:text-red-700 hover:bg-red-100 transition-colors flex-shrink-0">
                            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                            </svg>
                          </button>
                        )}
                      </div>
                    </td>

                    {salesReturnConfig.sku && (
                      <td className="px-1 py-1 border-r border-gray-100">
                        <input type="text" value={row.sku} onChange={(e) => updateRow(row.id, 'sku', e.target.value)} readOnly={readOnly} placeholder="SKU" className={`${gi} uppercase`} />
                      </td>
                    )}

                    <td className="px-1 py-1 border-r border-gray-100">
                      <div className="flex items-center gap-1">
                        <ItemCombo
                          value={row.name}
                          readOnly={readOnly}
                          items={itemList}
                          onChange={(val) => updateRow(row.id, 'name', val)}
                          onSelect={(item) => selectItem(row.id, item)}
                        />
                        {hasItemDetails && (
                          <button type="button" tabIndex={-1} onClick={() => openItemDetails(row.id)} className={`${btnI} p-1 shrink-0 ${(row.batch || row.expiry || row.remark) ? 'text-[#005fb8] bg-blue-100' : 'text-gray-300 hover:text-[#005fb8] hover:bg-blue-50'}`}>
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
                            </svg>
                          </button>
                        )}
                      </div>
                    </td>

                    <td className="px-1 py-1 border-r border-gray-100">
                      <input type="number" value={row.returnQty} onChange={(e) => !readOnly && row.selected && updateQty(row.id, e.target.value)} readOnly={readOnly || !row.selected} min="0" className={`${gi} text-right ${row.selected && !readOnly ? 'font-bold text-[#005fb8]' : 'text-gray-500'}`} />
                    </td>

                    <td className="px-1 py-1 border-r border-gray-100">
                      <input list={readOnly ? undefined : 'unit-list-sr'} value={row.unit} onChange={(e) => updateRow(row.id, 'unit', e.target.value)} readOnly={readOnly} className={`${gi} text-center`} />
                    </td>

                    <td className="px-1 py-1 border-r border-gray-100">
                      <input type="number" value={row.rate} onChange={(e) => updateRow(row.id, 'rate', e.target.value)} readOnly={readOnly} step="0.01" className={`${gi} text-right`} />
                    </td>

                    {isRegularGST && (
                      <>
                        <td className="px-1 py-1 border-r border-gray-100">
                          {readOnly ? (
                            <input type="text" value={row.tax + '%'} readOnly tabIndex={-1} className={`${gi} text-right text-gray-600`} />
                          ) : (
                            <select value={row.tax} onChange={(e) => updateRow(row.id, 'tax', e.target.value)} className={`${gi} text-right cursor-pointer`}>
                              {TAX_OPTIONS.map((t) => <option key={t} value={t}>{t}%</option>)}
                            </select>
                          )}
                        </td>
                        <td className="px-1 py-1 border-r border-gray-100">
                          <input type="text" value={row.taxAmt} readOnly tabIndex={-1} className={`${gi} text-right text-gray-500`} />
                        </td>
                      </>
                    )}

                    <td className="px-1 py-1">
                      <input type="text" value={row.total} readOnly tabIndex={-1} className={`${gi} text-right font-semibold text-red-600`} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {!readOnly && (
              <datalist id="unit-list-sr">
                <option value="NOS" /><option value="PCS" /><option value="KGS" />
                <option value="MTR" /><option value="LTR" />
              </datalist>
            )}
          </div>
        </div>

        {/* ── Footer Totals ── */}
        <div className="bg-white border-t border-gray-300 shrink-0 flex">
          <div className="w-[55%] p-3 border-r border-gray-200">
            <label className={lbl}>Overall Return Remark / Reason</label>
            <textarea ref={remarkRef} value={overallRemark} onChange={(e) => setOverallRemark(e.target.value)} readOnly={readOnly} placeholder={readOnly ? '' : 'Reason for return...'} className={`${readOnly ? fcRo : fc} h-auto resize-vertical min-h-[44px]`} />
          </div>

          <div className="w-[45%] p-3 bg-gray-50 flex flex-col justify-center gap-1.5">
            <div className="flex justify-between items-center text-[13px] text-gray-600 px-2">
              <span>Selected Items: <strong className="text-gray-900 ml-1">{totals.qty}</strong></span>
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
                <span className="text-[12px] font-medium text-gray-700">Auto Round-Off:</span>
                <input type="number" value={totals.ro.toFixed(2)} readOnly className={`${fc} !w-20 !h-6 text-right`} style={{ backgroundColor: '#f5f5f5' }} />
              </div>
            </div>
            <div className="flex justify-end items-center px-2 pt-1">
              <div className="flex flex-col items-end">
                <div className="flex items-center gap-4">
                  <span className="text-[16px] font-bold text-red-600">Credit Value:</span>
                  <span className="text-[20px] font-bold text-red-600 w-32 text-right">₹ {totals.net.toFixed(2)}</span>
                </div>
                {gstSplitDisplay && (
                  <span className={`text-[11px] font-medium ${gstSplitDisplay.color}`}>{gstSplitDisplay.text}</span>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ═══ ACTION BAR ═══ */}
      <div className="p-3 bg-white border-t border-gray-300 flex justify-end items-center gap-3 shrink-0 shadow-[0_-2px_10px_rgba(0,0,0,0.05)]">
        <button type="button" onClick={onClose} disabled={saving} className={btnD}>
          {readOnly ? 'Close' : 'Cancel'}
        </button>
        {!readOnly && (
          <button type="button" onClick={handleSave} disabled={saving} className={`${btnP} px-6 ${saving ? 'opacity-60 cursor-not-allowed' : ''}`}>
            {saving ? 'Saving...' : isEditMode ? 'Update (F2)' : 'Save (F2)'}
          </button>
        )}
      </div>

      {/* ═══ ADDRESS MODAL ═══ */}
      {addressModal && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center" style={{ backgroundColor: 'rgba(0,0,0,0.4)', backdropFilter: 'blur(2px)' }}>
          <div className="bg-white rounded-md shadow-2xl w-[400px] flex flex-col">
            <div className="px-5 py-3 border-b border-gray-200 flex justify-between items-center bg-gray-50 rounded-t-md">
              <h3 className="font-bold text-[#005fb8]">{readOnly ? 'Contact Info' : 'Edit Contact Info'}</h3>
              <button onClick={() => setAddressModal(false)} className="text-gray-400 hover:text-gray-700 p-1 rounded hover:bg-gray-100">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>
            <div className="p-5">
              <label className={lbl}>Full Address &amp; Contact Info</label>
              <textarea value={addressModalVal} onChange={(e) => setAddressModalVal(e.target.value)} readOnly={readOnly} placeholder={readOnly ? '' : 'Enter complete address...'} autoFocus className={`${readOnly ? fcRo : fc} min-h-[100px] h-auto resize-vertical`} />
            </div>
            <div className="p-4 border-t border-gray-200 bg-gray-50 rounded-b-md flex justify-end gap-3">
              <button onClick={() => setAddressModal(false)} className={btnD}>{readOnly ? 'Close' : 'Cancel'}</button>
              {!readOnly && <button onClick={saveAddress} className={`${btnP} px-6`}>Update Info</button>}
            </div>
          </div>
        </div>
      )}

      {/* ═══ ITEM DETAILS MODAL ═══ */}
      {itemModal && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center" style={{ backgroundColor: 'rgba(0,0,0,0.4)', backdropFilter: 'blur(2px)' }}>
          <div className="bg-white rounded-md shadow-2xl w-[420px] flex flex-col">
            <div className="px-5 py-3 border-b border-gray-200 flex justify-between items-center bg-gray-50 rounded-t-md">
              <h3 className="font-bold text-[#005fb8]">Item Extra Details</h3>
              <button onClick={() => setItemModal(false)} className="text-gray-400 hover:text-gray-700 p-1 rounded hover:bg-gray-100">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>
            <div className="p-5 flex flex-col gap-4">
              <div className="bg-blue-50 text-[#005fb8] px-3 py-2 rounded border border-blue-100 font-semibold text-[13px]">
                {activeItemModalRow?.name || 'Unknown Item'}
              </div>
              <div className="grid grid-cols-2 gap-4">
                {salesReturnConfig.batch && (
                  <div>
                    <label className={lbl}>Batch Code</label>
                    <input type="text" value={modalBatch} onChange={(e) => setModalBatch(e.target.value)} readOnly={readOnly} autoFocus placeholder={readOnly ? '' : 'Enter Batch'} className={readOnly ? fcRo : fc} />
                  </div>
                )}
                {salesReturnConfig.expiry && (
                  <div>
                    <label className={lbl}>Warranty / Expiry Date</label>
                    <input type="date" value={modalExpiry} onChange={(e) => setModalExpiry(e.target.value)} readOnly={readOnly} className={readOnly ? fcRo : fc} />
                  </div>
                )}
              </div>
              {salesReturnConfig.remark && (
                <div>
                  <label className={lbl}>Item Remark</label>
                  <textarea value={modalRemark} onChange={(e) => setModalRemark(e.target.value)} readOnly={readOnly} placeholder={readOnly ? '' : 'Add specific notes...'} className={`${readOnly ? fcRo : fc} min-h-[60px] h-auto resize-vertical`} />
                </div>
              )}
            </div>
            <div className="p-4 border-t border-gray-200 bg-gray-50 rounded-b-md flex justify-end gap-3">
              <button onClick={() => setItemModal(false)} className={btnD}>{readOnly ? 'Close' : 'Cancel'}</button>
              {!readOnly && <button onClick={saveItemDetails} className={`${btnP} px-6`}>Save Details</button>}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default SalesReturnAdd
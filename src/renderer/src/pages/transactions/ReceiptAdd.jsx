import React, {
  useState,
  useRef,
  useEffect,
  useCallback,
  useMemo,
  forwardRef,
  useImperativeHandle,
} from 'react'
import { useSettingsStore } from '../../store/settingsStore'
import { useCompanyStore } from '../../store/companyStore'
import { getLedgers } from '../../services/ledgerApi'
import {
  createReceipt,
  updateReceipt,
  getNextReceiptVoucherNo,
  checkReceiptVoucherNoExists,
  getReceiptPendingInvoices,
} from '../../services/receiptApi'
import { toast, ToastContainer } from 'react-toastify'
import 'react-toastify/dist/ReactToastify.css'

// ── Constants ─────────────────────────────────────────────────────────────────

const RECEIPT_MODES = [
  'Bank Transfer',
  'Cash',
  'Cheque',
  'Post Dated Cheque',
  'Debit Card',
  'Credit Card',
]
const VOUCHER_PREFIXES = ['RCT-', 'PMT-', 'VCH-', 'ADV-']
const RECEIPT_AGAINST_OPTIONS = [
  { value: 'SalesInvoices', label: 'Sales Invoices' },
  { value: 'DebitNotes', label: 'Debit Notes' },
  { value: 'Advance', label: 'Advance / On Account' },
]

// ── Helpers ───────────────────────────────────────────────────────────────────

const emptyRctRow = (date = '') => ({
  id: Date.now() + Math.random(),
  mode: 'Bank Transfer',
  amount: '0.00',
  refNo: '',
  instDate: date,
  bankName: '',
})

function getModeConfig(mode) {
  switch (mode) {
    case 'Cash':
      return {
        refDisabled: true,
        dateDisabled: true,
        bankDisabled: true,
        bankValue: 'Cash Ledger',
      }
    case 'Debit Card':
      return { refDisabled: false, dateDisabled: false, bankDisabled: false, bankValue: '' }
    case 'Credit Card':
      return {
        refDisabled: false,
        dateDisabled: false,
        bankDisabled: true,
        bankValue: 'Credit Card A/c',
      }
    default:
      return { refDisabled: false, dateDisabled: false, bankDisabled: false, bankValue: '' }
  }
}

function getStatusBadge(dueDateStr, rctDateStr) {
  if (!dueDateStr)
    return { label: 'No Due Date', color: '#6b7280', bg: '#f3f4f6', border: '#e5e7eb' }
  const dueDateObj = new Date(dueDateStr)
  const rctDateObj = rctDateStr ? new Date(rctDateStr) : new Date()
  const diffTime = Math.ceil((dueDateObj - rctDateObj) / (1000 * 60 * 60 * 24))
  const absDays = Math.abs(diffTime)
  let val = absDays,
    unit = 'D'
  if (absDays >= 365) {
    val = Math.floor(absDays / 365)
    unit = 'Y'
  } else if (absDays >= 30) {
    val = Math.floor(absDays / 30)
    unit = 'M'
  }
  const formattedTime = `${val}${unit}`
  if (diffTime < 0)
    return {
      label: `Overdue ${formattedTime}`,
      color: '#b91c1c',
      bg: '#fef2f2',
      border: '#fecaca',
    }
  if (diffTime === 0)
    return { label: 'Due Today', color: '#92400e', bg: '#fffbeb', border: '#fde68a' }
  return { label: `Due ${formattedTime}`, color: '#059669', bg: '#f0fdf4', border: '#bbf7d0' }
}

const ErrMsg = ({ msg }) =>
  msg ? <p className="text-[10px] text-red-500 mt-0.5 font-medium">{msg}</p> : null

// ── Style tokens ──────────────────────────────────────────────────────────────

const accent = '#059669'
const fc =
  'w-full border border-[#ccc] rounded-[3px] px-2 text-[13px] outline-none bg-white h-[26px] focus:border-[#059669] focus:shadow-[0_0_0_1px_rgba(5,150,105,0.2)] transition-colors'
const fcRo =
  'w-full border border-[#ddd] rounded-[3px] px-2 text-[13px] outline-none bg-[#f5f5f5] text-[#888] h-[26px] cursor-default'
const fcErr =
  'w-full border border-red-400 rounded-[3px] px-2 text-[13px] outline-none bg-white h-[26px] focus:border-red-500 focus:shadow-[0_0_0_1px_rgba(239,68,68,0.2)] transition-colors'
const lbl = 'block text-[11px] text-[#555] mb-0.5 font-semibold'
const gi =
  'w-full border border-transparent bg-transparent px-1 text-[12px] h-[30px] outline-none rounded-[2px] transition-all focus:border-[#059669] focus:bg-white focus:shadow-[0_0_0_1px_rgba(5,150,105,0.2)]'
const btn =
  'px-3.5 py-1 text-xs rounded-[3px] cursor-pointer font-medium inline-flex items-center gap-1.5 transition-all h-[28px] border'
const btnP = `${btn} bg-[#059669] text-white hover:bg-[#047857] border-transparent`
const btnD = `${btn} bg-white text-[#333] border-[#ccc] hover:bg-[#f0f0f0]`

// ── Combo Component ──────────────────────────────────────────────────────────

const Combo = forwardRef(
  (
    {
      label,
      accentLabel,
      placeholder,
      value,
      onChange,
      options,
      renderOption,
      onSelect,
      disabled = false,
      error = false,
      onBlur,
      onEnterMoveNext,
    },
    ref
  ) => {
    const [open, setOpen] = useState(false)
    const [search, setSearch] = useState(value)
    const [highlightIdx, setHighlightIdx] = useState(-1)
    const wrapRef = useRef(null)
    const inputRef = useRef(null)

    useImperativeHandle(ref, () => ({
      focus: () => inputRef.current?.focus(),
    }))

    useEffect(() => {
      setSearch(value)
    }, [value])

    useEffect(() => {
      const h = (e) => {
        if (!wrapRef.current?.contains(e.target)) setOpen(false)
      }
      document.addEventListener('mousedown', h)
      return () => document.removeEventListener('mousedown', h)
    }, [])

    const getLabel = (o) =>
      typeof o === 'string' ? o : o.displayName || o.label || o.value || o.name || ''

    const filtered = options.filter((o) =>
      getLabel(o)
        .toLowerCase()
        .includes(String(search || '').toLowerCase())
    )

    useEffect(() => {
      setHighlightIdx(-1)
    }, [filtered.length])

    const baseClass = error ? `${fcErr} pr-6` : disabled ? `${fcRo} pr-6` : `${fc} pr-6`

    const handleKeyDown = (e) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault()
        if (!open) {
          setOpen(true)
          setHighlightIdx(0)
          return
        }
        setHighlightIdx((prev) => Math.min(prev + 1, filtered.length - 1))
      } else if (e.key === 'ArrowUp') {
        e.preventDefault()
        setHighlightIdx((prev) => Math.max(prev - 1, 0))
      } else if (e.key === 'Enter') {
        e.preventDefault()
        if (open && highlightIdx >= 0 && filtered[highlightIdx]) {
          const o = filtered[highlightIdx]
          onSelect(o)
          setSearch(getLabel(o))
          setOpen(false)
          setHighlightIdx(-1)
          setTimeout(() => onEnterMoveNext?.(), 50)
        } else if (open && filtered.length === 1) {
          const o = filtered[0]
          onSelect(o)
          setSearch(getLabel(o))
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

    return (
      <div ref={wrapRef} className="relative w-full">
        {label && (
          <label
            className={`${lbl} ${accentLabel ? (error ? 'text-red-500' : 'text-[#059669]') : error ? 'text-red-500' : ''}`}
          >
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
            onFocus={() => {
              if (!disabled) setOpen(true)
            }}
            onKeyDown={handleKeyDown}
            onBlur={() =>
              setTimeout(() => {
                if (!wrapRef.current?.contains(document.activeElement)) onBlur?.()
              }, 150)
            }
          />
          {!disabled && (
            <svg
              className={`w-4 h-4 absolute right-1.5 top-1.5 pointer-events-none text-[#888] transition-transform ${open ? 'rotate-180' : ''}`}
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M19 9l-7 7-7-7"
              />
            </svg>
          )}
        </div>
        {open && !disabled && filtered.length > 0 && (
          <div className="absolute left-0 right-0 top-full mt-0.5 max-h-[200px] overflow-y-auto bg-white border border-[#ccc] rounded-[3px] shadow-lg z-[100]">
            <div
              className="px-2 py-1.5 text-[13px] cursor-pointer border-b border-[#f0f0f0] text-gray-500 font-semibold bg-gray-50 hover:bg-gray-100"
              onMouseDown={(e) => {
                e.preventDefault()
                onSelect(null)
                setSearch('')
                setOpen(false)
              }}
            >
              -- Clear Selection --
            </div>
            {filtered.map((o, i) => (
              <div
                key={i}
                className={`px-2 py-1.5 text-[13px] cursor-pointer border-b border-[#f0f0f0] ${
                  i === highlightIdx
                    ? 'bg-[#ecfdf5] text-[#059669]'
                    : 'text-[#333] hover:bg-[#ecfdf5]'
                }`}
                onMouseDown={(e) => {
                  e.preventDefault()
                  onSelect(o)
                  setSearch(getLabel(o))
                  setOpen(false)
                  setHighlightIdx(-1)
                }}
                onMouseEnter={() => setHighlightIdx(i)}
              >
                {renderOption ? (
                  renderOption(o)
                ) : (
                  <div className="flex justify-between items-center">
                    <span>{getLabel(o)}</span>
                    {o.group && (
                      <span className="text-[10px] text-gray-400 font-medium">{o.group}</span>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    )
  }
)

// ── Map API record → form state ──────────────────────────────────────────────

const mapRecordToForm = (record) => {
  if (!record) return null
  const pt = record.paymentTransaction || {}

  return {
    id: record.id,
    docNo: record.docNo || '',
    transDate: record.transDate || '',
    crLedgerId: record.crLedgerId || null,
    crLedgerName: record.crLedger?.name || '',
    drLedgerId: record.drLedgerId || null,
    drLedgerName: record.drLedger?.name || '',
    transRemark: record.transRemark || '',
    netAmount: record.netAmount || 0,
    paymentAgainst: pt.paymentAgainst || 'SalesInvoices',
    isCash: pt.isCash || false,
    paymentModes: (record.paymentModes || []).map((pm) => ({
      id: pm.id || Date.now() + Math.random(),
      mode: pm.mode || 'Bank Transfer',
      amount: String(pm.amount || '0.00'),
      refNo: pm.refNo || '',
      instDate: pm.instDate || '',
      bankName: pm.bankName || '',
    })),
    allocations: (record.paymentAllocations || []).map((a) => ({
      invoiceTransId: a.invoiceTransId,
      allocatedAmount: a.allocatedAmount || 0,
      invoice: a.invoiceTrans || null,
    })),
  }
}

// ── Receipt Mode Row Sub-Component ───────────────────────────────────────────

const RctRow = ({ row, idx, readOnly, onUpdate, onDelete }) => {
  const cfg = getModeConfig(row.mode)
  const [hovered, setHovered] = useState(false)

  return (
    <tr
      className={`border-b border-gray-200 transition-colors ${hovered ? 'bg-[#f2fdf7]' : 'bg-white'}`}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <td className="text-center px-2 py-1 text-[11px] font-bold text-gray-400 border-r border-gray-100 w-10">
        {idx + 1}
      </td>

      <td className="p-0 border-r border-gray-100">
        {readOnly ? (
          <span className="px-2 text-[12px] font-medium text-[#059669]">{row.mode}</span>
        ) : (
          <select
            className={`${gi} font-medium text-[#059669] cursor-pointer`}
            value={row.mode}
            onChange={(e) => onUpdate(row.id, 'mode', e.target.value)}
            onFocus={(e) => {
              e.target.style.borderColor = accent
              e.target.style.background = '#fff'
            }}
            onBlur={(e) => {
              e.target.style.borderColor = 'transparent'
              e.target.style.background = 'transparent'
            }}
          >
            {RECEIPT_MODES.map((m) => (
              <option key={m}>{m}</option>
            ))}
          </select>
        )}
      </td>

      <td className="p-0 border-r border-gray-100" style={{ background: 'rgba(240,253,244,0.4)' }}>
        <input
          type="number"
          className={`${gi} text-right font-bold text-green-700 px-2`}
          value={row.amount}
          readOnly={readOnly}
          tabIndex={readOnly ? -1 : undefined}
          min={0}
          step={0.01}
          onChange={(e) => onUpdate(row.id, 'amount', e.target.value)}
          onFocus={(e) => {
            e.target.style.borderColor = accent
            e.target.style.background = '#fff'
            e.target.style.boxShadow = '0 0 0 1px rgba(5,150,105,0.2)'
          }}
          onBlur={(e) => {
            e.target.style.borderColor = 'transparent'
            e.target.style.background = 'transparent'
            e.target.style.boxShadow = 'none'
          }}
        />
      </td>

      <td
        className="p-0 border-r border-gray-100"
        style={{ background: cfg.refDisabled ? '#fafafa' : 'transparent' }}
      >
        <input
          type="text"
          className={`${gi} uppercase px-2`}
          value={row.refNo}
          readOnly={readOnly || cfg.refDisabled}
          tabIndex={readOnly || cfg.refDisabled ? -1 : undefined}
          placeholder="Ref No."
          style={{
            color: cfg.refDisabled ? '#9ca3af' : '#374151',
            cursor: cfg.refDisabled ? 'not-allowed' : 'text',
          }}
          onChange={(e) => onUpdate(row.id, 'refNo', e.target.value)}
          onFocus={(e) => {
            if (!cfg.refDisabled) {
              e.target.style.borderColor = accent
              e.target.style.background = '#fff'
            }
          }}
          onBlur={(e) => {
            e.target.style.borderColor = 'transparent'
            e.target.style.background = 'transparent'
          }}
        />
      </td>

      <td
        className="p-0 border-r border-gray-100"
        style={{ background: cfg.dateDisabled ? '#fafafa' : 'transparent' }}
      >
        <input
          type="date"
          className={`${gi} px-2`}
          value={row.instDate}
          readOnly={readOnly || cfg.dateDisabled}
          tabIndex={readOnly || cfg.dateDisabled ? -1 : undefined}
          style={{
            color:
              row.mode === 'Post Dated Cheque'
                ? '#dc2626'
                : cfg.dateDisabled
                  ? '#9ca3af'
                  : '#4b5563',
            fontWeight: row.mode === 'Post Dated Cheque' ? 700 : 400,
            cursor: cfg.dateDisabled ? 'not-allowed' : 'text',
          }}
          onChange={(e) => onUpdate(row.id, 'instDate', e.target.value)}
          onFocus={(e) => {
            if (!cfg.dateDisabled) {
              e.target.style.borderColor = accent
              e.target.style.background = '#fff'
            }
          }}
          onBlur={(e) => {
            e.target.style.borderColor = 'transparent'
            e.target.style.background = 'transparent'
          }}
        />
      </td>

      <td
        className="p-0 border-r border-gray-100"
        style={{ background: cfg.bankDisabled ? '#fafafa' : 'transparent' }}
      >
        <input
          type="text"
          className={`${gi} px-2`}
          value={row.bankName}
          readOnly={readOnly || cfg.bankDisabled}
          tabIndex={readOnly || cfg.bankDisabled ? -1 : undefined}
          placeholder="Bank Name"
          style={{
            color: cfg.bankDisabled ? '#9ca3af' : '#374151',
            cursor: cfg.bankDisabled ? 'not-allowed' : 'text',
            fontStyle: cfg.bankDisabled ? 'italic' : 'normal',
          }}
          onChange={(e) => onUpdate(row.id, 'bankName', e.target.value)}
          onFocus={(e) => {
            if (!cfg.bankDisabled) {
              e.target.style.borderColor = accent
              e.target.style.background = '#fff'
            }
          }}
          onBlur={(e) => {
            e.target.style.borderColor = 'transparent'
            e.target.style.background = 'transparent'
          }}
        />
      </td>

      <td className="text-center border-r border-gray-100 w-[50px]">
        {!readOnly && (
          <button
            className="p-1 rounded text-red-400 hover:bg-red-50 hover:text-red-600 transition-all inline-flex items-center justify-center border-none bg-transparent cursor-pointer"
            style={{ opacity: hovered ? 1 : 0, transition: 'opacity 0.2s' }}
            onClick={() => onDelete(row.id)}
            tabIndex={-1}
            title="Delete Row"
          >
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
              />
            </svg>
          </button>
        )}
      </td>
    </tr>
  )
}

// ══════════════════════════════════════════════════════════════════════════════
// ██  MAIN COMPONENT — ReceiptAdd
// ══════════════════════════════════════════════════════════════════════════════

const ReceiptAdd = ({
  onClose,
  onSave,
  initialData = null,
  readOnly = false,
  showDeleteAction = false,
  onDelete = null,
}) => {
  const today = new Date().toISOString().split('T')[0]
  const { currentCompany } = useCompanyStore()
  const companyId = currentCompany?.id

  const { getReceiptConfig } = useSettingsStore()
  const rctConfig = getReceiptConfig()

  // ── Parse initialData ─────────────────────────────────────────────────────
  const parsed = useMemo(() => (initialData ? mapRecordToForm(initialData) : null), [initialData])

  // ── Voucher Number State ──────────────────────────────────────────────────
  const parseVoucher = (s) => {
    if (!s) return { prefix: rctConfig.voucherPrefix, seq: '' }
    const match = s.match(/^([^0-9]*)([0-9].*)$/)
    return match
      ? { prefix: match[1] || rctConfig.voucherPrefix, seq: match[2] }
      : { prefix: rctConfig.voucherPrefix, seq: s }
  }
  const parsedVoucher = parseVoucher(parsed?.docNo)

  const [voucherPrefix, setVoucherPrefix] = useState(parsedVoucher.prefix)
  const [voucherSeq, setVoucherSeq] = useState(parsedVoucher.seq)
  const [voucherEditing, setVoucherEditing] = useState(false)
  const [voucherError, setVoucherError] = useState('')
  const voucherSeqRef = useRef(null)

  const voucherNo = `${voucherPrefix}${voucherSeq}`

  useEffect(() => {
    if (initialData?.id || !companyId) return
    const fetchNext = async () => {
      try {
        const no = await getNextReceiptVoucherNo(
          companyId,
          rctConfig.voucherPrefix,
          rctConfig.voucherStartSeq
        )
        const p = parseVoucher(no)
        setVoucherPrefix(p.prefix)
        setVoucherSeq(p.seq)
      } catch {
        setVoucherSeq(rctConfig.voucherStartSeq || '26001')
      }
    }
    fetchNext()
  }, [companyId, initialData?.id])

  // ── API Data ──────────────────────────────────────────────────────────────
  const [ledgerList, setLedgerList] = useState([])
  const [pendingInvs, setPendingInvs] = useState([])
  const [apiLoading, setApiLoading] = useState(true)
  const [invLoading, setInvLoading] = useState(false)

  useEffect(() => {
    if (!companyId) return
    setApiLoading(true)
    getLedgers(companyId)
      .then((data) => setLedgerList(data))
      .catch(() => setLedgerList([]))
      .finally(() => setApiLoading(false))
  }, [companyId])

  const partyLedgers = useMemo(() => ledgerList, [ledgerList])

  const bankLedgers = useMemo(
    () =>
      ledgerList.filter(
        (l) =>
          l.group?.toLowerCase().includes('bank') || l.name?.toLowerCase().includes('cash')
      ),
    [ledgerList]
  )

  // ── Form State ────────────────────────────────────────────────────────────
  const [receiptAgainst, setReceiptAgainst] = useState(
    parsed?.paymentAgainst || 'SalesInvoices'
  )
  const [crLedgerId, setCrLedgerId] = useState(parsed?.crLedgerId || null)
  const [crLedgerName, setCrLedgerName] = useState(parsed?.crLedgerName || '')
  const [drLedgerId, setDrLedgerId] = useState(parsed?.drLedgerId || null)
  const [drLedgerName, setDrLedgerName] = useState(parsed?.drLedgerName || '')
  const [rctDate, setRctDate] = useState(parsed?.transDate || today)
  const [masterRemark, setMasterRemark] = useState(parsed?.transRemark || '')

  const needsAllocation =
    receiptAgainst === 'SalesInvoices' || receiptAgainst === 'DebitNotes'

  // ── Receipt Mode Rows ─────────────────────────────────────────────────────
  const [rctRows, setRctRows] = useState(() => {
    if (parsed?.paymentModes?.length) return parsed.paymentModes
    return [emptyRctRow(today)]
  })

  // ── Allocation State ──────────────────────────────────────────────────────
  const [allocRows, setAllocRows] = useState([])
  const [knockoffVals, setKnockoffVals] = useState({})

  // Load existing allocations on edit
  useEffect(() => {
    if (parsed?.allocations?.length) {
      const presetKnockoffs = {}
      parsed.allocations.forEach((a) => {
        if (a.invoiceTransId) {
          presetKnockoffs[a.invoiceTransId] = a.allocatedAmount?.toFixed(2) || '0.00'
        }
      })
      setKnockoffVals(presetKnockoffs)
    }
  }, [parsed])

  const fetchPendingInvoices = useCallback(
    async (ledgerId, invoiceType) => {
      if (!companyId || !needsAllocation) {
        setPendingInvs([])
        return
      }

      setInvLoading(true)

      try {
        const data = await getReceiptPendingInvoices(companyId, {
          partyLedgerId: ledgerId || undefined,
          invoiceType,
        })

        if (parsed?.allocations?.length) {
          const existingIds = new Set(data.map((d) => d.id))
          const previousAllocInvs = parsed.allocations
            .filter((a) => a.invoice && !existingIds.has(a.invoiceTransId))
            .map((a) => ({
              id: a.invoiceTransId,
              docNo: a.invoice.docNo || '',
              inwardNo: a.invoice.inwardNo || '',
              transDate: a.invoice.transDate || '',
              transType: a.invoice.transType || '',
              netAmount: a.invoice.netAmount || 0,
              pendingAmount: a.allocatedAmount || 0,
              crLedger: a.invoice.crLedger || null,
              drLedger: a.invoice.drLedger || null,
              transRemark: '',
            }))
          if (previousAllocInvs.length) {
            setPendingInvs([...previousAllocInvs, ...data])
            return
          }
        }

        setPendingInvs(data)
      } catch {
        setPendingInvs([])
      } finally {
        setInvLoading(false)
      }
    },
    [companyId, needsAllocation, parsed]
  )

  useEffect(() => {
    const invoiceType = receiptAgainst === 'DebitNotes' ? 'DebitNotes' : 'SalesInvoices'
    fetchPendingInvoices(crLedgerId, invoiceType)
  }, [receiptAgainst, needsAllocation, crLedgerId, fetchPendingInvoices])

  useEffect(() => {
    setAllocRows(pendingInvs)
  }, [pendingInvs])

  // ── Errors ────────────────────────────────────────────────────────────────
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState('')

  // ── Delete Confirm ────────────────────────────────────────────────────────
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)

  // ── Totals ────────────────────────────────────────────────────────────────
  const totRct = useMemo(
    () => rctRows.reduce((sum, r) => sum + (parseFloat(r.amount) || 0), 0),
    [rctRows]
  )

  const totKnock = useMemo(
    () =>
      allocRows.reduce(
        (sum, item) => sum + (parseFloat(knockoffVals[item.id] || '0') || 0),
        0
      ),
    [allocRows, knockoffVals]
  )

  const validation = useMemo(() => {
    if (!needsAllocation) {
      return {
        msg: totRct > 0 ? 'Ready to Post' : 'Enter Amount',
        msgColor: totRct > 0 ? accent : '#6b7280',
        blockBg: '#f0fdf4',
        blockBorder: '#bbf7d0',
        blockColor: accent,
        unalloc: `₹ ${totRct.toFixed(2)}`,
        statusLabel: `Total ${RECEIPT_AGAINST_OPTIONS.find((o) => o.value === receiptAgainst)?.label || ''}:`,
        disabled: totRct <= 0,
      }
    }
    const diff = totRct - totKnock
    if (diff > 0.01)
      return {
        msg: 'Advance Included',
        msgColor: accent,
        blockBg: '#f0fdf4',
        blockBorder: '#bbf7d0',
        blockColor: accent,
        unalloc: `₹ ${diff.toFixed(2)}`,
        statusLabel: 'Unallocated Balance:',
        disabled: false,
      }
    if (diff < -0.01)
      return {
        msg: 'Over-Allocated!',
        msgColor: '#dc2626',
        blockBg: '#fef2f2',
        blockBorder: '#fecaca',
        blockColor: '#b91c1c',
        unalloc: `Negative (₹ ${Math.abs(diff).toFixed(2)})`,
        statusLabel: 'Unallocated Balance:',
        disabled: true,
      }
    return {
      msg: totRct === 0 ? 'Enter Amount' : 'Balanced',
      msgColor: totRct === 0 ? '#6b7280' : '#047857',
      blockBg: '#f3f4f6',
      blockBorder: '#e5e7eb',
      blockColor: '#374151',
      unalloc: '₹ 0.00',
      statusLabel: 'Unallocated Balance:',
      disabled: totRct === 0,
    }
  }, [needsAllocation, totRct, totKnock, receiptAgainst])

  // ── Receipt Mode Row Helpers ──────────────────────────────────────────────
  const addRctRow = () => setRctRows((prev) => [...prev, emptyRctRow(rctDate)])

  const deleteRctRow = (id) => {
    setRctRows((prev) => {
      if (prev.length <= 1)
        return prev.map((r) => (r.id === id ? { ...r, amount: '0.00' } : r))
      return prev.filter((r) => r.id !== id)
    })
  }

  const updateRctRow = (id, field, value) => {
    setRctRows((prev) =>
      prev.map((r) => {
        if (r.id !== id) return r
        const updated = { ...r, [field]: value }
        if (field === 'mode') {
          const cfg = getModeConfig(value)
          updated.bankName = cfg.bankValue
          if (cfg.dateDisabled) updated.instDate = ''
          else if (!updated.instDate) updated.instDate = rctDate
          if (cfg.refDisabled) updated.refNo = ''
        }
        return updated
      })
    )
  }

  // ── Auto Allocate ─────────────────────────────────────────────────────────
  const autoAllocate = () => {
    let available = totRct
    if (available <= 0) {
      toast.warn('Enter an Amount in the receipt modes grid first.')
      return
    }
    const newVals = {}
    allocRows.forEach((item) => {
      const pending = item.pendingAmount || 0
      if (available >= pending) {
        newVals[item.id] = pending.toFixed(2)
        available -= pending
      } else if (available > 0) {
        newVals[item.id] = available.toFixed(2)
        available = 0
      } else {
        newVals[item.id] = '0.00'
      }
    })
    setKnockoffVals(newVals)
  }

  // ── Voucher Edit Handlers ─────────────────────────────────────────────────
  const showVoucherEdit = () => {
    setVoucherEditing(true)
    setVoucherError('')
    setTimeout(() => voucherSeqRef.current?.focus(), 30)
  }

  const saveVoucherNumber = () => {
    if (!voucherSeq.trim()) {
      setVoucherError('Sequence cannot be empty.')
      return
    }
    setVoucherError('')
    setVoucherEditing(false)
  }

  // ── Validate ──────────────────────────────────────────────────────────────
  const validate = () => {
    const e = {}
    if (!rctDate) e.rctDate = 'Receipt Date is required'
    if (totRct <= 0) e.amount = 'Total amount must be greater than zero'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  // ── Save ──────────────────────────────────────────────────────────────────
  const handleSave = async () => {
    if (!validate()) {
      toast.warn('Please fix the highlighted errors before saving.')
      return
    }

    if (!initialData?.id) {
      try {
        const exists = await checkReceiptVoucherNoExists(companyId, voucherNo)
        if (exists) {
          toast.error(`Voucher No "${voucherNo}" already exists.`)
          return
        }
      } catch {
        /* proceed */
      }
    }

    setSaving(true)
    setSaveError('')

    const allocationPayload = []
    if (needsAllocation) {
      allocRows.forEach((item) => {
        const amt = parseFloat(knockoffVals[item.id] || '0') || 0
        if (amt > 0) {
          allocationPayload.push({
            invoiceTransId: item.id,
            allocatedAmount: amt,
          })
        }
      })
    }

    const modesPayload = rctRows
      .filter((r) => parseFloat(r.amount) > 0)
      .map((r) => ({
        mode: r.mode,
        amount: parseFloat(r.amount) || 0,
        refNo: r.refNo || null,
        instDate: r.instDate || null,
        bankName: r.bankName || null,
      }))

    const payload = {
      companyId,
      transType: 'Receipt',
      docNo: voucherNo,
      transDate: rctDate,
      crLedgerId: crLedgerId || null,
      drLedgerId: drLedgerId || null,
      transRemark: masterRemark,
      netAmount: totRct,
      paymentAgainst: receiptAgainst,
      isCash: rctRows.some((r) => r.mode === 'Cash'),
      paymentModes: modesPayload,
      allocations: allocationPayload,
    }

    try {
      if (initialData?.id) {
        await updateReceipt(initialData.id, payload)
        toast.success('Receipt voucher updated successfully!')
      } else {
        await createReceipt(payload)
        toast.success('Receipt voucher saved successfully!')
      }
      setTimeout(() => onSave?.(), 800)
    } catch (err) {
      setSaveError(err.message || 'Save failed. Please try again.')
      toast.error(err.message || 'Save failed.')
    } finally {
      setSaving(false)
    }
  }

  // ── Keyboard Shortcuts ────────────────────────────────────────────────────
  useEffect(() => {
    const handler = (e) => {
      if (e.key === 'Escape') {
        if (showDeleteConfirm) {
          setShowDeleteConfirm(false)
          return
        }
        onClose()
        return
      }
      if (e.key === 'F2' && !readOnly && !saving && !showDeleteConfirm) {
        e.preventDefault()
        handleSave()
      }
      if (e.altKey && (e.key === 'a' || e.key === 'A') && !readOnly) {
        e.preventDefault()
        autoAllocate()
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [rctRows, allocRows, knockoffVals, needsAllocation, readOnly, saving, showDeleteConfirm])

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
        {/* ── TOP BAR ───────────────────────────────────────────────────────── */}
        <div className="px-4 py-2 bg-white border-b border-[#d1d1d1] flex items-center justify-between shrink-0 shadow-sm z-20">
          <div className="flex items-center gap-4 flex-wrap">
            <button
              type="button"
              onClick={onClose}
              className="flex items-center gap-1.5 px-2.5 py-1 text-[12px] font-medium text-gray-700 bg-white border border-gray-300 rounded-[3px] hover:bg-gray-50 h-[28px] cursor-pointer"
              title="Back to Receipts"
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
              </svg>
              Back
            </button>
            <span className="text-[17px] font-bold text-[#059669]">
              {readOnly && showDeleteAction
                ? 'Delete Receipt'
                : readOnly
                  ? 'View Receipt'
                  : initialData?.id
                    ? 'Edit Receipt'
                    : 'Receipt Entry'}
            </span>
            <div className="h-5 w-px bg-gray-300" />

            {!readOnly && (
              <div className="flex items-center gap-3 bg-[#f3f3f3] px-3 py-1 rounded border border-gray-200">
                <span className="text-[11px] font-bold text-gray-500 uppercase tracking-wide">
                  Shortcuts:
                </span>
                <span className="text-[11px] text-gray-700">
                  <kbd className="bg-white border border-gray-300 px-1 rounded text-gray-600">
                    Alt+A
                  </kbd>{' '}
                  Auto-Allocate
                </span>
                <span className="text-[11px] text-gray-700">
                  <kbd className="bg-white border border-gray-300 px-1 rounded text-gray-600">
                    F2
                  </kbd>{' '}
                  Save
                </span>
              </div>
            )}

            {readOnly && (
              <span className="px-2 py-0.5 text-[11px] font-bold rounded border uppercase bg-gray-100 text-gray-600 border-gray-200">
                Read-Only Mode
              </span>
            )}

            {saveError && (
              <span className="text-[12px] text-red-600 font-medium bg-red-50 border border-red-200 px-2 py-0.5 rounded">
                {saveError}
              </span>
            )}
          </div>

          {/* Voucher Number */}
          <div className="flex items-center gap-2 shrink-0 flex-wrap">
            {!voucherEditing ? (
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-bold text-[#059669] uppercase tracking-wide whitespace-nowrap">
                  VOUCHER NO
                </span>
                <div className="relative">
                  <input
                    type="text"
                    className="w-[140px] pr-7 h-[28px] border border-[#059669] rounded-[3px] px-2 text-[14px] font-extrabold font-mono text-[#065f46] text-center outline-none cursor-default"
                    style={{ background: '#f0fdf4' }}
                    value={voucherNo}
                    readOnly
                    tabIndex={-1}
                  />
                  {!readOnly && (
                    <button
                      className="absolute right-1 top-1/2 -translate-y-1/2 p-1 rounded-[2px] text-[#059669] hover:bg-green-100 transition-colors"
                      onClick={showVoucherEdit}
                      title="Edit Voucher Number"
                    >
                      <svg
                        className="w-3.5 h-3.5"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth="2"
                          d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"
                        />
                      </svg>
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-bold text-[#059669] uppercase tracking-wide whitespace-nowrap">
                  SET VOUCHER
                </span>
                <div className="flex items-center border border-[#34d399] rounded-[3px] overflow-hidden bg-white h-[27px]">
                  <select
                    value={voucherPrefix}
                    onChange={(e) => {
                      setVoucherPrefix(e.target.value)
                      setVoucherError('')
                    }}
                    className="h-full bg-[#f0fdf4] text-[#059669] font-bold font-mono text-[13px] px-1.5 outline-none cursor-pointer"
                    style={{ borderRight: '1px solid #bbf7d0' }}
                  >
                    {(useSettingsStore.getState().getPrefixList('receiptVoucherPrefixes', 'receiptVoucherPrefix')).map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                  <input
                    ref={voucherSeqRef}
                    type="text"
                    className="w-[80px] h-full text-[14px] font-extrabold font-mono text-gray-800 px-2 outline-none text-center"
                    value={voucherSeq}
                    onChange={(e) => {
                      setVoucherSeq(e.target.value.replace(/\D/g, ''))
                      setVoucherError('')
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault()
                        saveVoucherNumber()
                      }
                    }}
                    placeholder="0000"
                  />
                  <button
                    className="h-full px-2 bg-[#dcfce7] text-[#059669] flex items-center cursor-pointer hover:bg-[#059669] hover:text-white transition-colors"
                    style={{ borderLeft: '1px solid #bbf7d0' }}
                    onClick={saveVoucherNumber}
                    title="Save"
                  >
                    <svg
                      className="w-3.5 h-3.5"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="3"
                        d="M5 13l4 4L19 7"
                      />
                    </svg>
                  </button>
                  <button
                    className="h-full px-2 bg-gray-100 text-gray-500 flex items-center cursor-pointer hover:bg-gray-500 hover:text-white transition-colors"
                    style={{ borderLeft: '1px solid #d1d5db' }}
                    onClick={() => {
                      setVoucherEditing(false)
                      setVoucherError('')
                    }}
                    title="Cancel"
                  >
                    <svg
                      className="w-3.5 h-3.5"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2"
                        d="M6 18L18 6M6 6l12 12"
                      />
                    </svg>
                  </button>
                </div>
              </div>
            )}

            {voucherError && (
              <span className="text-[11px] text-red-600 font-medium bg-red-50 border border-red-200 px-2 py-0.5 rounded whitespace-nowrap">
                {voucherError}
              </span>
            )}
          </div>
        </div>

        {/* ── BODY ──────────────────────────────────────────────────────────── */}
        <div className="flex-1 overflow-hidden flex flex-col">
          {/* Top Form Row */}
          <div className="bg-white px-4 py-3 border-b border-gray-200 shrink-0 flex gap-4">
            {/* Receipt Against */}
            <div style={{ width: '18%' }}>
              <label className={`${lbl} text-[#059669]`}>Receipt Against *</label>
              {readOnly ? (
                <input
                  className={fcRo}
                  value={
                    RECEIPT_AGAINST_OPTIONS.find((o) => o.value === receiptAgainst)?.label ||
                    receiptAgainst
                  }
                  readOnly
                />
              ) : (
                <select
                  className={`${fc} font-semibold text-gray-800`}
                  style={{
                    borderColor: accent,
                    backgroundColor: 'rgba(240,253,244,0.3)',
                  }}
                  value={receiptAgainst}
                  onChange={(e) => {
                    setReceiptAgainst(e.target.value)
                    setKnockoffVals({})
                  }}
                >
                  {RECEIPT_AGAINST_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              )}
            </div>

            {/* Customer / Ledger (Cr Side — the party paying) */}
            <div style={{ width: '25%' }}>
              <Combo
                label="Customer / Ledger (Cr Side)"
                accentLabel
                placeholder={
                  apiLoading ? 'Loading ledgers...' : 'Select Customer/Debtor...'
                }
                value={crLedgerName}
                onChange={(val) => setCrLedgerName(val)}
                options={partyLedgers}
                renderOption={(o) => (
                  <div className="flex justify-between items-center">
                    <span>{o.name}</span>
                    <span className="text-[10px] text-gray-400 font-medium">{o.group}</span>
                  </div>
                )}
                onSelect={(o) => {
                  if (!o) {
                    setCrLedgerId(null)
                    setCrLedgerName('')
                    setKnockoffVals({})
                    const invoiceType =
                      receiptAgainst === 'DebitNotes' ? 'DebitNotes' : 'SalesInvoices'
                    fetchPendingInvoices(null, invoiceType)
                    return
                  }
                  setCrLedgerId(o.id)
                  setCrLedgerName(o.name)
                  setKnockoffVals({})
                  const invoiceType =
                    receiptAgainst === 'DebitNotes' ? 'DebitNotes' : 'SalesInvoices'
                  fetchPendingInvoices(o.id, invoiceType)
                }}
                disabled={readOnly}
              />
            </div>

            {/* Bank / Cash Ledger (Dr Side — where money goes) */}
            <div style={{ width: '20%' }}>
              <Combo
                label="Bank / Cash (Dr Side)"
                accentLabel
                placeholder="Select Bank/Cash..."
                value={drLedgerName}
                onChange={(val) => setDrLedgerName(val)}
                options={bankLedgers}
                renderOption={(o) => (
                  <div className="flex justify-between items-center">
                    <span>{o.name}</span>
                    <span className="text-[10px] text-gray-400 font-medium">{o.group}</span>
                  </div>
                )}
                onSelect={(o) => {
                  if (!o) {
                    setDrLedgerId(null)
                    setDrLedgerName('')
                    return
                  }
                  setDrLedgerId(o.id)
                  setDrLedgerName(o.name)
                }}
                disabled={readOnly}
              />
            </div>

            {/* Date */}
            <div style={{ width: '12%' }}>
              <label
                className={`${lbl} ${errors.rctDate ? 'text-red-500' : 'text-[#059669]'}`}
              >
                Receipt Date *
              </label>
              <input
                type="date"
                className={errors.rctDate ? fcErr : readOnly ? fcRo : fc}
                value={rctDate}
                readOnly={readOnly}
                onChange={(e) => {
                  setRctDate(e.target.value)
                  setErrors((p) => ({ ...p, rctDate: '' }))
                }}
                style={{ fontWeight: 500 }}
              />
              <ErrMsg msg={errors.rctDate} />
            </div>

            {/* Remark */}
            <div style={{ width: '25%', display: 'flex', flexDirection: 'column' }}>
              <label className={`${lbl} text-gray-500`}>Master Remark</label>
              <textarea
                className={`${readOnly ? fcRo : fc} h-full min-h-[50px] resize-vertical`}
                value={masterRemark}
                readOnly={readOnly}
                onChange={(e) => setMasterRemark(e.target.value)}
                placeholder={
                  readOnly ? '' : 'E.g., Payment received for printer repairs...'
                }
              />
            </div>
          </div>

          {/* Grids Area */}
          <div className="flex-1 overflow-y-auto bg-[#e5e7eb] p-3 flex flex-col gap-4 pb-12">
            {/* ── ALLOCATION GRID ── */}
            {needsAllocation && (
              <div className="bg-white border border-gray-300 rounded shadow-sm flex flex-col shrink-0">
                <div className="bg-gray-100 px-3 py-1.5 border-b border-gray-300 flex justify-between items-center rounded-t">
                  <div className="flex items-center gap-2">
                    <svg
                      className="w-4 h-4 text-[#059669]"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2"
                        d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01"
                      />
                    </svg>
                    <span className="font-semibold text-[13px] text-gray-800">
                      {receiptAgainst === 'DebitNotes'
                        ? '1. Debit Note Knock-off (Adjustment Allocation)'
                        : '1. Invoice Knock-off (Allocation)'}
                    </span>
                    {invLoading && (
                      <span className="text-[11px] text-[#059669] font-medium animate-pulse ml-2">
                        Loading invoices...
                      </span>
                    )}
                  </div>
                  {!readOnly && (
                    <button
                      className={`${btnD} !h-6 !text-[11px] !font-bold text-[#059669]`}
                      onClick={autoAllocate}
                    >
                      <svg
                        className="w-3.5 h-3.5"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth="2"
                          d="M19 14l-7 7m0 0l-7-7m7 7V3"
                        />
                      </svg>
                      Auto-Allocate
                    </button>
                  )}
                </div>

                <div className="overflow-x-auto max-h-[220px] overflow-y-auto">
                  <table
                    className="w-full"
                    style={{ borderCollapse: 'collapse', whiteSpace: 'nowrap' }}
                  >
                    <thead>
                      <tr>
                        {[
                          {
                            label:
                              receiptAgainst === 'DebitNotes' ? 'DN Date' : 'Inv Date',
                            w: 100,
                          },
                          {
                            label:
                              receiptAgainst === 'DebitNotes' ? 'DN No.' : 'Inv No.',
                            w: 140,
                          },
                          { label: 'Customer Name', w: 200 },
                          { label: 'Remark', w: 150 },
                          { label: 'Total Amt', w: 100, align: 'right' },
                          { label: 'Pending', w: 100, align: 'right' },
                          {
                            label: 'Settle Amt',
                            w: 120,
                            align: 'right',
                            highlight: true,
                          },
                        ].map((col) => (
                          <th
                            key={col.label}
                            className="sticky top-0 z-5 text-[12px] font-semibold border-b border-r border-gray-300 px-2.5 py-1.5"
                            style={{
                              background: col.highlight ? '#f0fdf4' : '#f0f0f0',
                              color: col.highlight ? accent : '#333',
                              textAlign: col.align || 'left',
                              width: col.w,
                            }}
                          >
                            {col.label}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {invLoading ? (
                        <tr>
                          <td
                            colSpan={7}
                            className="text-center text-[#059669] py-4 text-[13px] font-medium animate-pulse"
                          >
                            Loading pending invoices...
                          </td>
                        </tr>
                      ) : allocRows.length === 0 ? (
                        <tr>
                          <td
                            colSpan={7}
                            className="text-center text-gray-400 py-4 text-[13px] italic"
                          >
                            {!crLedgerId
                              ? 'Select a Customer / Ledger Account to view pending records.'
                              : 'No pending records found for the selected criteria.'}
                          </td>
                        </tr>
                      ) : (
                        allocRows.map((item) => {
                          const kv =
                            parseFloat(knockoffVals[item.id] || '0') || 0
                          const isFullyPaid =
                            kv > 0 && Math.abs(kv - item.pendingAmount) < 0.01
                          const rowBg = isFullyPaid ? '#ecfdf5' : '#fff'
                          const textColor = isFullyPaid ? '#047857' : '#444'

                          return (
                            <tr
                              key={item.id}
                              className="hover:bg-[#f2fdf7] transition-colors"
                              style={{ background: rowBg }}
                            >
                              <td
                                className="px-2.5 py-1 text-[13px] border-b border-r border-gray-100"
                                style={{ color: textColor }}
                              >
                                {item.transDate || '—'}
                              </td>
                              <td
                                className="px-2.5 py-1 text-[13px] font-medium border-b border-r border-gray-100"
                                style={{
                                  color: isFullyPaid ? '#047857' : '#1f2937',
                                }}
                              >
                                {item.docNo || item.inwardNo || '—'}
                              </td>
                              <td className="px-2.5 py-1 text-[12px] font-medium text-[#059669] border-b border-r border-gray-100 max-w-[180px] overflow-hidden text-ellipsis">
                                {item.crLedger?.name ||
                                  item.drLedger?.name ||
                                  '—'}
                              </td>
                              <td className="px-2.5 py-1 text-[12px] text-gray-400 border-b border-r border-gray-100 max-w-[150px] overflow-hidden text-ellipsis">
                                {item.transRemark || '—'}
                              </td>
                              <td className="px-2.5 py-1 text-[13px] font-medium text-right border-b border-r border-gray-100">
                                ₹ {(item.netAmount || 0).toFixed(2)}
                              </td>
                              <td
                                className="px-2.5 py-1 text-[13px] font-bold text-right border-b border-r border-gray-100 text-red-600 cursor-pointer hover:underline"
                                onClick={() => {
                                  if (!readOnly) {
                                    setKnockoffVals((prev) => ({
                                      ...prev,
                                      [item.id]: (
                                        item.pendingAmount || 0
                                      ).toFixed(2),
                                    }))
                                  }
                                }}
                                title="Click to auto-fill"
                              >
                                ₹ {(item.pendingAmount || 0).toFixed(2)}
                              </td>
                              <td
                                className="p-0 border-b border-gray-100"
                                style={{
                                  background: isFullyPaid
                                    ? '#d1fae5'
                                    : 'rgba(240,253,244,0.4)',
                                }}
                              >
                                <input
                                  type="number"
                                  className={`${gi} text-right font-bold text-[#059669] px-2`}
                                  value={knockoffVals[item.id] ?? '0.00'}
                                  readOnly={readOnly}
                                  tabIndex={readOnly ? -1 : undefined}
                                  min={0}
                                  max={item.pendingAmount || 0}
                                  step={0.01}
                                  onChange={(e) => {
                                    let v =
                                      parseFloat(e.target.value) || 0
                                    if (v > (item.pendingAmount || 0))
                                      v = item.pendingAmount
                                    setKnockoffVals((prev) => ({
                                      ...prev,
                                      [item.id]: v.toFixed(2),
                                    }))
                                  }}
                                  onFocus={(e) => {
                                    e.target.style.borderColor = accent
                                    e.target.style.background = '#fff'
                                    e.target.style.boxShadow =
                                      '0 0 0 1px rgba(5,150,105,0.2)'
                                  }}
                                  onBlur={(e) => {
                                    e.target.style.borderColor = 'transparent'
                                    e.target.style.background = 'transparent'
                                    e.target.style.boxShadow = 'none'
                                  }}
                                />
                              </td>
                            </tr>
                          )
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* ── RECEIPT MODES GRID ── */}
            <div className="bg-white border border-gray-300 rounded shadow-sm flex flex-col shrink-0">
              <div className="bg-gray-100 px-3 py-1.5 border-b border-gray-300 flex items-center gap-2 rounded-t">
                <svg
                  className="w-4 h-4 text-green-700"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
                <span className="font-semibold text-[13px] text-gray-800">
                  {needsAllocation
                    ? '2. Receipt Modes (Multi-Split)'
                    : 'Receipt Details (Multi-Split)'}
                </span>
              </div>

              <div className="overflow-x-auto">
                <table
                  className="w-full"
                  style={{ borderCollapse: 'collapse', whiteSpace: 'nowrap' }}
                >
                  <thead>
                    <tr>
                      {[
                        { label: '#', w: 40, align: 'center' },
                                                { label: 'Receipt Mode', w: 150 },
                        {
                          label: 'Amount',
                          w: 130,
                          align: 'right',
                          bg: '#f0fdf4',
                          color: '#166534',
                        },
                        { label: 'Inst / Ref No.', w: 160 },
                        { label: 'Inst Date', w: 130 },
                        { label: 'Bank / Card Description', w: 180 },
                        { label: 'Del', w: 50, align: 'center' },
                      ].map((col) => (
                        <th
                          key={col.label}
                          className="text-[12px] font-semibold border-b border-r border-gray-300 px-2.5 py-1.5"
                          style={{
                            background: col.bg || '#f0f0f0',
                            color: col.color || '#333',
                            textAlign: col.align || 'left',
                            width: col.w,
                          }}
                        >
                          {col.label}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {rctRows.map((row, idx) => (
                      <RctRow
                        key={row.id}
                        row={row}
                        idx={idx}
                        readOnly={readOnly}
                        onUpdate={updateRctRow}
                        onDelete={deleteRctRow}
                      />
                    ))}
                  </tbody>
                </table>
              </div>

              {!readOnly && (
                <div className="px-2 py-1 border-t border-gray-200 bg-gray-50">
                  <button
                    className={`${btnD} !h-6 !text-[11px] text-gray-500`}
                    onClick={addRctRow}
                  >
                    + Add Split Mode Row
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* ── FOOTER ──────────────────────────────────────────────────────── */}
          <div className="bg-white border-t border-gray-300 shrink-0 flex h-[72px]">
            {/* Left — Ledger Posting Status */}
            <div className="w-1/2 p-3 border-r border-gray-200 flex flex-col justify-center">
              <div className="flex justify-between items-center text-[13px]">
                <span className="text-gray-500 font-medium">Ledger Posting Status:</span>
                <div
                  className="px-3 py-1 rounded font-bold text-[13px] transition-all"
                  style={{
                    border: `1px solid ${validation.blockBorder}`,
                    background: validation.blockBg,
                    color: validation.blockColor,
                  }}
                >
                  {validation.statusLabel} {validation.unalloc}
                </div>
              </div>
            </div>

            {/* Right — Totals + Actions */}
            <div className="w-1/2 px-4 py-2 bg-gray-50 flex items-center justify-between">
              <div className="flex flex-col gap-1">
                {needsAllocation && (
                  <div className="flex items-center gap-2 text-[12px] text-gray-500">
                    <span>Total Allocated:</span>
                    <span className="font-bold text-[#059669] w-24 text-right">
                      ₹ {totKnock.toFixed(2)}
                    </span>
                  </div>
                )}
                <div className="flex items-center gap-2 text-[12px] text-gray-500">
                  <span>Total Received:</span>
                  <span className="font-bold text-green-700 w-24 text-right">
                    ₹ {totRct.toFixed(2)}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <span
                  className="text-[12px] font-bold uppercase"
                  style={{ color: validation.msgColor }}
                >
                  {validation.msg}
                </span>
                <div className="h-8 w-px bg-gray-300" />

                <button className={btnD} onClick={onClose} disabled={saving}>
                  {readOnly ? 'Close' : 'Cancel'}
                </button>

                {readOnly && showDeleteAction && onDelete && (
                  <button
                    className={`${btn} bg-red-600 text-white border-transparent hover:bg-red-700 px-5`}
                    onClick={() => setShowDeleteConfirm(true)}
                  >
                    <svg
                      className="w-3.5 h-3.5"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2"
                        d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                      />
                    </svg>
                    Delete Receipt
                  </button>
                )}

                {!readOnly && (
                  <button
                    className={`${btnP} px-6 ${saving || validation.disabled ? 'opacity-60 cursor-not-allowed' : ''}`}
                    onClick={handleSave}
                    disabled={saving || validation.disabled}
                  >
                    {saving
                      ? 'Saving...'
                      : initialData?.id
                        ? 'Update (F2)'
                        : 'Save (F2)'}
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── DELETE CONFIRMATION MODAL ────────────────────────────────────── */}
      {showDeleteConfirm && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center"
          style={{ backgroundColor: 'rgba(0,0,0,0.4)', backdropFilter: 'blur(2px)' }}
        >
          <div className="bg-white rounded-md shadow-2xl w-[420px] flex flex-col">
            <div className="px-5 py-3 border-b border-gray-200 flex justify-between items-center bg-gray-50 rounded-t-md">
              <h3 className="font-bold text-red-600 flex items-center gap-2 text-[14px]">
                <svg
                  className="w-4 h-4"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                  />
                </svg>
                Delete Receipt Voucher
              </h3>
              <button
                className="text-gray-400 hover:text-gray-700 p-1 rounded hover:bg-gray-100"
                onClick={() => setShowDeleteConfirm(false)}
              >
                <svg
                  className="w-4 h-4"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              </button>
            </div>

            <div className="px-5 py-4">
              <div className="bg-gray-50 border border-gray-200 rounded p-3 mb-3 text-[13px] flex flex-col gap-1.5">
                <div className="flex justify-between">
                  <span className="text-gray-500 font-medium">Voucher No:</span>
                  <span className="font-bold text-[#065f46] font-mono">{voucherNo}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500 font-medium">Customer:</span>
                  <span className="font-semibold text-[#059669]">
                    {crLedgerName || '—'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500 font-medium">Date:</span>
                  <span className="font-semibold text-gray-800">{rctDate}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500 font-medium">Amount:</span>
                  <span className="font-bold text-gray-900">
                    ₹ {totRct.toFixed(2)}
                  </span>
                </div>
              </div>

              <div className="bg-amber-50 border border-amber-200 rounded p-3">
                <div className="flex items-start gap-2">
                  <svg
                    className="w-4 h-4 text-amber-600 shrink-0 mt-0.5"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2"
                      d="M12 9v2m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"
                    />
                  </svg>
                  <div>
                    <p className="text-[13px] font-bold text-amber-700">
                      Move to Deleted Receipts
                    </p>
                    <p className="text-[12px] text-amber-600 mt-0.5">
                      This voucher will be moved to the deleted list. Allocations will be
                      released. You can restore or clear it permanently later.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="px-5 py-3 border-t border-gray-200 bg-gray-50 rounded-b-md flex justify-end gap-2">
              <button
                className={`${btnD}`}
                onClick={() => setShowDeleteConfirm(false)}
              >
                Cancel
              </button>
              <button
                className={`${btn} bg-red-600 text-white border-transparent hover:bg-red-700`}
                onClick={() => {
                  setShowDeleteConfirm(false)
                  onDelete(initialData?.id)
                }}
              >
                <svg
                  className="w-3.5 h-3.5"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                  />
                </svg>
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}

export default ReceiptAdd
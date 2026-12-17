import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react'
import { validateGstinOffline } from '../../../../shared/gstRules'
import { useCompanyStore } from '../../store/companyStore'
import { getLedgerGroups } from '../../services/ledgerGroupApi'
import {
  getLedgers,
  createLedger,
  updateLedger,
  deleteLedger,
  permanentDeleteLedger
} from '../../services/ledgerApi'
import { toast, ToastContainer } from 'react-toastify'
import 'react-toastify/dist/ReactToastify.css'
import LedgersMasterAdd from './LedgersMasterAdd'
import LedgersMasterUpdate from './LedgersMasterUpdate'
import LedgersMasterDelete from './LedgersMasterDelete'
import LedgersMasterView from './LedgersMasterView'
import ConfirmModal from '../../components/common/ConfirmModal'
import LedgerStatementModal from '../../components/common/LedgerStatementModal'
import LedgerPdfScanModal from '../../components/common/LedgerPdfScanModal'

// ─── Static Reference Data ─────────────────────────────────────
export const STATE_OPTIONS = [
  { value: '', label: '-- Select State --' },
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

export const EMPTY_FORM = {
  id: 0, name: '', group: '', groupSearch: '', openingBal: '', balType: '', shortName: '',
  regType: 'Regular', gstin: '', pan: '', address: '', city: '', state: '', mobile: '',
  contactPerson: '', email: '', accountNo: '', ifscCode: '', upiCode: '', bankAddress: '',
  bankContact: '', bankMobile: '', creditLimit: '', creditDays: '',
  msmeType: '', udyamRegNo: '', msmeActivity: '',
  isActive: true,
}

export const PARTY_GROUPS = ['Sundry Creditors', 'Sundry Debtors']
export const BANK_GROUPS = ['Bank Accounts', 'Bank OD A/c']
export const CASH_GROUPS = ['Cash', 'Cash-in-Hand']
export const BALANCE_GROUPS = [
  'Capital Account',
  'Reserves & Surplus',
  'Loans (Liability)',
  'Secured Loans',
  'Unsecured Loans',
  'Bank OD A/c',
  'Current Liabilities',
  'Sundry Creditors',
  'Duties & Taxes',
  'Provisions',
  'Fixed Assets',
  'Investments',
  'Current Assets',
  'Sundry Debtors',
  'Bank Accounts',
  'Cash',
  'Cash-in-Hand',
  'Deposits (Asset)',
  'Loans & Advances (Asset)',
  'Stock-in-Hand',
  'Purchase',
]
export const CREDIT_GROUPS = ['Sundry Creditors', 'Sundry Debtors']
export const NO_BALTYPE_GROUPS = ['Purchase']

/**
 * Walk full ancestor chain for a ledger group so sub-groups inherit
 * the exact financial parameters (Bank vs Party vs Balance Sheet) without bleeding
 * Current Assets/Liabilities party fields onto Bank Accounts or Duties & Taxes.
 */
export const getLedgerGroupVisibility = (groupName, allGroupData = []) => {
  const chain = new Set()
  if (groupName) chain.add(groupName)

  let current = allGroupData.find((g) => g.name === groupName)
  const visited = new Set()
  while (current && current.parentId !== null && current.parentId !== undefined) {
    if (visited.has(current.id)) break
    visited.add(current.id)
    const parent = allGroupData.find((g) => g.id === current.parentId)
    if (!parent) break
    chain.add(parent.name)
    current = parent
  }

  const hasAny = (list) => list.some((name) => chain.has(name))

  const showBankSection = hasAny(BANK_GROUPS)
  const showPartySection = !showBankSection && hasAny(PARTY_GROUPS)
  const showCreditLimit = !showBankSection && hasAny(CREDIT_GROUPS)
  const showBalanceSection = showBankSection || showPartySection || hasAny(BALANCE_GROUPS)
  const showBalTypeRadios = !NO_BALTYPE_GROUPS.includes(groupName)

  return {
    chain,
    showBankSection,
    showPartySection,
    showCreditLimit,
    showBalanceSection,
    showBalTypeRadios,
  }
}

export const S = {
  body: { fontFamily: "system-ui, -apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif", margin: 0, height: '100vh', backgroundColor: '#f3f3f3', userSelect: 'none', display: 'flex', flexDirection: 'column', overflow: 'hidden' },
  formControl: { width: '100%', border: '1px solid #ccc', borderRadius: '3px', padding: '3px 6px', fontSize: '13px', outline: 'none', backgroundColor: '#fff', fontFamily: 'inherit', boxSizing: 'border-box', transition: 'border-color 0.15s' },
  formControlDisabled: { backgroundColor: '#f5f5f5', color: '#888', cursor: 'not-allowed', borderColor: '#ddd' },
  formLabel: { display: 'block', fontSize: '11px', color: '#555', marginBottom: '2px', fontWeight: 500 },
  formLabelBlue: { display: 'block', fontSize: '11px', color: '#005fb8', marginBottom: '2px', fontWeight: 500 },
  formLabelError: { display: 'block', fontSize: '11px', color: '#dc2626', marginBottom: '2px', fontWeight: 500 },
  sectionTitle: { fontSize: '11px', fontWeight: 600, color: '#777', textTransform: 'uppercase', marginBottom: '4px', paddingBottom: '2px', borderBottom: '1px solid #eee', marginTop: '6px' },
  sectionTitleFirst: { fontSize: '11px', fontWeight: 600, color: '#777', textTransform: 'uppercase', marginBottom: '4px', paddingBottom: '2px', borderBottom: '1px solid #eee', marginTop: 0 },
  comboContainer: { position: 'relative', width: '100%' },
  comboInput: { paddingRight: '24px' },
  comboIcon: { position: 'absolute', right: '6px', top: '6px', pointerEvents: 'none', color: '#888', width: '14px', height: '14px', transition: 'transform 0.2s' },
  comboIconOpen: { transform: 'rotate(180deg)' },
  comboList: { position: 'absolute', top: '100%', left: 0, right: 0, marginTop: '2px', maxHeight: '200px', overflowY: 'auto', background: '#fff', border: '1px solid #ccc', borderRadius: '3px', boxShadow: '0 4px 12px rgba(0,0,0,0.15)', zIndex: 100 },
  comboItem: { padding: '5px 8px', fontSize: '13px', color: '#333', cursor: 'default' },
  comboItemHover: { background: '#005fb8', color: '#fff' },
  comboItemSub: { color: '#888', fontSize: '11px', marginLeft: '6px' },
  comboItemSubHover: { color: '#d0e8ff' },
  btn: { padding: '4px 12px', fontSize: '12px', borderRadius: '3px', cursor: 'default', fontWeight: 500, display: 'inline-flex', alignItems: 'center', gap: '6px', transition: 'all 0.1s', border: 'none' },
  btnPrimary: { backgroundColor: '#005fb8', color: 'white', border: '1px solid #00509e' },
  btnDefault: { backgroundColor: '#fbfbfb', color: '#333', border: '1px solid #ccc' },
  btnIcon: { padding: '4px', color: '#666', borderRadius: '3px', cursor: 'pointer', transition: 'background 0.1s', border: 'none', background: 'transparent', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' },
  mainContent: { flex: 1, display: 'flex', flexDirection: 'column', background: '#fff', position: 'relative', zIndex: 10, transition: 'margin-right 0.3s cubic-bezier(0.4, 0, 0.2, 1)' },
  gridContainer: { overflowY: 'auto', flex: 1, borderTop: '1px solid #d1d1d1' },
  table: { width: '100%', borderCollapse: 'collapse', whiteSpace: 'nowrap' },
  th: { position: 'sticky', top: 0, background: '#f0f0f0', color: '#333', fontSize: '12px', fontWeight: 600, textAlign: 'left', borderBottom: '1px solid #d1d1d1', borderRight: '1px solid #d1d1d1', zIndex: 5, verticalAlign: 'top' },
  headerContent: { padding: '8px 12px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' },
  headerIcons: { display: 'flex', alignItems: 'center', gap: '4px', color: '#888' },
  headerIcon: { width: '12px', height: '12px', cursor: 'pointer', transition: 'color 0.1s' },
  headerFilterInput: { width: '100%', border: '1px solid #ccc', borderRadius: '2px', padding: '3px 6px', fontSize: '11px', outline: 'none', boxSizing: 'border-box' },
  td: { fontSize: '13px', padding: '6px 12px', borderBottom: '1px solid #eee', borderRight: '1px solid #eee', color: '#444', cursor: 'default' },
  tdInactive: { color: '#6b7280' },
  gridSearch: { width: '240px', border: '1px solid #ccc', borderRadius: '3px', padding: '5px 8px 5px 26px', fontSize: '12px', outline: 'none', background: "#fff url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%23888' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'><circle cx='11' cy='11' r='8'></circle><line x1='21' y1='21' x2='16.65' y2='16.65'></line></svg>\") no-repeat 8px center" },
  sideDrawer: { position: 'absolute', top: 0, width: '560px', height: '100%', background: '#fafafa', borderLeft: '1px solid #d1d1d1', boxShadow: '-2px 0 12px rgba(0,0,0,0.08)', zIndex: 20, transition: 'right 0.3s cubic-bezier(0.4, 0, 0.2, 1)', display: 'flex', flexDirection: 'column' },
  badgeActive: { padding: '2px 6px', fontSize: '10px', borderRadius: '12px', fontWeight: 600, textTransform: 'uppercase', background: '#dcfce7', color: '#166534', border: '1px solid #bbf7d0', display: 'inline-block' },
  badgeInactive: { padding: '2px 6px', fontSize: '10px', borderRadius: '12px', fontWeight: 600, textTransform: 'uppercase', background: '#fee2e2', color: '#dc2626', border: '1px solid #fecaca', display: 'inline-block' },
  badgeDeleted: { padding: '2px 6px', fontSize: '10px', borderRadius: '12px', fontWeight: 600, textTransform: 'uppercase', background: '#fee2e2', color: '#991b1b', border: '1px solid #fecaca', display: 'inline-block' },
  radioWrap: { display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '12px', color: '#333', cursor: 'pointer', marginRight: '8px' },
  fieldError: { color: '#ef4444', fontSize: '10px', marginTop: '2px', fontWeight: 500, lineHeight: '1.2' },
}

export const Icons = {
  plus: <svg style={{ width: 14, height: 14 }} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" /></svg>,
  trash: <svg style={{ width: 14, height: 14 }} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>,
  back: <svg style={{ width: 14, height: 14 }} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg>,
  eye: <svg style={{ width: 16, height: 16 }} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>,
  edit: <svg style={{ width: 16, height: 16 }} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" /></svg>,
  deleteSm: <svg style={{ width: 16, height: 16 }} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>,
  filter: <svg style={{ width: 12, height: 12 }} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" /></svg>,
  sort: <svg style={{ width: 12, height: 12 }} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 15l7-7 7 7" /></svg>,
  disable: <svg style={{ width: 14, height: 14 }} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" /></svg>,
  activate: <svg style={{ width: 14, height: 14 }} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>,
}

export const formatCurrency = (val) => {
  if (!val || val === 0) return '₹ 0.00'
  return '₹ ' + Number(val).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

export const getPlaceholder = (group) => {
  const map = {
    'Sundry Creditors': 'e.g., Alpha Suppliers',
    'Sundry Debtors': 'e.g., Rahul Enterprises',
    'Bank Accounts': 'e.g., HDFC Current A/c',
    'Cash': 'e.g., Petty Cash',
    'Sales': 'e.g., Local Sales @ 18%',
    'Purchase': 'e.g., Inter-state Purchase',
    'Other Expenses': 'e.g., Office Rent',
    'Current Assets': 'e.g., General Ledger',
    'Fixed Assets': 'e.g., General Ledger',
    'Current Liabilities': 'e.g., General Ledger',
    'Direct Expenses': 'e.g., Cost of Goods Sold',
  }
  return map[group] || 'e.g., General Ledger'
}

export const getDefaultBalType = (group, topAncestor) => {
  if (
    [
      'Sundry Debtors',
      'Bank Accounts',
      'Cash',
      'Cash-in-Hand',
      'Fixed Assets',
      'Investments',
      'Current Assets',
      'Deposits (Asset)',
      'Loans & Advances (Asset)',
      'Direct Expenses',
      'Indirect Expenses',
    ].includes(group) ||
    ['Current Assets', 'Fixed Assets', 'Investments'].includes(topAncestor)
  ) {
    return 'Dr'
  }
  if (
    [
      'Sundry Creditors',
      'Capital Account',
      'Reserves & Surplus',
      'Loans (Liability)',
      'Secured Loans',
      'Unsecured Loans',
      'Bank OD A/c',
      'Current Liabilities',
      'Duties & Taxes',
      'Provisions',
    ].includes(group) ||
    ['Current Liabilities', 'Loans (Liability)', 'Capital Account'].includes(topAncestor)
  ) {
    return 'Cr'
  }
  return ''
}

export const validateEmail = (rawValue) => {
  const value = (rawValue || '').trim()
  if (!value) return ''
  if (value.length > 254) return 'Please enter a valid email address.'
  if (/\s/.test(value)) return 'Please enter a valid email address.'
  const atCount = (value.match(/@/g) || []).length
  if (atCount !== 1) return 'Please enter a valid email address.'
  const [local, domain] = value.split('@')
  if (!local || local.length === 0) return 'Please enter a valid email address.'
  if (local.startsWith('.') || local.endsWith('.')) return 'Please enter a valid email address.'
  if (local.includes('..')) return 'Please enter a valid email address.'
  if (!domain || domain.length === 0) return 'Please enter a valid email address.'
  if (domain.startsWith('.') || domain.endsWith('.')) return 'Please enter a valid email address.'
  if (domain.includes('..')) return 'Please enter a valid email address.'
  if (!domain.includes('.')) return 'Please enter a valid email address.'
  const lastDotIndex = domain.lastIndexOf('.')
  const extension = domain.substring(lastDotIndex + 1)
  if (extension.length < 2) return 'Please enter a valid email address.'
  return ''
}

// ═══════════════════════════════════════════════════════════════
// MAIN COMPONENT
// ═══════════════════════════════════════════════════════════════
const LedgersMaster = () => {
  const { currentCompany } = useCompanyStore()
  const companyId = currentCompany?.id

  const [ledgers, setLedgers] = useState([])
  const [groupOptions, setGroupOptions] = useState([])
  const [allGroupData, setAllGroupData] = useState([])
  const [loading, setLoading] = useState(false)
  const [fetchError, setFetchError] = useState('')
  const [saving, setSaving] = useState(false)

  const [showDeleted, setShowDeleted] = useState(false)
  const [globalFilter, setGlobalFilter] = useState('')
  const [colFilters, setColFilters] = useState({ 0: '', 1: '', 3: '' })
  const [statementLedger, setStatementLedger] = useState(null)
  const [isPartyScanOpen, setIsPartyScanOpen] = useState(false)
  const [openFilters, setOpenFilters] = useState(new Set())
  const [sortCol, setSortCol] = useState(-1)
  const [sortAsc, setSortAsc] = useState(true)

  const [drawerOpen, setDrawerOpen] = useState(false)
  const [drawerMode, setDrawerMode] = useState('edit')
  const [formData, setFormData] = useState({ ...EMPTY_FORM })
  const [currentStatus, setCurrentStatus] = useState(true)
  const [gstError, setGstError] = useState('')
  const [fieldErrors, setFieldErrors] = useState({})

  const [confirmModal, setConfirmModal] = useState({ open: false, id: null })

  const [comboOpen, setComboOpen] = useState(false)
  const [comboHover, setComboHover] = useState(-1)

  const comboRef = useRef(null)
  const comboInputRef = useRef(null)
  const ledgerNameRef = useRef(null)
  const filterInputRefs = useRef({})

  const [hoveredRow, setHoveredRow] = useState(null)
  const [hoveredBtnId, setHoveredBtnId] = useState(null)

  // ─── Columns definition with hideFilterWhenDeleted flag ─────
  const tableColumns = useMemo(() => [
    { id: 0, label: 'Ledger Name', width: '250px', sortable: true, filterable: true },
    { id: 1, label: 'Under Group', width: '180px', sortable: true, filterable: true },
    { id: 2, label: 'Opening Bal.', width: '150px', sortable: true, filterable: false, align: 'right' },
    { id: 3, label: 'Status', width: '100px', sortable: true, filterable: true, align: 'center', hideFilterWhenDeleted: true },
    { id: 4, label: 'View', width: '60px', align: 'center' },
    { id: 5, label: showDeleted ? 'Deleted By' : 'Edit', width: showDeleted ? '100px' : '60px', align: showDeleted ? 'left' : 'center' },
    { id: 6, label: 'Delete', width: '60px', align: 'center' }
  ], [showDeleted])

  const fetchLedgers = useCallback(async () => {
    if (!companyId) return
    setLoading(true)
    setFetchError('')
    try {
      const data = await getLedgers(companyId, { showDeleted })
      setLedgers(data)
    } catch (err) {
      setFetchError(err.message || 'Failed to load ledgers.')
    } finally {
      setLoading(false)
    }
  }, [companyId, showDeleted])


const fetchGroupOptions = useCallback(async () => {
  if (!companyId) return
  try {
    const groups = await getLedgerGroups(companyId, { showDeleted: false })
    setAllGroupData(groups)
    const options = groups
      .filter(g => g.status === 'active')
      .map(g => ({
        value: g.name,
        sub: g.parentName || ''   // ← parentName is set by controller
      }))
      .sort((a, b) => a.value.localeCompare(b.value))
    setGroupOptions(options)
  } catch (err) {}
}, [companyId])


const getTopAncestor = useCallback((groupName) => {
  let current = allGroupData.find(g => g.name === groupName)
  const visited = new Set()
  while (current && current.parentId !== null && current.parentId !== undefined) {
    if (visited.has(current.id)) break   // guard against circular
    visited.add(current.id)
    const parent = allGroupData.find(g => g.id === current.parentId)
    if (!parent) break
    current = parent
  }
  return current?.name || ''
}, [allGroupData])

  useEffect(() => { fetchLedgers() }, [fetchLedgers])
  useEffect(() => { fetchGroupOptions() }, [fetchGroupOptions])

  useEffect(() => {
    const handler = (e) => {
      if (comboRef.current && !comboRef.current.contains(e.target)) {
        setComboOpen(false)
      }
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  useEffect(() => {
    if (drawerOpen && drawerMode === 'edit') {
      const timer = setTimeout(() => {
        if (formData.id === 0 && comboInputRef.current) {
          comboInputRef.current.focus()
        } else if (ledgerNameRef.current) {
          ledgerNameRef.current.focus()
        }
      }, 300)
      return () => clearTimeout(timer)
    }
  }, [drawerOpen, drawerMode, formData.id])

  const topAncestor = useMemo(() => getTopAncestor(formData.group), [formData.group, getTopAncestor])
  const visibility = useMemo(
    () => getLedgerGroupVisibility(formData.group, allGroupData),
    [formData.group, allGroupData]
  )

  const filteredComboItems = useMemo(() => {
    const term = (formData.groupSearch || '').toLowerCase()
    if (!term) return groupOptions
    return groupOptions.filter(o =>
      o.value.toLowerCase().includes(term) || o.sub.toLowerCase().includes(term)
    )
  }, [formData.groupSearch, groupOptions])

  const filteredRows = useMemo(() => {
    let rows = [...ledgers]
    if (globalFilter) {
      const gf = globalFilter.toLowerCase()
      rows = rows.filter(l =>
        l.name.toLowerCase().includes(gf) ||
        l.group.toLowerCase().includes(gf) ||
        l.status.toLowerCase().includes(gf) ||
        String(l.openingBal).includes(gf)
      )
    }
    if (colFilters[0]) {
      const f = colFilters[0].toLowerCase()
      rows = rows.filter(l => l.name.toLowerCase().includes(f))
    }
    if (colFilters[1]) {
      const f = colFilters[1].toLowerCase()
      rows = rows.filter(l => l.group.toLowerCase().includes(f))
    }
    if (colFilters[3]) {
      const f = colFilters[3].toLowerCase()
      if (f === 'active') rows = rows.filter(l => l.status === 'active')
      else if (f === 'disabled') rows = rows.filter(l => l.status === 'disabled')
    }
    if (sortCol >= 0) {
      rows = [...rows].sort((a, b) => {
        let valA, valB
        if (sortCol === 0) { valA = a.name; valB = b.name }
        else if (sortCol === 1) { valA = a.group; valB = b.group }
        else if (sortCol === 2) { valA = a.openingBal || 0; valB = b.openingBal || 0; return sortAsc ? valA - valB : valB - valA }
        else if (sortCol === 3) { valA = a.status; valB = b.status }
        else return 0
        if (typeof valA === 'string') return sortAsc ? valA.localeCompare(valB) : valB.localeCompare(valA)
        return 0
      })
    }
    return rows
  }, [ledgers, globalFilter, colFilters, sortCol, sortAsc])

  const updateForm = useCallback((field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }))
  }, [])

  const handleSort = useCallback((colIndex) => {
    if (sortCol === colIndex) setSortAsc(prev => !prev)
    else { setSortCol(colIndex); setSortAsc(true) }
  }, [sortCol])

  const toggleFilter = useCallback((colIndex) => {
    setOpenFilters(prev => {
      const next = new Set(prev)
      if (next.has(colIndex)) {
        next.delete(colIndex)
        setColFilters(p => ({ ...p, [colIndex]: '' }))
      } else {
        next.add(colIndex)
        setTimeout(() => { filterInputRefs.current[colIndex]?.focus() }, 50)
      }
      return next
    })
  }, [])

  const hideFilterIfEmpty = useCallback((colIndex) => {
    if (!colFilters[colIndex]) {
      setOpenFilters(prev => {
        const next = new Set(prev)
        next.delete(colIndex)
        return next
      })
    }
  }, [colFilters])

  const selectGroup = useCallback((val) => {
    const ancestor = getTopAncestor(val)
    const defaultBal = getDefaultBalType(val, ancestor)
    setFormData(prev => ({ ...prev, group: val, groupSearch: val, balType: defaultBal }))
    setFieldErrors(prev => ({ ...prev, group: '' }))
    setComboOpen(false)
    setComboHover(-1)
  }, [getTopAncestor])

  const handleGSTINInput = useCallback((val) => {
    const upper = val.toUpperCase()
    let updates = { gstin: upper }
    if (upper.length >= 2) {
      const stateCode = upper.substring(0, 2)
      const found = STATE_OPTIONS.find(s => s.value === stateCode)
      if (found) updates.state = stateCode
    }
    if (upper.length >= 12) updates.pan = upper.substring(2, 12)
    setFormData(prev => ({ ...prev, ...updates }))
  }, [])


  const validateGSTIN = useCallback(() => {
    const { regType, gstin, state } = formData
    setGstError('')

    if (regType === 'Regular') {
      const check = validateGstinOffline(gstin)
      if (!check.valid) {
        setGstError(check.error)
        return false
      }
      if (state && check.stateCode !== state) {
        setGstError(`GSTIN state code (${check.stateCode}) does not match selected State (${state}).`)
        return false
      }
    } else if (regType === 'Composition' || regType === 'Composition_10_2A') {
      if (gstin && gstin.trim().length > 0) {
        const check = validateGstinOffline(gstin)
        if (!check.valid) {
          setGstError(check.error)
          return false
        }
        if (state && check.stateCode !== state) {
          setGstError(`GSTIN state code (${gstin.substring(0, 2)}) does not match selected State (${state}).`)
          return false
        }
      }
    }

    return true
  }, [formData])




  const handleRegTypeChange = useCallback((val) => {
  const normalized = (val || '').trim()
  let updates = { regType: normalized }
  
  // ✅ Clear GSTIN only for Consumer and Unregistered
  if (normalized !== 'Regular' && normalized !== 'Composition') {
    updates.gstin = ''
    setGstError('')
  }
  
    setFormData(prev => ({ ...prev, ...updates }))
  }, [])

  const handleStateChange = useCallback((val) => {
    setFormData(prev => ({ ...prev, state: val }))
    setTimeout(() => {
      setFormData(prev => {
        const { gstin, regType } = prev
        if (regType === 'Regular' && gstin.length === 15 && val) {
          if (gstin.substring(0, 2) !== val) {
            setGstError(`GSTIN state code (${gstin.substring(0, 2)}) does not match selected State (${val}).`)
          } else {
            setGstError('')
          }
        }
        return prev
      })
    }, 0)
  }, [])

  const openDrawer = useCallback((ledger, mode = 'edit') => {
    setGstError('')
    setFieldErrors({})
    setComboOpen(false)
    setComboHover(-1)
    if (!ledger) {
      setFormData({ ...EMPTY_FORM })
      setCurrentStatus(true)
      setDrawerMode('add')
    } else {
      setFormData({
        id: ledger.id,
        name: ledger.name,
        group: ledger.group,
        groupSearch: ledger.group,
        openingBal: ledger.openingBal || '',
        balType: ledger.balType || '',
        shortName: ledger.shortName || '',
        regType: ledger.regType || 'Regular',
        gstin: ledger.gstin || '',
        pan: ledger.pan || '',
        address: ledger.address || '',
        city: ledger.city || '',
        state: ledger.state || '',
        mobile: ledger.mobile || '',
        contactPerson: ledger.contactPerson || '',
        email: ledger.email || '',
        accountNo: ledger.accountNo || '',
        ifscCode: ledger.ifscCode || '',
        upiCode: ledger.upiCode || '',
        bankAddress: ledger.bankAddress || '',
        bankContact: ledger.bankContact || '',
        bankMobile: ledger.bankMobile || '',
        creditLimit: ledger.creditLimit || '',
        creditDays: ledger.creditDays || '',
        msmeType: ledger.msmeType || '',
        udyamRegNo: ledger.udyamRegNo || '',
        msmeActivity: ledger.msmeActivity || '',
        isActive: ledger.status === 'active',
      })
      setCurrentStatus(ledger.status === 'active')
      setDrawerMode(mode)
    }
    setDrawerOpen(true)
  }, [])

  const closeDrawer = useCallback(() => {
    setDrawerOpen(false)
    setComboOpen(false)
    setFieldErrors({})
    setGstError('')
  }, [])



  const saveData = useCallback(async () => {
  const errors = {}
  const isParty = visibility.showPartySection
  const isBank = visibility.showBankSection

  if (!formData.group.trim()) {
    errors.group = 'Under Group is required.'
  }
  if (!formData.name.trim()) {
    errors.name = 'Ledger Name is required.'
  }
  if (isBank) {
    if (!formData.accountNo.trim()) errors.accountNo = 'Account Number is required.'
    if (!formData.ifscCode.trim()) errors.ifscCode = 'IFSC Code is required.'
  }
  if (isParty && formData.mobile && !/^[0-9]{10,}$/.test(formData.mobile)) {
    errors.mobile = 'Mobile must be at least 10 digits.'
  }

  if (isParty && formData.email && formData.email.trim().length > 0) {
    const emailErr = validateEmail(formData.email)
    if (emailErr) errors.email = emailErr
  }

  if (isParty && formData.udyamRegNo && formData.udyamRegNo.length > 0) {
    const udyamRegex = /^UDYAM-[A-Z]{2}-[0-9]{2}-[0-9]{7}$/
    if (!udyamRegex.test(formData.udyamRegNo)) {
      errors.udyamRegNo = 'Format: UDYAM-XX-00-0000000'
    }
  }

  if (Object.keys(errors).length > 0) {
    setFieldErrors(errors)
    if (errors.group) comboInputRef.current?.focus()
    else if (errors.name) ledgerNameRef.current?.focus()
    return
  }

  // ✅ Updated validation condition
  if (isParty && (formData.regType === 'Regular' || formData.regType === 'Composition')) {
    if (!validateGSTIN()) return
  }

  setSaving(true)
  try {
    const payload = {
      companyId,
      name: formData.name.trim(),
      group: formData.group.trim(),
      openingBal: Number(formData.openingBal) || 0,
      balType: formData.balType,
      status: currentStatus ? 'active' : 'disabled',
      shortName: formData.shortName,
      regType: formData.regType,
      gstin: formData.gstin,
      pan: formData.pan,
      address: formData.address,
      city: formData.city,
      state: formData.state,
      mobile: formData.mobile,
      contactPerson: formData.contactPerson,
      email: formData.email ? formData.email.trim().toLowerCase() : '',
      accountNo: formData.accountNo,
      ifscCode: formData.ifscCode,
      upiCode: formData.upiCode,
      bankAddress: formData.bankAddress,
      bankContact: formData.bankContact,
      bankMobile: formData.bankMobile,
      creditLimit: formData.creditLimit,
      creditDays: formData.creditDays,
      msmeType: formData.msmeType,
      udyamRegNo: formData.udyamRegNo,
      msmeActivity: formData.msmeActivity,
    }
    if (formData.id === 0) {
      await createLedger(payload)
      toast.success('Ledger created successfully!')
    } else {
      const { companyId: _, ...updatePayload } = payload
      await updateLedger(formData.id, updatePayload)
      toast.success('Ledger updated successfully!')
    }
    closeDrawer()
    await fetchLedgers()
  } catch (err) {
    toast.error(err.message || 'Failed to save ledger.')
  } finally {
    setSaving(false)
  }
}, [formData, currentStatus, companyId, closeDrawer, fetchLedgers, validateGSTIN, visibility])

  const deleteData = useCallback(async () => {
    setSaving(true)
    try {
      await deleteLedger(formData.id, 'Current User')
      toast.success('Ledger deleted successfully.')
      closeDrawer()
      await fetchLedgers()
    } catch (err) {
      toast.error(err.message || 'Failed to delete ledger.')
    } finally {
      setSaving(false)
    }
  }, [formData.id, closeDrawer, fetchLedgers])

  const clearPermanently = useCallback((id) => {
    setConfirmModal({ open: true, id })
  }, [])

  const handleConfirmPermanentDelete = useCallback(async () => {
    const id = confirmModal.id
    setConfirmModal({ open: false, id: null })
    try {
      await permanentDeleteLedger(id)
      toast.success('Ledger permanently deleted.')
      await fetchLedgers()
    } catch (err) {
      toast.error(err.message || 'Failed to permanently delete ledger.')
    }
  }, [confirmModal.id, fetchLedgers])

  const toggleViewMode = useCallback(() => {
    setShowDeleted(prev => !prev)
    setOpenFilters(new Set()) // ✅ Clear all visible filters
    setColFilters({ 0: '', 1: '', 3: '' }) // ✅ Clear all filter values
    closeDrawer()
  }, [closeDrawer])

  useEffect(() => {
    const handler = (e) => {
      if (e.key === 'Escape' && drawerOpen) closeDrawer()
      if (e.key === 'F2' && drawerOpen && (drawerMode === 'edit' || drawerMode === 'add')) {
        e.preventDefault()
        saveData()
      }
    }
    document.addEventListener('keydown', handler)
    return () => document.removeEventListener('keydown', handler)
  }, [drawerOpen, drawerMode, saveData, closeDrawer])

  const drawerTitle = useMemo(() => {
    if (drawerMode === 'view') return 'View Ledger: ' + formData.name
    if (drawerMode === 'delete') return 'Delete Ledger: ' + formData.name
    if (drawerMode === 'add') return 'Add New Ledger'
    return 'Edit Ledger: ' + formData.name
  }, [drawerMode, formData.name])

  const formProps = {
    formData,
    updateForm,
    groupOptions,
    filteredComboItems,
    comboOpen,
    setComboOpen,
    comboHover,
    setComboHover,
    selectGroup,
    comboRef,
    comboInputRef,
    ledgerNameRef,
    gstError,
    setGstError,
    validateGSTIN,
    handleGSTINInput,
    handleRegTypeChange,
    handleStateChange,
    currentStatus,
    topAncestor,
    visibility,
    fieldErrors,
    setFieldErrors,
  }

  if (!companyId) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: '#9ca3af', fontSize: '14px' }}>
        Please select a company first.
      </div>
    )
  }

  return (
    <div style={S.body}>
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

      <div style={{ ...S.mainContent, marginRight: drawerOpen ? '560px' : '0px' }}>


        <div style={{ padding: '12px 16px', background: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0 }}>
  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
    <h3 style={{ fontSize: '15px', fontWeight: 600, color: '#1f2937', letterSpacing: '-0.025em', margin: 0 }}>
      {showDeleted ? 'Deleted Ledgers' : 'Ledger Master'}
    </h3>
    {!showDeleted && (
      <>
      <button
        style={{
          ...S.btn,
          ...S.btnPrimary,
          marginLeft: '8px',
          opacity: drawerOpen ? 0.4 : 1,
          cursor: drawerOpen ? 'not-allowed' : 'pointer',
          pointerEvents: drawerOpen ? 'none' : 'auto'
        }}
        onClick={() => openDrawer(null, 'add')}
        disabled={drawerOpen}
        onMouseEnter={e => { if (!drawerOpen) e.currentTarget.style.backgroundColor = '#00509e' }}
        onMouseLeave={e => { if (!drawerOpen) e.currentTarget.style.backgroundColor = '#005fb8' }}
      >
        {Icons.plus} Add Ledger
      </button>
      <button
        style={{
          ...S.btn,
          backgroundColor: '#059669',
          color: '#fff',
          borderColor: '#047857',
          opacity: drawerOpen ? 0.4 : 1,
          cursor: drawerOpen ? 'not-allowed' : 'pointer',
          pointerEvents: drawerOpen ? 'none' : 'auto'
        }}
        onClick={() => setIsPartyScanOpen(true)}
        disabled={drawerOpen}
      >
        Scan Party PDF (Creditor / Debtor)
      </button>
      </>
    )}
    <button
      style={{
        ...S.btn,
        ...S.btnDefault,
        color: drawerOpen ? '#9ca3af' : showDeleted ? '#005fb8' : '#dc2626',
        opacity: drawerOpen ? 0.4 : 1,
        cursor: drawerOpen ? 'not-allowed' : 'pointer',
        pointerEvents: drawerOpen ? 'none' : 'auto'
      }}
      onClick={toggleViewMode}
      disabled={drawerOpen}
      onMouseEnter={e => { if (!drawerOpen) e.currentTarget.style.backgroundColor = showDeleted ? '#eff6ff' : '#fef2f2' }}
      onMouseLeave={e => { if (!drawerOpen) e.currentTarget.style.backgroundColor = '#fbfbfb' }}
    >
      {showDeleted ? Icons.back : Icons.trash}
      <span>{showDeleted ? 'Active Ledgers' : 'Deleted Ledgers'}</span>
    </button>
  </div>
  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
    {loading && <span style={{ fontSize: '11px', color: '#3b82f6' }}>Loading...</span>}
    {fetchError && <span style={{ fontSize: '11px', color: '#ef4444' }}>{fetchError}</span>}
    <input
      type="text"
      style={S.gridSearch}
      placeholder="Search globally..."
      value={globalFilter}
      onChange={e => setGlobalFilter(e.target.value)}
      onFocus={e => { e.target.style.borderColor = '#005fb8' }}
      onBlur={e => { e.target.style.borderColor = '#ccc' }}
    />
  </div>
</div>

        <div style={S.gridContainer}>
          <table style={S.table}>
            <thead>
              <tr>
                {tableColumns.map((col) => (
                  <th key={col.id} style={{ ...S.th, width: col.width, textAlign: col.align || 'left' }}>
                    <div style={{ ...S.headerContent, justifyContent: col.align === 'center' ? 'center' : col.align === 'right' ? 'flex-end' : 'space-between' }}>
                      {col.sortable ? (
                        <span style={{ cursor: 'pointer', userSelect: 'none', flex: col.align ? 0 : 1 }} onClick={() => handleSort(col.id)}>{col.label}</span>
                      ) : (
                        <span>{col.label}</span>
                      )}
                      {(col.filterable || col.sortable) && (
                        <div style={S.headerIcons}>
                          {/* ✅ Hide filter icon for status column when showing deleted */}
                          {col.filterable && !(showDeleted && col.hideFilterWhenDeleted) && (
                            <span style={S.headerIcon} onClick={() => toggleFilter(col.id)}>{Icons.filter}</span>
                          )}
                          {col.sortable && (
                            <span style={{ ...S.headerIcon, color: sortCol === col.id ? '#005fb8' : '#888', transform: sortCol === col.id && !sortAsc ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }} onClick={() => handleSort(col.id)}>{Icons.sort}</span>
                          )}
                        </div>
                      )}
                    </div>
                    {openFilters.has(col.id) && col.filterable && (
                      <div style={{ padding: '0 8px 8px 8px' }}>
                        {col.id === 3 ? (
                          <select ref={el => filterInputRefs.current[col.id] = el} style={S.headerFilterInput} value={colFilters[col.id]} onChange={e => { setColFilters(p => ({ ...p, [col.id]: e.target.value })); hideFilterIfEmpty(col.id) }} onBlur={() => hideFilterIfEmpty(col.id)}>
                            <option value="">All</option>
                            <option value="active">Active</option>
                            <option value="disabled">Disabled</option>
                          </select>
                        ) : (
                          <input ref={el => filterInputRefs.current[col.id] = el} type="text" style={S.headerFilterInput} placeholder={`Filter ${col.label}...`} value={colFilters[col.id]} onChange={e => setColFilters(p => ({ ...p, [col.id]: e.target.value }))} onBlur={() => hideFilterIfEmpty(col.id)} onFocus={e => { e.target.style.borderColor = '#005fb8' }} />
                        )}
                      </div>
                    )}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filteredRows.map(ledger => {
                const isInactive = ledger.status === 'disabled' || ledger.status === 'deleted'
                const isHovered = hoveredRow === ledger.id
                const rowBg = isHovered ? '#f2f7fd' : 'transparent'
                return (
                  <tr key={ledger.id} onMouseEnter={() => setHoveredRow(ledger.id)} onMouseLeave={() => setHoveredRow(null)}>
                    <td style={{ ...S.td, backgroundColor: rowBg, fontWeight: 500, color: isInactive ? '#6b7280' : '#005fb8' }}>
                      {ledger.name}
                      {ledger.status === 'disabled' && <span style={{ color: '#dc2626', fontSize: '12px' }}> (Disabled)</span>}
                    </td>
                    <td style={{ ...S.td, backgroundColor: rowBg, ...(isInactive ? S.tdInactive : {}) }}>{ledger.group}</td>
                    <td style={{ ...S.td, backgroundColor: rowBg, textAlign: 'right', ...(isInactive ? S.tdInactive : {}) }}>
                      <div style={{ fontWeight: 600 }}>
                        {formatCurrency(ledger.currentBal ?? ledger.openingBal)}
                        {(ledger.currentBalType || ledger.balType) ? (
                          <span style={{ fontSize: '10px', color: (ledger.currentBalType || ledger.balType) === 'Dr' ? '#005fb8' : '#059669', marginLeft: '4px', fontWeight: 700 }}>
                            {ledger.currentBalType || ledger.balType}
                          </span>
                        ) : null}
                      </div>
                      {(ledger.totalDr > 0 || ledger.totalCr > 0) && (
                        <div style={{ fontSize: '10px', color: '#6b7280' }}>
                          Op: {formatCurrency(ledger.openingBal)} {ledger.balType || ''}
                        </div>
                      )}
                    </td>
                    <td style={{ ...S.td, backgroundColor: rowBg, textAlign: 'center' }}>
                      <span style={ledger.status === 'active' ? S.badgeActive : ledger.status === 'disabled' ? S.badgeInactive : S.badgeDeleted}>
                        {ledger.status === 'active' ? 'Active' : ledger.status === 'disabled' ? 'Disabled' : 'Deleted'}
                      </span>
                    </td>
                    <td style={{ ...S.td, backgroundColor: rowBg, textAlign: 'center' }}>
                      <button style={{ ...S.btnIcon, backgroundColor: hoveredBtnId === `stmt-${ledger.id}` ? '#e0f2fe' : 'transparent', color: '#005fb8', marginRight: '2px' }} title="Account Statement (Dr/Cr)" onMouseEnter={() => setHoveredBtnId(`stmt-${ledger.id}`)} onMouseLeave={() => setHoveredBtnId(null)} onClick={() => setStatementLedger(ledger)}>
                        <svg style={{ width: 15, height: 15 }} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
                      </button>
                      <button style={{ ...S.btnIcon, backgroundColor: hoveredBtnId === `view-${ledger.id}` ? '#e5e5e5' : 'transparent', color: hoveredBtnId === `view-${ledger.id}` ? '#005fb8' : '#666' }} title="View Ledger" onMouseEnter={() => setHoveredBtnId(`view-${ledger.id}`)} onMouseLeave={() => setHoveredBtnId(null)} onClick={() => openDrawer(ledger, 'view')}>{Icons.eye}</button>
                    </td>
                    {showDeleted ? (
                      <td style={{ ...S.td, backgroundColor: rowBg, color: '#6b7280' }}>{ledger.deletedBy}</td>
                    ) : (
                      <td style={{ ...S.td, backgroundColor: rowBg, textAlign: 'center' }}>
                        <button style={{ ...S.btnIcon, backgroundColor: hoveredBtnId === `edit-${ledger.id}` ? '#e5e5e5' : 'transparent', color: hoveredBtnId === `edit-${ledger.id}` ? '#005fb8' : '#666' }} title="Edit Ledger" onMouseEnter={() => setHoveredBtnId(`edit-${ledger.id}`)} onMouseLeave={() => setHoveredBtnId(null)} onClick={() => openDrawer(ledger, 'edit')}>{Icons.edit}</button>
                      </td>
                    )}
                    <td style={{ ...S.td, backgroundColor: rowBg, textAlign: 'center' }}>
                      {showDeleted ? (
                        <button style={{ ...S.btnIcon, color: hoveredBtnId === `perm-${ledger.id}` ? '#b91c1c' : '#dc2626', backgroundColor: hoveredBtnId === `perm-${ledger.id}` ? '#fee2e2' : 'transparent' }} title="Clear Permanently" onMouseEnter={() => setHoveredBtnId(`perm-${ledger.id}`)} onMouseLeave={() => setHoveredBtnId(null)} onClick={() => clearPermanently(ledger.id)}>{Icons.deleteSm}</button>
                      ) : (
                        <button style={{ ...S.btnIcon, color: hoveredBtnId === `del-${ledger.id}` ? '#b91c1c' : '#ef4444', backgroundColor: hoveredBtnId === `del-${ledger.id}` ? '#fef2f2' : 'transparent' }} title="Delete Ledger" onMouseEnter={() => setHoveredBtnId(`del-${ledger.id}`)} onMouseLeave={() => setHoveredBtnId(null)} onClick={() => openDrawer(ledger, 'delete')}>{Icons.deleteSm}</button>
                      )}
                    </td>
                  </tr>
                )
              })}
              {filteredRows.length === 0 && (
                <tr>
                  <td colSpan={7} style={{ ...S.td, textAlign: 'center', padding: '40px 12px', color: '#9ca3af' }}>
                    {loading ? 'Loading...' : 'No records found.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div style={{ padding: '8px 16px', borderTop: '1px solid #d1d1d1', background: '#fbfbfb', fontSize: '11px', color: '#6b7280', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexShrink: 0 }}>
          <span>Showing {filteredRows.length} records</span>
        </div>
      </div>

      <div style={{ ...S.sideDrawer, right: drawerOpen ? '0px' : '-560px' }}>
        <div style={{ padding: '12px', borderBottom: '1px solid #d1d1d1', background: '#fff', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexShrink: 0, boxShadow: '0 1px 3px rgba(0,0,0,0.05)', zIndex: 10 }}>
          <h2 style={{ fontSize: '14px', fontWeight: 600, color: '#005fb8', margin: 0 }}>{drawerTitle}</h2>
          {drawerMode !== 'delete'
            ? <span style={currentStatus ? S.badgeActive : S.badgeInactive}>{currentStatus ? 'Active' : 'Disabled'}</span>
            : <span style={S.badgeDeleted}>Deleting</span>
          }
        </div>

        <div style={{ padding: '8px 12px', flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {drawerMode === 'add' && <LedgersMasterAdd {...formProps} />}
          {drawerMode === 'edit' && <LedgersMasterUpdate {...formProps} />}
          {drawerMode === 'delete' && <LedgersMasterDelete formData={formData} />}
          {drawerMode === 'view' && <LedgersMasterView {...formProps} />}
        </div>

        <div style={{ padding: '12px', borderTop: '1px solid #d1d1d1', background: '#fff', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexShrink: 0, zIndex: 10, boxShadow: '0 -2px 10px rgba(0,0,0,0.05)' }}>
          {(drawerMode === 'add' || drawerMode === 'edit') && (
            <div style={{ display: 'flex', gap: '8px' }}>
              <button style={{ ...S.btn, ...S.btnPrimary, boxShadow: '0 1px 2px rgba(0,0,0,0.1)', opacity: saving ? 0.6 : 1, pointerEvents: saving ? 'none' : 'auto' }} onClick={saveData} onMouseEnter={e => { if (!saving) e.currentTarget.style.backgroundColor = '#00509e' }} onMouseLeave={e => { if (!saving) e.currentTarget.style.backgroundColor = '#005fb8' }}>
                {saving ? 'Saving...' : 'Save (F2)'}
              </button>
              <button style={{ ...S.btn, ...S.btnDefault, boxShadow: '0 1px 2px rgba(0,0,0,0.1)' }} onClick={closeDrawer} onMouseEnter={e => { e.currentTarget.style.backgroundColor = '#e5e5e5' }} onMouseLeave={e => { e.currentTarget.style.backgroundColor = '#fbfbfb' }}>Cancel</button>
            </div>
          )}
          {drawerMode === 'view' && (
            <div style={{ display: 'flex', gap: '8px' }}>
              <button style={{ ...S.btn, ...S.btnDefault, boxShadow: '0 1px 2px rgba(0,0,0,0.1)' }} onClick={closeDrawer} onMouseEnter={e => { e.currentTarget.style.backgroundColor = '#e5e5e5' }} onMouseLeave={e => { e.currentTarget.style.backgroundColor = '#fbfbfb' }}>{Icons.back} Back to List</button>
            </div>
          )}
          {drawerMode === 'delete' && (
            <div style={{ display: 'flex', gap: '8px' }}>
              <button style={{ ...S.btn, ...S.btnDefault, color: '#dc2626', fontWeight: 600, boxShadow: '0 1px 2px rgba(0,0,0,0.1)', opacity: saving ? 0.6 : 1, pointerEvents: saving ? 'none' : 'auto' }} onClick={deleteData} onMouseEnter={e => { if (!saving) { e.currentTarget.style.backgroundColor = '#fef2f2'; e.currentTarget.style.borderColor = '#fca5a5' } }} onMouseLeave={e => { if (!saving) { e.currentTarget.style.backgroundColor = '#fbfbfb'; e.currentTarget.style.borderColor = '#ccc' } }}>
                {saving ? 'Deleting...' : 'Confirm Delete'}
              </button>
              <button style={{ ...S.btn, ...S.btnDefault, boxShadow: '0 1px 2px rgba(0,0,0,0.1)' }} onClick={closeDrawer} onMouseEnter={e => { e.currentTarget.style.backgroundColor = '#e5e5e5' }} onMouseLeave={e => { e.currentTarget.style.backgroundColor = '#fbfbfb' }}>Cancel</button>
            </div>
          )}
          {(drawerMode === 'add' || drawerMode === 'edit') && (
            <div>
              {currentStatus ? (
                <button style={{ ...S.btn, ...S.btnDefault, color: '#dc2626', boxShadow: '0 1px 2px rgba(0,0,0,0.1)' }} onClick={() => setCurrentStatus(false)} onMouseEnter={e => { e.currentTarget.style.backgroundColor = '#fef2f2'; e.currentTarget.style.borderColor = '#fca5a5' }} onMouseLeave={e => { e.currentTarget.style.backgroundColor = '#fbfbfb'; e.currentTarget.style.borderColor = '#ccc' }}>
                  {Icons.disable} Disable
                </button>
              ) : (
                <button style={{ ...S.btn, ...S.btnDefault, color: '#16a34a', boxShadow: '0 1px 2px rgba(0,0,0,0.1)' }} onClick={() => setCurrentStatus(true)} onMouseEnter={e => { e.currentTarget.style.backgroundColor = '#f0fdf4'; e.currentTarget.style.borderColor = '#86efac' }} onMouseLeave={e => { e.currentTarget.style.backgroundColor = '#fbfbfb'; e.currentTarget.style.borderColor = '#ccc' }}>
                  {Icons.activate} Activate
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      <ConfirmModal
        isOpen={confirmModal.open}
        title="Permanent Delete"
        message="Warning: This will clear the ledger permanently. This action cannot be undone. Are you sure?"
        confirmText="Delete Permanently"
        cancelText="Cancel"
        variant="danger"
        onConfirm={handleConfirmPermanentDelete}
        onCancel={() => setConfirmModal({ open: false, id: null })}
      />
      <LedgerStatementModal
        isOpen={!!statementLedger}
        onClose={() => setStatementLedger(null)}
        ledger={statementLedger}
        companyId={companyId}
      />
      <LedgerPdfScanModal
        isOpen={isPartyScanOpen}
        onClose={() => setIsPartyScanOpen(false)}
        companyId={companyId}
        onSaved={() => fetchLedgers()}
        onApplyToForm={(extracted) => {
          setGstError('')
          setFieldErrors({})
          setComboOpen(false)
          setComboHover(-1)
          setFormData({
            ...EMPTY_FORM,
            name: extracted.name || '',
            shortName: extracted.shortName || '',
            group: extracted.group || 'Sundry Creditors',
            groupSearch: extracted.group || 'Sundry Creditors',
            regType: extracted.regType || (extracted.gstin ? 'Regular' : 'Unregistered'),
            gstin: extracted.gstin || '',
            pan: extracted.pan || '',
            address: extracted.address || '',
            city: extracted.city || '',
            state: extracted.state || '',
            mobile: extracted.mobile || '',
            contactPerson: extracted.contactPerson || '',
            email: extracted.email || '',
            accountNo: extracted.accountNo || '',
            ifscCode: extracted.ifscCode || '',
            upiCode: extracted.upiCode || ''
          })
          setCurrentStatus(true)
          setDrawerMode('add')
        }}
      />
    </div>
  )
}

export default LedgersMaster

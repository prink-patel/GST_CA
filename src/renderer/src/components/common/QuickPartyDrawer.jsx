import React, { useState, useRef, useEffect } from 'react'
import { createLedger } from '../../services/ledgerApi'
import { validateGstinOffline } from '../../../../shared/gstRules'
import { STATE_OPTIONS, S, validateEmail } from '../../pages/ledgers/LedgersMaster'
import { toast } from 'react-toastify'

const QuickPartyDrawer = ({
  isOpen,
  onClose,
  companyId,
  defaultGroup = 'Sundry Creditors',
  onCreated,
}) => {
  const [group, setGroup] = useState(defaultGroup)
  const [name, setName] = useState('')
  const [shortName, setShortName] = useState('')
  const [regType, setRegType] = useState('Regular')
  const [gstin, setGstin] = useState('')
  const [pan, setPan] = useState('')
  const [address, setAddress] = useState('')
  const [city, setCity] = useState('')
  const [state, setState] = useState('')
  const [mobile, setMobile] = useState('')
  const [contactPerson, setContactPerson] = useState('')
  const [email, setEmail] = useState('')
  const [openingBal, setOpeningBal] = useState('')
  const [balType, setBalType] = useState(defaultGroup === 'Sundry Debtors' ? 'Dr' : 'Cr')
  const [creditLimit, setCreditLimit] = useState('')
  const [creditDays, setCreditDays] = useState('')
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)

  const nameRef = useRef(null)
  const regTypeRef = useRef(null)
  const gstinRef = useRef(null)
  const panRef = useRef(null)
  const addressRef = useRef(null)
  const cityRef = useRef(null)
  const stateRef = useRef(null)
  const mobileRef = useRef(null)
  const contactRef = useRef(null)
  const emailRef = useRef(null)
  const openingBalRef = useRef(null)
  const creditLimitRef = useRef(null)
  const creditDaysRef = useRef(null)

  useEffect(() => {
    if (isOpen) {
      setGroup(defaultGroup)
      setBalType(defaultGroup === 'Sundry Debtors' ? 'Dr' : 'Cr')
      setName('')
      setShortName('')
      setRegType('Regular')
      setGstin('')
      setPan('')
      setAddress('')
      setCity('')
      setState('')
      setMobile('')
      setContactPerson('')
      setEmail('')
      setOpeningBal('')
      setCreditLimit('')
      setCreditDays('')
      setErrors({})
      setTimeout(() => nameRef.current?.focus(), 100)
    }
  }, [isOpen, defaultGroup])

  if (!isOpen) return null

  const isGstinEnabled = regType === 'Regular' || regType === 'Composition'

  const handleEnter = (e, nextRef) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      nextRef?.current?.focus()
    }
  }

  const handleGstinChange = (raw) => {
    const upper = raw.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 15)
    setGstin(upper)
    setErrors((p) => ({ ...p, gstin: '' }))
    if (upper.length >= 2) {
      const code = upper.substring(0, 2)
      if (STATE_OPTIONS.some((s) => s.value === code)) setState(code)
    }
    if (upper.length >= 12) setPan(upper.substring(2, 12))
  }

  const handleSave = async () => {
    const errs = {}
    if (!name.trim()) errs.name = 'Party / Ledger Name is required.'

    if (regType === 'Regular') {
      const check = validateGstinOffline(gstin)
      if (!check.valid) errs.gstin = check.error
      else if (state && check.stateCode !== state) {
        errs.gstin = `GSTIN state (${check.stateCode}) does not match selected State (${state}).`
      }
    } else if (regType === 'Composition' && gstin.trim()) {
      const check = validateGstinOffline(gstin)
      if (!check.valid) errs.gstin = check.error
    }

    if (mobile && !/^[0-9]{10,}$/.test(mobile)) {
      errs.mobile = 'Mobile must be at least 10 digits.'
    }
    if (email && email.trim()) {
      const emailErr = validateEmail(email)
      if (emailErr) errs.email = emailErr
    }

    if (Object.keys(errs).length > 0) {
      setErrors(errs)
      return
    }

    setSaving(true)
    try {
      const created = await createLedger({
        companyId,
        name: name.trim(),
        shortName: shortName.trim(),
        group,
        regType,
        gstin: isGstinEnabled ? gstin.trim() : '',
        pan: pan.trim().toUpperCase(),
        address: address.trim(),
        city: city.trim(),
        state,
        mobile: mobile.trim(),
        contactPerson: contactPerson.trim(),
        email: email.trim().toLowerCase(),
        openingBal: Number(openingBal) || 0,
        balType,
        creditLimit: creditLimit.trim(),
        creditDays: creditDays.trim(),
        status: 'active',
      })
      toast.success(`${group} ledger "${created.name}" created!`)
      onCreated?.(created)
      onClose()
    } catch (err) {
      toast.error(err.message || 'Failed to create party ledger.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-[200] flex justify-end bg-black/30">
      <div className="w-[520px] max-w-full h-full bg-[#fafafa] border-l border-gray-300 shadow-2xl flex flex-col">
        {/* Header */}
        <div className="px-4 py-3 bg-white border-b border-gray-200 flex items-center justify-between shrink-0">
          <div>
            <h3 className="text-[14px] font-bold text-[#005fb8]">
              Add Party Ledger (Creditor / Debtor)
            </h3>
            <p className="text-[11px] text-gray-500">
              Creates a ledger in Ledger Master and selects it immediately
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-gray-400 hover:text-gray-700 text-lg font-bold px-2 cursor-pointer"
          >
            ✕
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-3">
          <div className="grid grid-cols-3 gap-2">
            <div className="col-span-2">
              <label style={S.formLabelBlue}>Under Group *</label>
              <select
                style={S.formControl}
                value={group}
                onChange={(e) => {
                  const g = e.target.value
                  setGroup(g)
                  setBalType(g === 'Sundry Debtors' ? 'Dr' : 'Cr')
                }}
              >
                <option value="Sundry Creditors">Sundry Creditors (Supplier)</option>
                <option value="Sundry Debtors">Sundry Debtors (Customer)</option>
              </select>
            </div>
            <div>
              <label style={S.formLabel}>Short Code</label>
              <input
                type="text"
                style={S.formControl}
                value={shortName}
                onChange={(e) => setShortName(e.target.value)}
                placeholder="Optional"
              />
            </div>
          </div>

          <div>
            <label style={errors.name ? S.formLabelError : S.formLabelBlue}>Party / Ledger Name *</label>
            <input
              ref={nameRef}
              type="text"
              style={{ ...S.formControl, fontWeight: 600, ...(errors.name ? { borderColor: '#ef4444' } : {}) }}
              value={name}
              onChange={(e) => { setName(e.target.value); setErrors((p) => ({ ...p, name: '' })) }}
              onKeyDown={(e) => handleEnter(e, regTypeRef)}
              placeholder={group === 'Sundry Creditors' ? 'e.g. Alpha Suppliers' : 'e.g. Rahul Enterprises'}
            />
            {errors.name && <div style={S.fieldError}>{errors.name}</div>}
          </div>

          <div style={S.sectionTitleFirst}>Tax & Registration</div>
          <div className="grid grid-cols-3 gap-2">
            <div>
              <label style={S.formLabel}>Registration Type</label>
              <select
                ref={regTypeRef}
                style={S.formControl}
                value={regType}
                onChange={(e) => {
                  setRegType(e.target.value)
                  if (e.target.value === 'Unregistered') {
                    setGstin('')
                    setErrors((p) => ({ ...p, gstin: '' }))
                  }
                }}
                onKeyDown={(e) => handleEnter(e, isGstinEnabled ? gstinRef : panRef)}
              >
                <option value="Regular">Regular</option>
                <option value="Composition">Composition</option>
                <option value="Unregistered">Unregistered</option>
              </select>
            </div>
            <div>
              <label style={errors.gstin ? S.formLabelError : S.formLabel}>
                GSTIN {regType === 'Regular' ? '*' : ''}
              </label>
              <input
                ref={gstinRef}
                type="text"
                maxLength={15}
                disabled={!isGstinEnabled}
                style={{
                  ...S.formControl,
                  fontFamily: 'monospace',
                  ...(!isGstinEnabled ? S.formControlDisabled : {}),
                  ...(errors.gstin ? { borderColor: '#ef4444' } : {}),
                }}
                value={gstin}
                onChange={(e) => handleGstinChange(e.target.value)}
                onKeyDown={(e) => handleEnter(e, panRef)}
                placeholder="15-digit GSTIN"
              />
            </div>
            <div>
              <label style={S.formLabel}>PAN</label>
              <input
                ref={panRef}
                type="text"
                maxLength={10}
                style={{ ...S.formControl, fontFamily: 'monospace', textTransform: 'uppercase' }}
                value={pan}
                onChange={(e) => setPan(e.target.value.toUpperCase())}
                onKeyDown={(e) => handleEnter(e, addressRef)}
                placeholder="ABCDE1234F"
              />
            </div>
          </div>
          {errors.gstin && <div style={S.fieldError}>{errors.gstin}</div>}

          <div style={S.sectionTitle}>Address & Contact</div>
          <div>
            <label style={S.formLabel}>Address</label>
            <input
              ref={addressRef}
              type="text"
              style={S.formControl}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              onKeyDown={(e) => handleEnter(e, cityRef)}
              placeholder="Street / Shop / Industrial Area"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label style={S.formLabel}>City</label>
              <input
                ref={cityRef}
                type="text"
                style={S.formControl}
                value={city}
                onChange={(e) => setCity(e.target.value)}
                onKeyDown={(e) => handleEnter(e, stateRef)}
                placeholder="City"
              />
            </div>
            <div>
              <label style={S.formLabel}>State</label>
              <select
                ref={stateRef}
                style={S.formControl}
                value={state}
                onChange={(e) => setState(e.target.value)}
                onKeyDown={(e) => handleEnter(e, mobileRef)}
              >
                {STATE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.value ? `${opt.value} - ${opt.label}` : opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div>
              <label style={errors.mobile ? S.formLabelError : S.formLabel}>Mobile</label>
              <input
                ref={mobileRef}
                type="text"
                style={{ ...S.formControl, ...(errors.mobile ? { borderColor: '#ef4444' } : {}) }}
                value={mobile}
                onChange={(e) => { setMobile(e.target.value); setErrors((p) => ({ ...p, mobile: '' })) }}
                onKeyDown={(e) => handleEnter(e, contactRef)}
                placeholder="10-digit Mobile"
              />
              {errors.mobile && <div style={S.fieldError}>{errors.mobile}</div>}
            </div>
            <div>
              <label style={S.formLabel}>Contact Person</label>
              <input
                ref={contactRef}
                type="text"
                style={S.formControl}
                value={contactPerson}
                onChange={(e) => setContactPerson(e.target.value)}
                onKeyDown={(e) => handleEnter(e, emailRef)}
                placeholder="Contact Name"
              />
            </div>
            <div>
              <label style={errors.email ? S.formLabelError : S.formLabel}>Email</label>
              <input
                ref={emailRef}
                type="email"
                style={{ ...S.formControl, ...(errors.email ? { borderColor: '#ef4444' } : {}) }}
                value={email}
                onChange={(e) => { setEmail(e.target.value); setErrors((p) => ({ ...p, email: '' })) }}
                onKeyDown={(e) => handleEnter(e, openingBalRef)}
                placeholder="email@example.com"
              />
              {errors.email && <div style={S.fieldError}>{errors.email}</div>}
            </div>
          </div>

          <div style={S.sectionTitle}>Credit & Opening Balance</div>
          <div className="grid grid-cols-3 gap-2 items-end">
            <div>
              <label style={S.formLabel}>Opening Balance</label>
              <input
                ref={openingBalRef}
                type="number"
                step="0.01"
                style={S.formControl}
                value={openingBal}
                onChange={(e) => setOpeningBal(e.target.value)}
                onKeyDown={(e) => handleEnter(e, creditLimitRef)}
                placeholder="0.00"
              />
            </div>
            <div>
              <label style={S.formLabel}>Dr / Cr</label>
              <div className="flex items-center gap-3 h-[26px]">
                <label style={S.radioWrap}>
                  <input type="radio" checked={balType === 'Dr'} onChange={() => setBalType('Dr')} /> Dr
                </label>
                <label style={S.radioWrap}>
                  <input type="radio" checked={balType === 'Cr'} onChange={() => setBalType('Cr')} /> Cr
                </label>
              </div>
            </div>
            <div />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label style={S.formLabel}>Credit Limit (₹)</label>
              <input
                ref={creditLimitRef}
                type="number"
                style={S.formControl}
                value={creditLimit}
                onChange={(e) => setCreditLimit(e.target.value)}
                onKeyDown={(e) => handleEnter(e, creditDaysRef)}
                placeholder="0.00"
              />
            </div>
            <div>
              <label style={S.formLabel}>Credit Days</label>
              <input
                ref={creditDaysRef}
                type="number"
                style={S.formControl}
                value={creditDays}
                onChange={(e) => setCreditDays(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    handleSave()
                  }
                }}
                placeholder="e.g. 30"
              />
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-4 py-3 bg-white border-t border-gray-200 flex justify-end gap-2 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 text-xs border border-gray-300 rounded text-gray-700 hover:bg-gray-100 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="px-4 py-1.5 text-xs bg-[#005fb8] text-white font-semibold rounded hover:bg-[#004a91] disabled:opacity-60 cursor-pointer"
          >
            {saving ? 'Saving...' : 'Save & Select Party'}
          </button>
        </div>
      </div>
    </div>
  )
}

export default QuickPartyDrawer

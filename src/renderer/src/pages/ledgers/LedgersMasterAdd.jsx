import React, { useRef } from 'react'
import {
  S,
  STATE_OPTIONS,
  PARTY_GROUPS,
  BANK_GROUPS,
  BALANCE_GROUPS,
  CREDIT_GROUPS,
  NO_BALTYPE_GROUPS,
  getPlaceholder,
  validateEmail,
} from './LedgersMaster'

const LedgersMasterAdd = ({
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
  topAncestor,
  visibility,
  fieldErrors,
  setFieldErrors,
}) => {
  const [touched, setTouch] = React.useState({})
  const touch = (field) => setTouch(prev => ({ ...prev, [field]: true }))

  const [localErrors, setLocalErrors] = React.useState({})

  const validateField = (field, value) => {
    let error = ''
    if (field === 'name' && !value.trim()) error = 'Ledger Name is required.'
    if (field === 'mobile' && value && !/^[0-9]{10,}$/.test(value)) error = 'Mobile must be at least 10 digits.'
    if (field === 'email' && value && value.trim().length > 0) {
      error = validateEmail(value)
    }
    if (field === 'udyamRegNo' && value && !/^UDYAM-[A-Z]{2}-[0-9]{2}-[0-9]{7}$/.test(value)) error = 'Format: UDYAM-XX-00-0000000'
    if (field === 'accountNo' && !value.trim()) error = 'Account Number is required.'
    if (field === 'ifscCode' && !value.trim()) error = 'IFSC Code is required.'
    setLocalErrors(prev => ({ ...prev, [field]: error }))
    return error
  }

  const getError = (field) => fieldErrors?.[field] || localErrors[field] || ''

  const shortNameRef = useRef(null)
  const regTypeRef = useRef(null)
  const gstinRef = useRef(null)
  const panRef = useRef(null)
  const msmeTypeRef = useRef(null)
  const udyamRef = useRef(null)
  const msmeActivityRef = useRef(null)
  const addressRef = useRef(null)
  const cityRef = useRef(null)
  const stateRef = useRef(null)
  const mobileRef = useRef(null)
  const contactPersonRef = useRef(null)
  const emailRef = useRef(null)
  const accountNoRef = useRef(null)
  const ifscRef = useRef(null)
  const upiRef = useRef(null)
  const bankAddressRef = useRef(null)
  const bankContactRef = useRef(null)
  const bankMobileRef = useRef(null)
  const openingBalRef = useRef(null)
  const creditLimitRef = useRef(null)
  const creditDaysRef = useRef(null)

  const showPartySection   = visibility?.showPartySection ?? PARTY_GROUPS.includes(formData.group)
  const showBankSection    = visibility?.showBankSection ?? BANK_GROUPS.includes(formData.group)
  const showBalanceSection = visibility?.showBalanceSection ?? (BALANCE_GROUPS.includes(formData.group) || ['Current Liabilities', 'Current Assets', 'Bank Accounts'].includes(topAncestor))
  const showCreditLimit    = visibility?.showCreditLimit ?? CREDIT_GROUPS.includes(formData.group)
  const showBalTypeRadios  = visibility?.showBalTypeRadios ?? !NO_BALTYPE_GROUPS.includes(formData.group)
  const balanceLabel       = formData.group === 'Purchase' ? 'Opening Stock' : 'Opening Balance'

  
  // ✅ GSTIN enabled for Regular AND Composition
  const isGSTINEnabled     = formData.regType === 'Regular' || formData.regType === 'Composition'
  const isGSTINRequired    = formData.regType === 'Regular' || formData.regType === 'Composition'

  const focusNext = (nextRef) => {
    if (!nextRef?.current) return
    nextRef.current.focus()
  }

  const handleEnter = (e, nextRef) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      focusNext(nextRef)
    }
  }

  const labelStyle = (field, isBlue = false) => {
    if (getError(field)) return S.formLabelError
    if (touched[field] && !formData[field] && isBlue) return S.formLabelError
    return isBlue ? S.formLabelBlue : S.formLabel
  }

  const inputBorder = (field) => getError(field) ? { borderColor: '#ef4444' } : {}

  return (
    <>
      {/* ── Master Controls: Group + Short Code ── */}
      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '8px' }}>
        <div>
          <label style={getError('group') ? S.formLabelError : S.formLabelBlue}>
            Under Group *
          </label>
          <div ref={comboRef} style={S.comboContainer}>
            <input
              ref={comboInputRef}
              type="text"
              style={{ ...S.formControl, ...S.comboInput, ...(getError('group') ? { borderColor: '#ef4444' } : {}) }}
              placeholder="Select Group..."
              autoComplete="off"
              value={formData.groupSearch}
              onChange={e => {
                updateForm('groupSearch', e.target.value)
                updateForm('group', e.target.value)
                setComboOpen(true)
                setComboHover(-1)
                if (fieldErrors?.group) setFieldErrors(prev => ({ ...prev, group: '' }))
              }}
              onFocus={() => { setComboOpen(true); setComboHover(-1) }}
              onClick={() => setComboOpen(true)}
              onBlur={() => {
                touch('group')
                if (!formData.group) setLocalErrors(prev => ({ ...prev, group: 'Under Group is required.' }))
                else setLocalErrors(prev => ({ ...prev, group: '' }))
              }}
              onKeyDown={e => {
                if (e.key === 'ArrowDown') { e.preventDefault(); setComboHover(prev => Math.min(prev + 1, filteredComboItems.length - 1)) }
                else if (e.key === 'ArrowUp') { e.preventDefault(); setComboHover(prev => Math.max(prev - 1, 0)) }
                else if (e.key === 'Enter') {
                  if (comboHover >= 0 && comboHover < filteredComboItems.length) {
                    e.preventDefault()
                    selectGroup(filteredComboItems[comboHover].value)
                    setTimeout(() => ledgerNameRef.current?.focus(), 50)
                  } else {
                    e.preventDefault()
                    setComboOpen(false)
                    ledgerNameRef.current?.focus()
                  }
                }
                else if (e.key === 'Escape') setComboOpen(false)
                else if (e.key === 'Tab') {
                  if (comboHover >= 0 && comboHover < filteredComboItems.length) {
                    selectGroup(filteredComboItems[comboHover].value)
                  }
                  setComboOpen(false)
                }
              }}
            />
            <svg style={{ ...S.comboIcon, ...(comboOpen ? S.comboIconOpen : {}) }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
            </svg>
            {comboOpen && (
              <div style={S.comboList}>
                {filteredComboItems.length === 0 && <div style={{ ...S.comboItem, color: '#999' }}>No matches</div>}
                {filteredComboItems.map((opt, idx) => {
                  const isHL = idx === comboHover
                  return (
                    <div
                      key={opt.value}
                      style={{ ...S.comboItem, ...(isHL ? S.comboItemHover : {}) }}
                      onMouseEnter={() => setComboHover(idx)}
                      onMouseDown={e => {
                        e.preventDefault()
                        selectGroup(opt.value)
                        setTimeout(() => ledgerNameRef.current?.focus(), 50)
                      }}
                    >
                      {opt.value}
                      {opt.sub && (
                        <small style={isHL ? S.comboItemSubHover : S.comboItemSub}>
                          {` (${opt.sub})`}
                        </small>
                      )}
                    </div>
                  )
                })}
              </div>
            )}
          </div>
          {getError('group') && <div style={S.fieldError}>{getError('group')}</div>}
        </div>
        <div>
          <label style={S.formLabel}>Short Code</label>
          <input
            ref={shortNameRef}
            type="text"
            style={S.formControl}
            placeholder="Optional"
            maxLength={20}
            value={formData.shortName}
            onChange={e => updateForm('shortName', e.target.value)}
            onKeyDown={e => handleEnter(e, ledgerNameRef)}
          />
        </div>
      </div>

      {/* ── Ledger Name ── */}
      <div>
        <label style={labelStyle('name', true)}>Ledger Name *</label>
        <input
          ref={ledgerNameRef}
          type="text"
          style={{ ...S.formControl, fontWeight: 600, ...inputBorder('name') }}
          placeholder={getPlaceholder(formData.group)}
          autoComplete="off"
          value={formData.name}
          onChange={e => {
            updateForm('name', e.target.value)
            if (getError('name')) setLocalErrors(prev => ({ ...prev, name: '' }))
          }}
          onBlur={() => { touch('name'); validateField('name', formData.name) }}
          onKeyDown={e => {
            if (e.key === 'Enter') {
              e.preventDefault()
              if (showPartySection) regTypeRef.current?.focus()
              else if (showBankSection) accountNoRef.current?.focus()
              else if (showBalanceSection) openingBalRef.current?.focus()
            }
          }}
        />
        {getError('name') && <div style={S.fieldError}>{getError('name')}</div>}
      </div>

      {/* ── Party Section ── */}
      {showPartySection && (
        <div>
          <div style={S.sectionTitleFirst}>Tax & Registration</div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '8px' }}>
            {/* Reg. Type */}
            <div>
              <label style={S.formLabel}>Reg. Type <span style={{ color: '#dc2626' }}>*</span></label>
              <select
                ref={regTypeRef}
                style={S.formControl}
                value={formData.regType}
                onChange={e => handleRegTypeChange(e.target.value)}
                onKeyDown={e => handleEnter(e, gstinRef)}
              >
                <option value="Regular">Regular</option>
                <option value="Composition">Composition</option>
                <option value="Consumer">Consumer</option>
                <option value="Unregistered">Unregistered</option>
              </select>
            </div>

            {/* GSTIN */}
            <div>
              <label style={gstError ? S.formLabelError : S.formLabel}>
                GSTIN {isGSTINRequired && <span style={{ color: '#dc2626' }}>*</span>}
              </label>
              <input
                ref={gstinRef}
                type="text"
                style={{
                  ...S.formControl,
                  textTransform: 'uppercase',
                  ...(!isGSTINEnabled ? S.formControlDisabled : {}),
                  ...(gstError ? { borderColor: '#ef4444' } : {}),
                }}
                placeholder={
                  isGSTINRequired
                    ? '15 Alphanumeric (Required)'
                    : formData.regType === 'Composition'
                      ? '15 Alphanumeric (Optional for Composition)'
                      : 'Not Applicable (Unregistered/Consumer)'
                }
                maxLength={15}
                value={formData.gstin}
                disabled={!isGSTINEnabled}
                onChange={e => {
                  handleGSTINInput(e.target.value)
                  if (gstError) setGstError('')
                }}
                onBlur={validateGSTIN}
                onKeyDown={e => handleEnter(e, panRef)}
              />
            </div>

            {/* PAN */}
            <div>
              <label style={S.formLabel}>PAN No.</label>
              <input
                ref={panRef}
                type="text"
                style={{ ...S.formControl, textTransform: 'uppercase' }}
                placeholder="10 Alphanumeric"
                maxLength={10}
                value={formData.pan}
                onChange={e => updateForm('pan', e.target.value.toUpperCase())}
                onKeyDown={e => handleEnter(e, msmeTypeRef)}
              />
            </div>
          </div>

          {/* GSTIN error */}
          {gstError && (
            <div style={{ color: '#ef4444', fontSize: '10px', marginTop: '4px', fontWeight: 500, lineHeight: '1.2' }}>
              {gstError}
            </div>
          )}

          {/* MSME Details */}
          <div style={S.sectionTitle}>MSME Details</div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '8px' }}>
            <div>
              <label style={labelStyle('msmeType')}>Enterprise Type</label>
              <select
                ref={msmeTypeRef}
                style={{ ...S.formControl, ...inputBorder('msmeType') }}
                value={formData.msmeType}
                onChange={e => updateForm('msmeType', e.target.value)}
                onKeyDown={e => handleEnter(e, udyamRef)}
              >
                <option value="">-- Select --</option>
                <option value="Micro">Micro</option>
                <option value="Small">Small</option>
                <option value="Medium">Medium</option>
                <option value="Large">Large</option>
              </select>
              {getError('msmeType') && <div style={S.fieldError}>{getError('msmeType')}</div>}
            </div>
            <div>
              <label style={labelStyle('udyamRegNo')}>Udyam Reg. No.</label>
              <input
                ref={udyamRef}
                type="text"
                style={{ ...S.formControl, textTransform: 'uppercase', ...inputBorder('udyamRegNo') }}
                placeholder="UDYAM-XX-00-0000000"
                maxLength={19}
                value={formData.udyamRegNo}
                onChange={e => updateForm('udyamRegNo', e.target.value.toUpperCase())}
                onBlur={() => { touch('udyamRegNo'); validateField('udyamRegNo', formData.udyamRegNo) }}
                onKeyDown={e => handleEnter(e, msmeActivityRef)}
              />
              {getError('udyamRegNo') && <div style={S.fieldError}>{getError('udyamRegNo')}</div>}
            </div>
            <div>
              <label style={S.formLabel}>Major Activity</label>
              <input
                ref={msmeActivityRef}
                type="text"
                style={S.formControl}
                placeholder="Mfg / Services / Trading"
                value={formData.msmeActivity}
                onChange={e => updateForm('msmeActivity', e.target.value)}
                onKeyDown={e => handleEnter(e, addressRef)}
              />
            </div>
          </div>

          {/* Party & Contact Details */}
          <div style={S.sectionTitle}>Party & Contact Details</div>
          <div>
            <textarea
              ref={addressRef}
              style={{ ...S.formControl, resize: 'vertical', minHeight: '26px' }}
              placeholder="Street Address"
              rows={3}
              value={formData.address}
              onChange={e => updateForm('address', e.target.value)}
              onKeyDown={e => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault()
                  cityRef.current?.focus()
                }
              }}
            />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '8px', marginTop: '8px' }}>
            <input
              ref={cityRef}
              type="text"
              style={S.formControl}
              placeholder="City"
              value={formData.city}
              onChange={e => updateForm('city', e.target.value)}
              onKeyDown={e => handleEnter(e, stateRef)}
            />
            <select
              ref={stateRef}
              style={S.formControl}
              value={formData.state}
              onChange={e => handleStateChange(e.target.value)}
              onKeyDown={e => handleEnter(e, mobileRef)}
            >
              {STATE_OPTIONS.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
            </select>
            <input
              ref={mobileRef}
              type="text"
              style={{ ...S.formControl, ...inputBorder('mobile') }}
              placeholder="Mobile No."
              value={formData.mobile}
              onChange={e => {
                updateForm('mobile', e.target.value)
                if (localErrors.mobile) setLocalErrors(prev => ({ ...prev, mobile: '' }))
              }}
              onBlur={() => { touch('mobile'); validateField('mobile', formData.mobile) }}
              onKeyDown={e => handleEnter(e, contactPersonRef)}
            />
          </div>
          {getError('mobile') && <div style={{ ...S.fieldError, marginTop: '2px' }}>{getError('mobile')}</div>}

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginTop: '8px' }}>
            <input
              ref={contactPersonRef}
              type="text"
              style={S.formControl}
              placeholder="Contact Person"
              value={formData.contactPerson}
              onChange={e => updateForm('contactPerson', e.target.value)}
              onKeyDown={e => handleEnter(e, emailRef)}
            />
            <div>
              <input
                ref={emailRef}
                type="text"
                style={{ ...S.formControl, ...inputBorder('email') }}
                placeholder="Email Address"
                value={formData.email}
                onChange={e => {
                  const cleaned = e.target.value.replace(/\s/g, '').toLowerCase()
                  updateForm('email', cleaned)
                  if (getError('email')) {
                    setLocalErrors(prev => ({ ...prev, email: '' }))
                    if (fieldErrors?.email) setFieldErrors(prev => ({ ...prev, email: '' }))
                  }
                }}
                onBlur={() => {
                  touch('email')
                  const trimmed = (formData.email || '').trim().toLowerCase()
                  updateForm('email', trimmed)
                  validateField('email', trimmed)
                }}
                onKeyDown={e => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    if (showBalanceSection) openingBalRef.current?.focus()
                  }
                }}
              />
              {getError('email') && <div style={S.fieldError}>{getError('email')}</div>}
            </div>
          </div>
        </div>
      )}

      {/* ── Bank Section ── */}
      {showBankSection && (
        <div>
          <div style={S.sectionTitleFirst}>Bank & Contact Details</div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '8px' }}>
            <div>
              <label style={labelStyle('accountNo', true)}>Account No. <span style={{ color: '#dc2626' }}>*</span></label>
              <input
                ref={accountNoRef}
                type="text"
                style={{ ...S.formControl, ...inputBorder('accountNo') }}
                placeholder="A/c Number"
                value={formData.accountNo}
                onChange={e => {
                  updateForm('accountNo', e.target.value)
                  if (localErrors.accountNo) setLocalErrors(prev => ({ ...prev, accountNo: '' }))
                }}
                onBlur={() => { touch('accountNo'); validateField('accountNo', formData.accountNo) }}
                onKeyDown={e => handleEnter(e, ifscRef)}
              />
              {getError('accountNo') && <div style={S.fieldError}>{getError('accountNo')}</div>}
            </div>
            <div>
              <label style={labelStyle('ifscCode', true)}>IFSC Code <span style={{ color: '#dc2626' }}>*</span></label>
              <input
                ref={ifscRef}
                type="text"
                style={{ ...S.formControl, textTransform: 'uppercase', ...inputBorder('ifscCode') }}
                placeholder="IFSC"
                value={formData.ifscCode}
                onChange={e => {
                  updateForm('ifscCode', e.target.value.toUpperCase())
                  if (localErrors.ifscCode) setLocalErrors(prev => ({ ...prev, ifscCode: '' }))
                }}
                onBlur={() => { touch('ifscCode'); validateField('ifscCode', formData.ifscCode) }}
                onKeyDown={e => handleEnter(e, upiRef)}
              />
              {getError('ifscCode') && <div style={S.fieldError}>{getError('ifscCode')}</div>}
            </div>
            <div>
              <label style={S.formLabel}>UPI ID</label>
              <input
                ref={upiRef}
                type="text"
                style={S.formControl}
                placeholder="Optional"
                value={formData.upiCode}
                onChange={e => updateForm('upiCode', e.target.value)}
                onKeyDown={e => handleEnter(e, bankAddressRef)}
              />
            </div>
          </div>
          <div style={{ marginTop: '8px' }}>
            <textarea
              ref={bankAddressRef}
              style={{ ...S.formControl, resize: 'vertical', minHeight: '26px' }}
              placeholder="Branch Address"
              rows={3}
              value={formData.bankAddress}
              onChange={e => updateForm('bankAddress', e.target.value)}
              onKeyDown={e => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault()
                  bankContactRef.current?.focus()
                }
              }}
            />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginTop: '8px' }}>
            <input
              ref={bankContactRef}
              type="text"
              style={S.formControl}
              placeholder="Contact Person"
              value={formData.bankContact}
              onChange={e => updateForm('bankContact', e.target.value)}
              onKeyDown={e => handleEnter(e, bankMobileRef)}
            />
            <input
              ref={bankMobileRef}
              type="text"
              style={S.formControl}
              placeholder="Mobile No."
              value={formData.bankMobile}
              onChange={e => updateForm('bankMobile', e.target.value)}
              onKeyDown={e => {
                if (e.key === 'Enter') {
                  e.preventDefault()
                  if (showBalanceSection) openingBalRef.current?.focus()
                }
              }}
            />
          </div>
        </div>
      )}

      {/* ── Balance Section ── */}
      {showBalanceSection && (
        <div>
          <div style={S.sectionTitle}>Financials</div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(12, 1fr)', gap: '8px', alignItems: 'end' }}>
            <div style={{ gridColumn: 'span 4' }}>
              <label style={S.formLabel}>{balanceLabel}</label>
              <input
                ref={openingBalRef}
                type="number"
                style={S.formControl}
                placeholder="0.00"
                step="0.01"
                min="0"
                value={formData.openingBal}
                onChange={e => { if (e.target.value < 0) return; updateForm('openingBal', e.target.value) }}
                onKeyDown={e => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    if (showCreditLimit) creditLimitRef.current?.focus()
                  }
                }}
              />
            </div>
            {showBalTypeRadios && (
              <div style={{ gridColumn: 'span 2', display: 'flex', alignItems: 'center', height: '26px' }}>
                <label style={S.radioWrap}>
                  <input
                    type="radio"
                    name="BalType"
                    value="Dr"
                    checked={formData.balType === 'Dr'}
                    onChange={() => updateForm('balType', 'Dr')}
                    style={{ margin: 0, cursor: 'pointer', accentColor: '#005fb8' }}
                  />
                  Dr
                </label>
                <label style={S.radioWrap}>
                  <input
                    type="radio"
                    name="BalType"
                    value="Cr"
                    checked={formData.balType === 'Cr'}
                    onChange={() => updateForm('balType', 'Cr')}
                    style={{ margin: 0, cursor: 'pointer', accentColor: '#005fb8' }}
                  />
                  Cr
                </label>
              </div>
            )}
            {showCreditLimit && (
              <>
                <div style={{ gridColumn: 'span 3' }}>
                  <label style={S.formLabel}>Credit Limit</label>
                  <input
                    ref={creditLimitRef}
                    type="number"
                    style={S.formControl}
                    placeholder="0.00 (No Limit)"
                    step="0.01"
                    min="0"
                    value={formData.creditLimit}
                    onChange={e => updateForm('creditLimit', e.target.value)}
                    onKeyDown={e => handleEnter(e, creditDaysRef)}
                  />
                </div>
                <div style={{ gridColumn: 'span 3' }}>
                  <label style={S.formLabel}>Credit Days</label>
                  <input
                    ref={creditDaysRef}
                    type="number"
                    style={S.formControl}
                    placeholder="Days"
                    step="1"
                    min="0"
                    value={formData.creditDays}
                    onChange={e => updateForm('creditDays', e.target.value)}
                  />
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </>
  )
}

export default LedgersMasterAdd

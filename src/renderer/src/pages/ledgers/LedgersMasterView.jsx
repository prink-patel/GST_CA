import React from 'react'
import {
  S,
  STATE_OPTIONS,
  PARTY_GROUPS,
  BANK_GROUPS,
  BALANCE_GROUPS,
  CREDIT_GROUPS,
  NO_BALTYPE_GROUPS,
  getPlaceholder,
} from './LedgersMaster'

const LedgersMasterView = ({
  formData,
  topAncestor,
}) => {
  const isFormDisabled = true

  const showPartySection   = PARTY_GROUPS.includes(formData.group) || ['Current Liabilities', 'Current Assets'].includes(topAncestor)
  const showBankSection    = BANK_GROUPS.includes(formData.group) || topAncestor === 'Bank Accounts'
  const showBalanceSection = BALANCE_GROUPS.includes(formData.group) || ['Current Liabilities', 'Current Assets', 'Bank Accounts'].includes(topAncestor)
  const showCreditLimit    = CREDIT_GROUPS.includes(formData.group) || ['Current Liabilities', 'Current Assets'].includes(topAncestor)
  const showBalTypeRadios  = !NO_BALTYPE_GROUPS.includes(formData.group)
  const balanceLabel       = formData.group === 'Purchase' ? 'Opening Stock' : 'Opening Balance'

  return (
    <>
      {/* ── Master Controls: Group + Short Code ── */}
      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '8px' }}>
        <div>
          <label style={S.formLabelBlue}>Under Group</label>
          <input type="text" style={{ ...S.formControl, ...S.formControlDisabled }} value={formData.group} disabled readOnly />
        </div>
        <div>
          <label style={S.formLabel}>Short Code</label>
          <input type="text" style={{ ...S.formControl, ...S.formControlDisabled }} value={formData.shortName || '—'} disabled readOnly />
        </div>
      </div>

      {/* ── Ledger Name ── */}
      <div>
        <label style={S.formLabelBlue}>Ledger Name</label>
        <input type="text" style={{ ...S.formControl, ...S.formControlDisabled, fontWeight: 600 }} value={formData.name} disabled readOnly />
      </div>

      {/* ── Party Section ── */}
      {showPartySection && (
        <div>
          <div style={S.sectionTitleFirst}>Tax & Registration</div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '8px' }}>
            <div>
              <label style={S.formLabel}>Reg. Type</label>
              <input type="text" style={{ ...S.formControl, ...S.formControlDisabled }} value={formData.regType} disabled readOnly />
            </div>
            <div>
              <label style={S.formLabel}>GSTIN</label>
              <input type="text" style={{ ...S.formControl, ...S.formControlDisabled }} value={formData.gstin || '—'} disabled readOnly />
            </div>
            <div>
              <label style={S.formLabel}>PAN No.</label>
              <input type="text" style={{ ...S.formControl, ...S.formControlDisabled }} value={formData.pan || '—'} disabled readOnly />
            </div>
          </div>

          <div style={S.sectionTitle}>MSME Details</div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '8px' }}>
            <div>
              <label style={S.formLabel}>Enterprise Type</label>
              <input type="text" style={{ ...S.formControl, ...S.formControlDisabled }} value={formData.msmeType || '—'} disabled readOnly />
            </div>
            <div>
              <label style={S.formLabel}>Udyam Reg. No.</label>
              <input type="text" style={{ ...S.formControl, ...S.formControlDisabled }} value={formData.udyamRegNo || '—'} disabled readOnly />
            </div>
            <div>
              <label style={S.formLabel}>Major Activity</label>
              <input type="text" style={{ ...S.formControl, ...S.formControlDisabled }} value={formData.msmeActivity || '—'} disabled readOnly />
            </div>
          </div>

          <div style={S.sectionTitle}>Party & Contact Details</div>
          <div>
            <textarea style={{ ...S.formControl, ...S.formControlDisabled, resize: 'none', minHeight: '26px' }} rows={3} value={formData.address || '—'} disabled readOnly />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '8px', marginTop: '8px' }}>
            <input type="text" style={{ ...S.formControl, ...S.formControlDisabled }} value={formData.city || '—'} disabled readOnly />
            <input type="text" style={{ ...S.formControl, ...S.formControlDisabled }} value={STATE_OPTIONS.find(s => s.value === formData.state)?.label || formData.state || '—'} disabled readOnly />
            <input type="text" style={{ ...S.formControl, ...S.formControlDisabled }} value={formData.mobile || '—'} disabled readOnly />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginTop: '8px' }}>
            <input type="text" style={{ ...S.formControl, ...S.formControlDisabled }} value={formData.contactPerson || '—'} disabled readOnly />
            <input type="text" style={{ ...S.formControl, ...S.formControlDisabled }} value={formData.email || '—'} disabled readOnly />
          </div>
        </div>
      )}

      {/* ── Bank Section ── */}
      {showBankSection && (
        <div>
          <div style={S.sectionTitleFirst}>Bank & Contact Details</div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '8px' }}>
            <div>
              <label style={S.formLabel}>Account No.</label>
              <input type="text" style={{ ...S.formControl, ...S.formControlDisabled }} value={formData.accountNo || '—'} disabled readOnly />
            </div>
            <div>
              <label style={S.formLabel}>IFSC Code</label>
              <input type="text" style={{ ...S.formControl, ...S.formControlDisabled }} value={formData.ifscCode || '—'} disabled readOnly />
            </div>
            <div>
              <label style={S.formLabel}>UPI ID</label>
              <input type="text" style={{ ...S.formControl, ...S.formControlDisabled }} value={formData.upiCode || '—'} disabled readOnly />
            </div>
          </div>
          <div style={{ marginTop: '8px' }}>
            <textarea style={{ ...S.formControl, ...S.formControlDisabled, resize: 'none', minHeight: '26px' }} rows={3} value={formData.bankAddress || '—'} disabled readOnly />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginTop: '8px' }}>
            <input type="text" style={{ ...S.formControl, ...S.formControlDisabled }} value={formData.bankContact || '—'} disabled readOnly />
            <input type="text" style={{ ...S.formControl, ...S.formControlDisabled }} value={formData.bankMobile || '—'} disabled readOnly />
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
              <input type="text" style={{ ...S.formControl, ...S.formControlDisabled }} value={formData.openingBal || '0.00'} disabled readOnly />
            </div>
            {showBalTypeRadios && (
              <div style={{ gridColumn: 'span 2', display: 'flex', alignItems: 'center', height: '26px' }}>
                <label style={S.radioWrap}>
                  <input type="radio" name="BalTypeView" value="Dr" checked={formData.balType === 'Dr'} disabled readOnly onChange={() => {}} style={{ margin: 0, accentColor: '#005fb8' }} />
                  Dr
                </label>
                <label style={S.radioWrap}>
                  <input type="radio" name="BalTypeView" value="Cr" checked={formData.balType === 'Cr'} disabled readOnly onChange={() => {}} style={{ margin: 0, accentColor: '#005fb8' }} />
                  Cr
                </label>
              </div>
            )}
            {showCreditLimit && (
              <>
                <div style={{ gridColumn: 'span 3' }}>
                  <label style={S.formLabel}>Credit Limit</label>
                  <input type="text" style={{ ...S.formControl, ...S.formControlDisabled }} value={formData.creditLimit || '—'} disabled readOnly />
                </div>
                <div style={{ gridColumn: 'span 3' }}>
                  <label style={S.formLabel}>Credit Days</label>
                  <input type="text" style={{ ...S.formControl, ...S.formControlDisabled }} value={formData.creditDays || '—'} disabled readOnly />
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </>
  )
}

export default LedgersMasterView

import React from 'react'
import { S, formatCurrency } from './LedgersMaster'

const LedgersMasterDelete = ({ formData }) => {
  return (
    <>
      {/* ── Warning Banner ── */}
      <div style={{ margin: '4px 0 8px 0', padding: '10px 14px', background: '#fef2f2', border: '1px solid #fecaca', borderRadius: '4px', display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
        <svg style={{ width: 18, height: 18, color: '#dc2626', flexShrink: 0, marginTop: '1px' }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
        </svg>
        <div>
          <p style={{ fontSize: '13px', fontWeight: 600, color: '#b91c1c', margin: '0 0 2px 0' }}>Delete Ledger</p>
          <p style={{ fontSize: '12px', color: '#dc2626', margin: 0 }}>This ledger will be moved to the deleted list. You can restore it later from deleted records.</p>
        </div>
      </div>

      {/* ── Ledger Details (Read Only) ── */}
      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '8px' }}>
        <div>
          <label style={S.formLabel}>Ledger Name</label>
          <input type="text" style={{ ...S.formControl, ...S.formControlDisabled, fontWeight: 600 }} value={formData.name} disabled readOnly />
        </div>
        <div>
          <label style={S.formLabel}>Short Code</label>
          <input type="text" style={{ ...S.formControl, ...S.formControlDisabled }} value={formData.shortName || '—'} disabled readOnly />
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '8px' }}>
        <div>
          <label style={S.formLabel}>Under Group</label>
          <input type="text" style={{ ...S.formControl, ...S.formControlDisabled }} value={formData.group} disabled readOnly />
        </div>
        <div>
          <label style={S.formLabel}>Status</label>
          <input type="text" style={{ ...S.formControl, ...S.formControlDisabled }} value={formData.isActive ? 'Active' : 'Disabled'} disabled readOnly />
        </div>
      </div>

      {formData.openingBal && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
          <div>
            <label style={S.formLabel}>Opening Balance</label>
            <input type="text" style={{ ...S.formControl, ...S.formControlDisabled }} value={formatCurrency(formData.openingBal) + (formData.balType ? ' ' + formData.balType : '')} disabled readOnly />
          </div>
        </div>
      )}

      {formData.gstin && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
          <div>
            <label style={S.formLabel}>GSTIN</label>
            <input type="text" style={{ ...S.formControl, ...S.formControlDisabled }} value={formData.gstin} disabled readOnly />
          </div>
          <div>
            <label style={S.formLabel}>PAN</label>
            <input type="text" style={{ ...S.formControl, ...S.formControlDisabled }} value={formData.pan || '—'} disabled readOnly />
          </div>
        </div>
      )}

      {formData.mobile && (
        <div>
          <label style={S.formLabel}>Mobile</label>
          <input type="text" style={{ ...S.formControl, ...S.formControlDisabled }} value={formData.mobile} disabled readOnly />
        </div>
      )}
    </>
  )
}

export default LedgersMasterDelete

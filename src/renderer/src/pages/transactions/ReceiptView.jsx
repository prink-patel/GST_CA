// import React from 'react';

// const accent = '#059669';
// const fmt = (num) => '₹ ' + num.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

// const inputStyle = { width: '100%', border: '1px solid #ddd', borderRadius: 3, padding: '4px 8px', fontSize: 13, outline: 'none', backgroundColor: '#f5f5f5', color: '#888', height: 26, userSelect: 'text' };
// const labelStyle = { display: 'block', fontSize: 11, color: '#555', marginBottom: 2, fontWeight: 600 };

// export default function ReceiptView({ receipt, onClose }) {
//   const getStatusBadge = (status) => {
//     const map = {
//       Overdue: { bg: '#fef2f2', color: '#b91c1c', border: '#fecaca' },
//       'Partially Received': { bg: '#f0fdf4', color: accent, border: '#bbf7d0' },
//       Advance: { bg: '#faf5ff', color: '#7c3aed', border: '#ddd6fe' },
//       Deleted: { bg: '#fef2f2', color: '#b91c1c', border: '#fecaca' },
//     };
//     const s = map[status] || map['Overdue'];
//     return (
//       <span style={{ padding: '4px 12px', background: s.bg, color: s.color, border: `1px solid ${s.border}`, borderRadius: 999, fontSize: 12, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
//         {status === 'Advance' ? 'Advance / Unallocated' : status}
//         {status === 'Overdue' && receipt.overdueDays ? ` ${receipt.overdueDays} - ${receipt.overdueUnit}` : ''}
//       </span>
//     );
//   };

//   return (
//     <div style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', background: '#f0f2f5', zIndex: 30, display: 'flex', flexDirection: 'column', fontFamily: 'system-ui,-apple-system,"Segoe UI",Roboto,Helvetica,Arial,sans-serif' }}>
//       {/* Header */}
//       <div style={{ padding: '8px 16px', background: '#fff', borderBottom: '1px solid #d1d1d1', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0, boxShadow: '0 1px 3px rgba(0,0,0,0.08)' }}>
//         <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
//           <span style={{ fontSize: 17, fontWeight: 700, color: accent }}>View Receipt</span>
//           <div style={{ height: 20, width: 1, background: '#d1d1d1' }} />
//           <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: '#f3f3f3', padding: '4px 12px', borderRadius: 4, border: '1px solid #e5e7eb' }}>
//             <span style={{ fontSize: 11, fontWeight: 700, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Read-Only Mode</span>
//           </div>
//         </div>
//         <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
//           <span style={{ fontSize: 11, fontWeight: 700, color: accent, textTransform: 'uppercase', letterSpacing: '0.05em' }}>VOUCHER NO</span>
//           <input type="text" value={receipt.voucherNo} readOnly style={{ ...inputStyle, width: 128, textAlign: 'center', fontSize: 14, fontFamily: 'monospace', fontWeight: 800, background: '#f0fdf4', color: '#065f46', border: `1px solid ${accent}` }} />
//         </div>
//       </div>

//       {/* Body */}
//       <div style={{ flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
//         {/* Top Form */}
//         <div style={{ background: '#fff', padding: 12, borderBottom: '1px solid #e5e7eb', flexShrink: 0, display: 'flex', gap: 16 }}>
//           <div style={{ width: '20%' }}>
//             <label style={{ ...labelStyle, color: accent }}>Receipt Against</label>
//             <input type="text" value="Sales Invoices" readOnly style={inputStyle} />
//           </div>
//           <div style={{ width: '30%' }}>
//             <label style={{ ...labelStyle, color: accent }}>Customer / Ledger Account</label>
//             <input type="text" value={receipt.party} readOnly style={{ ...inputStyle, fontWeight: 500 }} />
//           </div>
//           <div style={{ width: '12%' }}>
//             <label style={{ ...labelStyle, color: accent }}>Receipt Date</label>
//             <input type="text" value={receipt.date} readOnly style={inputStyle} />
//           </div>
//           <div style={{ width: '38%', display: 'flex', flexDirection: 'column' }}>
//             <label style={labelStyle}>Master Remark</label>
//             <textarea readOnly value="View mode — remark not stored in prototype." style={{ ...inputStyle, height: '100%', minHeight: 50, resize: 'vertical' }} />
//           </div>
//         </div>

//         {/* Summary */}
//         <div style={{ flex: 1, overflowY: 'auto', background: '#f3f4f6', padding: 12, display: 'flex', flexDirection: 'column', gap: 16 }}>
//           {/* Summary Card */}
//           <div style={{ background: '#fff', border: '1px solid #d1d5db', borderRadius: 4, boxShadow: '0 1px 3px rgba(0,0,0,0.08)', overflow: 'hidden' }}>
//             <div style={{ background: '#f0f2f5', padding: '6px 12px', borderBottom: '1px solid #d1d5db', display: 'flex', alignItems: 'center', gap: 8 }}>
//               <svg width="16" height="16" style={{ color: accent }} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" /></svg>
//               <span style={{ fontWeight: 600, fontSize: 13, color: '#1f2937' }}>Receipt Summary</span>
//             </div>
//             <div style={{ padding: 16, display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16 }}>
//               {[
//                 { label: 'Voucher No.', value: receipt.voucherNo, mono: true, color: '#065f46' },
//                 { label: 'Customer', value: receipt.party, color: accent },
//                 { label: 'Date', value: receipt.date },
//                 { label: 'Status', isBadge: true },
//               ].map((item) => (
//                 <div key={item.label} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
//                   <span style={{ fontSize: 11, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{item.label}</span>
//                   {item.isBadge ? getStatusBadge(receipt.paymentStatus) : (
//                     <span style={{ fontSize: item.mono ? 15 : 14, fontWeight: item.mono ? 700 : 600, color: item.color || '#1f2937', fontFamily: item.mono ? 'monospace' : 'inherit' }}>{item.value}</span>
//                   )}
//                 </div>
//               ))}
//             </div>
//             <div style={{ borderTop: '1px solid #f0f0f0', padding: 16, display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16 }}>
//               <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
//                 <span style={{ fontSize: 11, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Bill Amount</span>
//                 <span style={{ fontSize: 18, fontWeight: 800, color: '#1f2937' }}>{fmt(receipt.billAmt)}</span>
//               </div>
//               <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
//                 <span style={{ fontSize: 11, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Received / Adjusted</span>
//                 <span style={{ fontSize: 18, fontWeight: 800, color: '#047857' }}>{fmt(receipt.receivedAmt)}</span>
//               </div>
//               <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
//                 <span style={{ fontSize: 11, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Balance Due</span>
//                 <span style={{ fontSize: 18, fontWeight: 800, color: receipt.billAmt - receipt.receivedAmt > 0 ? '#dc2626' : '#047857' }}>{fmt(Math.max(0, receipt.billAmt - receipt.receivedAmt))}</span>
//               </div>
//             </div>
//           </div>

//           {/* Receipt modes */}
//           <div style={{ background: '#fff', border: '1px solid #d1d5db', borderRadius: 4, boxShadow: '0 1px 3px rgba(0,0,0,0.08)', overflow: 'hidden' }}>
//             <div style={{ background: '#f0f2f5', padding: '6px 12px', borderBottom: '1px solid #d1d5db', display: 'flex', alignItems: 'center', gap: 8 }}>
//               <svg width="16" height="16" style={{ color: '#005fb8' }} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
//               <span style={{ fontWeight: 600, fontSize: 13, color: '#1f2937' }}>Receipt Modes</span>
//             </div>
//             <div style={{ overflowX: 'auto' }}>
//               <table style={{ width: '100%', borderCollapse: 'collapse' }}>
//                 <thead>
//                   <tr>
//                     {['#', 'Receipt Mode', 'Amount', 'Ref No.', 'Inst Date', 'Bank / Card Description'].map((h, i) => (
//                       <th key={h} style={{ background: i === 2 ? '#eff6ff' : '#f0f0f0', color: i === 2 ? '#1e40af' : '#333', fontSize: 12, fontWeight: 600, textAlign: i === 0 ? 'center' : i === 2 ? 'right' : 'left', padding: '6px 10px', borderBottom: '1px solid #d1d1d1', borderRight: '1px solid #d1d1d1' }}>{h}</th>
//                     ))}
//                   </tr>
//                 </thead>
//                 <tbody>
//                   <tr>
//                     <td style={{ padding: '4px 10px', textAlign: 'center', fontSize: 11, fontWeight: 700, color: '#6b7280', borderRight: '1px solid #eee', borderBottom: '1px solid #eee' }}>1</td>
//                     <td style={{ padding: '4px 10px', fontSize: 13, color: '#005fb8', fontWeight: 500, borderRight: '1px solid #eee', borderBottom: '1px solid #eee' }}>Bank Transfer</td>
//                     <td style={{ padding: '4px 10px', fontSize: 13, textAlign: 'right', fontWeight: 700, color: '#1e40af', borderRight: '1px solid #eee', borderBottom: '1px solid #eee' }}>{fmt(receipt.receivedAmt)}</td>
//                     <td style={{ padding: '4px 10px', fontSize: 13, color: '#6b7280', borderRight: '1px solid #eee', borderBottom: '1px solid #eee' }}>—</td>
//                     <td style={{ padding: '4px 10px', fontSize: 13, color: '#6b7280', borderRight: '1px solid #eee', borderBottom: '1px solid #eee' }}>{receipt.date}</td>
//                     <td style={{ padding: '4px 10px', fontSize: 13, color: '#6b7280', borderRight: '1px solid #eee', borderBottom: '1px solid #eee' }}>—</td>
//                   </tr>
//                 </tbody>
//               </table>
//             </div>
//           </div>
//         </div>

//         {/* Footer */}
//         <div style={{ background: '#fff', borderTop: '1px solid #d1d1d1', flexShrink: 0, display: 'flex', justifyContent: 'flex-end', alignItems: 'center', padding: '0 16px', height: 52 }}>
//           <button onClick={onClose} style={{ padding: '4px 24px', fontSize: 12, borderRadius: 3, cursor: 'pointer', fontWeight: 600, height: 32, border: '1px solid #ccc', backgroundColor: '#fff', color: '#4b5563' }}
//             onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#f0f0f0')}
//             onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = '#fff')}
//           >Close</button>
//         </div>
//       </div>
//     </div>
//   );
// }



// src/renderer/src/pages/transactions/ReceiptView.jsx

import React from 'react'
import ReceiptAdd from './ReceiptAdd'

const ReceiptView = ({ record, onClose }) => {
  return (
    <ReceiptAdd
      initialData={record}
      onClose={onClose}
      onSave={null}
      readOnly={true}
    />
  )
}

export default ReceiptView
// import React, { useEffect } from 'react';

// const fmt = (num) =>
//   '₹ ' + num.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

// export default function PaymentDelete({ voucher, onConfirm, onCancel, permanent }) {
//   useEffect(() => {
//     const handler = (e) => {
//       if (e.key === 'Escape') onCancel();
//       if (e.key === 'Enter') onConfirm();
//     };
//     window.addEventListener('keydown', handler);
//     return () => window.removeEventListener('keydown', handler);
//   }, []);

//   return (
//     <div
//       style={{
//         position: 'fixed',
//         top: 0,
//         left: 0,
//         width: '100%',
//         height: '100%',
//         background: 'rgba(0,0,0,0.4)',
//         backdropFilter: 'blur(2px)',
//         zIndex: 50,
//         display: 'flex',
//         alignItems: 'center',
//         justifyContent: 'center',
//         fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
//       }}
//       onClick={(e) => { if (e.target === e.currentTarget) onCancel(); }}
//     >
//       <div style={{ background: '#fff', borderRadius: 6, boxShadow: '0 20px 60px rgba(0,0,0,0.3)', width: 420, overflow: 'hidden', animation: 'fadeInScale 0.15s ease-out' }}>
//         {/* Header */}
//         <div style={{ padding: '14px 16px', background: permanent ? '#fef2f2' : '#fff7ed', borderBottom: `1px solid ${permanent ? '#fecaca' : '#fed7aa'}`, display: 'flex', alignItems: 'center', gap: 10 }}>
//           <div style={{ width: 32, height: 32, borderRadius: '50%', background: permanent ? '#fee2e2' : '#ffedd5', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
//             <svg style={{ width: 18, height: 18, color: permanent ? '#dc2626' : '#ea580c' }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
//               <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={permanent ? "M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" : "M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"} />
//             </svg>
//           </div>
//           <div>
//             <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: permanent ? '#dc2626' : '#ea580c' }}>
//               {permanent ? 'Permanent Delete' : 'Delete Voucher'}
//             </h3>
//             <p style={{ margin: 0, fontSize: 11, color: '#9ca3af', marginTop: 2 }}>
//               {permanent ? 'This action cannot be undone' : 'Voucher will be moved to deleted records'}
//             </p>
//           </div>
//         </div>

//         {/* Body */}
//         <div style={{ padding: 16 }}>
//           <p style={{ margin: '0 0 12px 0', fontSize: 13, color: '#374151' }}>
//             {permanent
//               ? 'Warning: You are about to permanently delete this voucher. All associated data will be lost forever.'
//               : 'Are you sure you want to delete this voucher? You can restore it later from the Deleted Vouchers view.'}
//           </p>

//           {/* Voucher Info Card */}
//           {voucher && (
//             <div style={{ background: '#f9fafb', border: '1px solid #e5e7eb', borderRadius: 4, padding: 12, marginBottom: 12 }}>
//               <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
//                 <div>
//                   <span style={{ fontSize: 10, fontWeight: 700, color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '0.05em', display: 'block' }}>Voucher No.</span>
//                   <span style={{ fontSize: 14, fontWeight: 700, color: '#1e40af', fontFamily: 'monospace' }}>{voucher.voucherNo}</span>
//                 </div>
//                 <div>
//                   <span style={{ fontSize: 10, fontWeight: 700, color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '0.05em', display: 'block' }}>Date</span>
//                   <span style={{ fontSize: 13, fontWeight: 500, color: '#374151' }}>{voucher.date}</span>
//                 </div>
//                 <div style={{ gridColumn: '1 / -1' }}>
//                   <span style={{ fontSize: 10, fontWeight: 700, color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '0.05em', display: 'block' }}>Party</span>
//                   <span style={{ fontSize: 13, fontWeight: 600, color: '#005fb8' }}>{voucher.party}</span>
//                 </div>
//                 <div>
//                   <span style={{ fontSize: 10, fontWeight: 700, color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '0.05em', display: 'block' }}>Bill Amount</span>
//                   <span style={{ fontSize: 14, fontWeight: 700, color: '#1f2937' }}>{fmt(voucher.billAmt)}</span>
//                 </div>
//                 <div>
//                   <span style={{ fontSize: 10, fontWeight: 700, color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '0.05em', display: 'block' }}>Paid / Adjusted</span>
//                   <span style={{ fontSize: 14, fontWeight: 700, color: '#047857' }}>{fmt(voucher.paidAmt)}</span>
//                 </div>
//               </div>
//             </div>
//           )}

//           {permanent && (
//             <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 4, padding: '8px 12px', marginBottom: 12 }}>
//               <p style={{ margin: 0, fontSize: 12, color: '#b91c1c', fontWeight: 600 }}>⚠ This action is irreversible. The voucher and all its allocation data will be permanently erased.</p>
//             </div>
//           )}
//         </div>

//         {/* Footer */}
//         <div style={{ padding: '10px 16px', background: '#f9fafb', borderTop: '1px solid #e5e7eb', display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
//           <button
//             onClick={onCancel}
//             style={{ padding: '5px 16px', fontSize: 12, borderRadius: 3, cursor: 'pointer', fontWeight: 600, height: 30, border: '1px solid #d1d5db', backgroundColor: '#fff', color: '#374151' }}
//             onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#f3f4f6')}
//             onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = '#fff')}
//           >
//             Cancel (Esc)
//           </button>
//           <button
//             onClick={onConfirm}
//             style={{ padding: '5px 16px', fontSize: 12, borderRadius: 3, cursor: 'pointer', fontWeight: 700, height: 30, border: '1px solid transparent', backgroundColor: permanent ? '#dc2626' : '#ea580c', color: 'white' }}
//             onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = permanent ? '#b91c1c' : '#c2410c')}
//             onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = permanent ? '#dc2626' : '#ea580c')}
//           >
//             {permanent ? 'Delete Permanently' : 'Yes, Delete (Enter)'}
//           </button>
//         </div>
//       </div>

//       <style>{`
//         @keyframes fadeInScale {
//           from { opacity: 0; transform: scale(0.95); }
//           to { opacity: 1; transform: scale(1); }
//         }
//       `}</style>
//     </div>
//   );
// }



// src/renderer/src/pages/transactions/PaymentDelete.jsx

import React from 'react'
import PaymentMasterAdd from './PaymentAdd'

const PaymentDelete = ({ record, onClose, onDelete }) => {
  return (
    <PaymentMasterAdd
      initialData={record}
      onClose={onClose}
      onSave={null}
      readOnly={true}
      showDeleteAction={true}
      onDelete={onDelete}
    />
  )
}

export default PaymentDelete
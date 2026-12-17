// import React, { useState, useEffect } from 'react';

// const dbInvoices = [
//   { party: 'Rajkot Enterprise Solutions', date: '12/04/2026', dueDate: '28/05/2026', no: 'SI-26-0422', desc: 'Sale of HP LaserJet P1020', amt: 22000, pending: 22000 },
//   { party: 'Saurashtra Print House', date: '28/04/2026', dueDate: '10/06/2026', no: 'SI-26-0518', desc: 'Refurbished Canon LBP 2900b units', amt: 35000, pending: 15000 },
//   { party: 'Shreeji Copiers', date: '15/05/2026', dueDate: '02/06/2026', no: 'SI-26-0610', desc: 'Canon MF244dw Repair & HP P1108 refilling', amt: 12500, pending: 12500 },
// ];

// const dbDebitNotes = [
//   { party: 'Rajkot Enterprise Solutions', date: '10/05/2026', dueDate: '15/06/2026', no: 'DN-V-102', desc: 'Adjustment: HP logic board exchange', amt: 3200, pending: 3200 },
//   { party: 'Saurashtra Print House', date: '12/05/2026', dueDate: '30/05/2026', no: 'DN-V-105', desc: 'Service Claim Adjustment', amt: 1500, pending: 1500 },
// ];

// const partyList = ['Rajkot Enterprise Solutions', 'Saurashtra Print House', 'Shreeji Copiers'];
// const RECEIPT_MODES = ['Bank Transfer', 'Cash', 'Cheque', 'PDC', 'Debit Card', 'Credit Card'];
// const accent = '#059669';

// function getStatusBadge(dueDateStr, pmtDateStr) {
//   const dp = dueDateStr.split('/');
//   const dueDateObj = new Date(dp[2], dp[1] - 1, dp[0]);
//   const pmtDateObj = pmtDateStr ? new Date(pmtDateStr) : new Date();
//   const diffTime = Math.ceil((dueDateObj - pmtDateObj) / (1000 * 60 * 60 * 24));
//   const absDays = Math.abs(diffTime);
//   let val = absDays, unit = 'D';
//   if (absDays >= 365) { val = Math.floor(absDays / 365); unit = 'Y'; }
//   else if (absDays >= 30) { val = Math.floor(absDays / 30); unit = 'M'; }
//   const ft = `${val} - ${unit}`;
//   if (diffTime < 0) return { label: `Overdue ${ft}`, color: '#b91c1c', bg: '#fef2f2', border: '#fecaca' };
//   if (diffTime === 0) return { label: 'Due Today', color: '#92400e', bg: '#fffbeb', border: '#fde68a' };
//   return { label: `Due in ${ft}`, color: accent, bg: '#f0fdf4', border: '#bbf7d0' };
// }

// function getModeConfig(mode) {
//   switch (mode) {
//     case 'Cash': return { refDisabled: true, dateDisabled: true, bankDisabled: true, bankValue: 'Cash Ledger', bankPlaceholder: 'Cash Ledger' };
//     case 'Debit Card': return { refDisabled: false, dateDisabled: false, bankDisabled: false, bankValue: '', bankPlaceholder: 'Bank Name (Debit)' };
//     case 'Credit Card': return { refDisabled: false, dateDisabled: false, bankDisabled: true, bankValue: 'Credit Card A/c', bankPlaceholder: 'Credit Card A/c' };
//     default: return { refDisabled: false, dateDisabled: false, bankDisabled: false, bankValue: '', bankPlaceholder: 'Bank Name' };
//   }
// }

// const inputStyle = { width: '100%', border: '1px solid #ccc', borderRadius: 3, padding: '4px 8px', fontSize: 13, outline: 'none', backgroundColor: '#fff', height: 26, userSelect: 'text' };
// const labelStyle = { display: 'block', fontSize: 11, color: '#555', marginBottom: 2, fontWeight: 600 };
// const gridInputStyle = { width: '100%', border: '1px solid transparent', background: 'transparent', padding: '2px 4px', fontSize: 12, height: '100%', outline: 'none', borderRadius: 2, userSelect: 'text', boxSizing: 'border-box' };

// export default function ReceiptUpdate({ receipt, onClose, onSave }) {
//   const [voucherNo, setVoucherNo] = useState(receipt.voucherNo);
//   const [showVoucherEdit, setShowVoucherEdit] = useState(false);
//   const [voucherPrefix, setVoucherPrefix] = useState('RCT-');
//   const [voucherSeq, setVoucherSeq] = useState('');
//   const [receiptAgainst, setReceiptAgainst] = useState('Sales Invoices');
//   const [partySearch, setPartySearch] = useState(receipt.party || '');
//   const [partyOpen, setPartyOpen] = useState(false);
//   const [currentParty, setCurrentParty] = useState(receipt.party || '');
//   const [rctDate, setRctDate] = useState('2026-06-02');
//   const [masterRemark, setMasterRemark] = useState('');
//   const [allocRows, setAllocRows] = useState([]);
//   const [rctRows, setRctRows] = useState([{ id: 1, mode: 'Bank Transfer', amount: String(receipt.receivedAmt || '0.00'), ref: '', instDate: '2026-06-02', bank: '' }]);
//   const [knockoffVals, setKnockoffVals] = useState({});

//   const needsAllocation = receiptAgainst === 'Sales Invoices' || receiptAgainst === 'Debit Notes';

//   useEffect(() => { renderAllocationRows(); }, [receiptAgainst, currentParty, rctDate]);

//   useEffect(() => {
//     const handler = (e) => {
//       if (e.key === 'Escape') onClose();
//       if (e.key === 'F2') { e.preventDefault(); if (!isSaveDisabled()) handleSave(); }
//       if (e.altKey && (e.key === 'a' || e.key === 'A')) { e.preventDefault(); autoAllocate(); }
//     };
//     window.addEventListener('keydown', handler);
//     return () => window.removeEventListener('keydown', handler);
//   }, [allocRows, rctRows, knockoffVals, needsAllocation, currentParty]);

//   function renderAllocationRows() {
//     if (!currentParty) { setAllocRows([]); return; }
//     const src = receiptAgainst === 'Debit Notes' ? dbDebitNotes : dbInvoices;
//     setAllocRows(src.filter((i) => i.party === currentParty));
//     setKnockoffVals({});
//   }

//   const getTotKnock = () => allocRows.reduce((s, item) => s + (parseFloat(knockoffVals[item.no] || '0') || 0), 0);
//   const getTotRct = () => rctRows.reduce((s, r) => s + (parseFloat(r.amount) || 0), 0);

//   function getValidation() {
//     const totRct = getTotRct(), totKnock = getTotKnock();
//     if (!needsAllocation) return { msg: 'Ready to Post', msgColor: accent, blockBg: '#f0fdf4', blockBorder: '#bbf7d0', blockColor: accent, unalloc: `₹ ${totRct.toFixed(2)}`, statusLabel: `Total ${receiptAgainst}:`, disabled: totRct <= 0 };
//     const diff = totRct - totKnock;
//     if (diff > 0) return { msg: 'Advance Included', msgColor: accent, blockBg: '#f0fdf4', blockBorder: '#bbf7d0', blockColor: accent, unalloc: `₹ ${diff.toFixed(2)}`, statusLabel: 'Unallocated Advance:', disabled: !currentParty };
//     if (diff < 0) return { msg: 'Under-Received!', msgColor: '#dc2626', blockBg: '#fef2f2', blockBorder: '#fecaca', blockColor: '#b91c1c', unalloc: `Negative (₹ ${Math.abs(diff).toFixed(2)})`, statusLabel: 'Unallocated Advance:', disabled: true };
//     return { msg: 'Balanced', msgColor: '#047857', blockBg: '#f3f4f6', blockBorder: '#e5e7eb', blockColor: '#374151', unalloc: '₹ 0.00', statusLabel: 'Unallocated Advance:', disabled: totRct === 0 || !currentParty };
//   }

//   const isSaveDisabled = () => getValidation().disabled;

//   function autoAllocate() {
//     let available = getTotRct();
//     if (available <= 0) { alert('Enter an Amount first.'); return; }
//     const newVals = {};
//     allocRows.forEach((item) => {
//       if (available >= item.pending) { newVals[item.no] = item.pending.toFixed(2); available -= item.pending; }
//       else if (available > 0) { newVals[item.no] = available.toFixed(2); available = 0; }
//       else { newVals[item.no] = '0.00'; }
//     });
//     setKnockoffVals(newVals);
//   }

//   function addRctRow() { setRctRows((prev) => [...prev, { id: Date.now(), mode: 'Bank Transfer', amount: '0.00', ref: '', instDate: rctDate, bank: '' }]); }

//   function deleteRctRow(id) {
//     setRctRows((prev) => {
//       if (prev.length <= 1) return prev.map((r) => r.id === id ? { ...r, amount: '0.00' } : r);
//       return prev.filter((r) => r.id !== id);
//     });
//   }

//   function updateRctRow(id, field, value) {
//     setRctRows((prev) => prev.map((r) => {
//       if (r.id !== id) return r;
//       const updated = { ...r, [field]: value };
//       if (field === 'mode') {
//         const cfg = getModeConfig(value);
//         updated.bank = cfg.bankValue;
//         if (cfg.dateDisabled) updated.instDate = '';
//         else if (!updated.instDate) updated.instDate = rctDate;
//         if (cfg.refDisabled) updated.ref = '';
//       }
//       return updated;
//     }));
//   }

//   function saveVoucherNumber() { setVoucherNo(voucherPrefix + voucherSeq); setShowVoucherEdit(false); }

//   function handleSave() { onSave({ ...receipt, voucherNo, party: currentParty, rctDate, masterRemark, receivedAmt: getTotRct() }); }

//   const validation = getValidation();
//   const totKnock = getTotKnock();
//   const totRct = getTotRct();

//   return (
//     <div style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', background: '#f0f2f5', zIndex: 30, display: 'flex', flexDirection: 'column', fontFamily: 'system-ui,-apple-system,"Segoe UI",Roboto,Helvetica,Arial,sans-serif' }}>

//       {/* HEADER */}
//       <div style={{ padding: '8px 16px', background: '#fff', borderBottom: '1px solid #d1d1d1', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0, boxShadow: '0 1px 3px rgba(0,0,0,0.08)', zIndex: 20 }}>
//         <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
//           <span style={{ fontSize: 17, fontWeight: 700, color: accent }}>Edit Receipt</span>
//           <div style={{ height: 20, width: 1, background: '#d1d1d1' }} />
//           <div style={{ display: 'flex', alignItems: 'center', gap: 12, background: '#f3f3f3', padding: '4px 12px', borderRadius: 4, border: '1px solid #e5e7eb' }}>
//             <span style={{ fontSize: 11, fontWeight: 700, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Shortcuts:</span>
//             <span style={{ fontSize: 11, color: '#374151' }}><kbd style={{ background: '#fff', border: '1px solid #d1d1d1', padding: '0 4px', borderRadius: 3, color: '#4b5563' }}>Alt+A</kbd> Auto-Allocate</span>
//             <span style={{ fontSize: 11, color: '#374151' }}><kbd style={{ background: '#fff', border: '1px solid #d1d1d1', padding: '0 4px', borderRadius: 3, color: '#4b5563' }}>F2</kbd> Save</span>
//           </div>
//         </div>

//         {!showVoucherEdit ? (
//           <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
//             <span style={{ fontSize: 11, fontWeight: 700, color: accent, textTransform: 'uppercase', letterSpacing: '0.05em' }}>VOUCHER NO</span>
//             <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
//               <input type="text" value={voucherNo} readOnly style={{ ...inputStyle, width: 128, textAlign: 'center', fontSize: 14, fontFamily: 'monospace', fontWeight: 800, background: '#f0fdf4', color: '#065f46', border: `1px solid ${accent}`, paddingRight: 28 }} />
//               <button onClick={() => { setShowVoucherEdit(true); const si = voucherNo.indexOf('-'); if (si > -1) { setVoucherPrefix(voucherNo.substring(0, si + 1)); setVoucherSeq(voucherNo.substring(si + 1)); } }} style={{ position: 'absolute', right: 4, color: accent, background: 'transparent', border: 'none', cursor: 'pointer', padding: 2, display: 'flex', alignItems: 'center' }}>
//                 <svg width="14" height="14" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" /></svg>
//               </button>
//             </div>
//           </div>
//         ) : (
//           <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
//             <span style={{ fontSize: 11, fontWeight: 700, color: accent, textTransform: 'uppercase', letterSpacing: '0.05em' }}>SET VOUCHER</span>
//             <div style={{ display: 'flex', alignItems: 'center', border: `1px solid ${accent}`, borderRadius: 3, overflow: 'hidden', background: '#fff', height: 26 }}>
//               <select value={voucherPrefix} onChange={(e) => setVoucherPrefix(e.target.value)} style={{ background: '#f0fdf4', borderRight: '1px solid #bbf7d0', fontSize: 13, fontFamily: 'monospace', fontWeight: 700, color: accent, outline: 'none', padding: '0 4px', height: '100%', userSelect: 'text' }}>
//                 {['RCT-', 'PMT-', 'VCH-', 'ADV-'].map((p) => <option key={p}>{p}</option>)}
//               </select>
//               <input type="text" value={voucherSeq} onChange={(e) => setVoucherSeq(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') saveVoucherNumber(); }} style={{ width: 80, fontSize: 14, fontFamily: 'monospace', fontWeight: 800, color: '#1f2937', outline: 'none', padding: '0 8px', height: '100%', userSelect: 'text' }} placeholder="0000" />
//               <button onClick={saveVoucherNumber} style={{ background: '#dcfce7', color: accent, border: 'none', borderLeft: '1px solid #bbf7d0', padding: '0 8px', height: '100%', cursor: 'pointer', display: 'flex', alignItems: 'center' }}>
//                 <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>
//               </button>
//               <button onClick={() => setShowVoucherEdit(false)} style={{ background: '#f3f4f6', color: '#4b5563', border: 'none', borderLeft: '1px solid #d1d5db', padding: '0 8px', height: '100%', cursor: 'pointer', display: 'flex', alignItems: 'center' }}>
//                 <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
//               </button>
//             </div>
//           </div>
//         )}
//       </div>

//       {/* BODY */}
//       <div style={{ flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
//         {/* Top Form */}
//         <div style={{ background: '#fff', padding: 12, borderBottom: '1px solid #e5e7eb', flexShrink: 0, display: 'flex', gap: 16 }}>
//           <div style={{ width: '20%' }}>
//             <label style={{ ...labelStyle, color: accent }}>Receipt Against *</label>
//             <select value={receiptAgainst} onChange={(e) => setReceiptAgainst(e.target.value)} style={{ ...inputStyle, fontWeight: 600, color: '#1f2937', borderColor: accent, backgroundColor: 'rgba(240,253,244,0.3)' }}>
//               <option>Sales Invoices</option>
//               <option>Debit Notes</option>
//               <option>Advance / On Account</option>
//             </select>
//           </div>

//           <div style={{ width: '30%', position: 'relative' }}>
//             <label style={{ ...labelStyle, color: accent }}>Customer / Ledger Account *</label>
//             <div style={{ position: 'relative' }}>
//               <input type="text" value={partySearch}
//                 onChange={(e) => { setPartySearch(e.target.value); if (e.target.value === '') setCurrentParty(''); }}
//                 onFocus={() => setPartyOpen(true)}
//                 onBlur={() => setTimeout(() => setPartyOpen(false), 150)}
//                 placeholder="Select Customer/Debtor..."
//                 style={{ ...inputStyle, paddingRight: 24 }}
//               />
//               <svg style={{ position: 'absolute', right: 6, top: 6, pointerEvents: 'none', color: '#9ca3af', width: 14, height: 14, transform: partyOpen ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
//               {partyOpen && (
//                 <div style={{ position: 'absolute', top: '100%', left: 0, right: 0, marginTop: 2, maxHeight: 200, overflowY: 'auto', background: '#fff', border: '1px solid #ccc', borderRadius: 3, boxShadow: '0 4px 12px rgba(0,0,0,0.15)', zIndex: 100 }}>
//                   <div onMouseDown={(e) => { e.preventDefault(); setCurrentParty(''); setPartySearch(''); setPartyOpen(false); }} style={{ padding: '6px 8px', fontSize: 13, color: '#6b7280', cursor: 'pointer', fontWeight: 600, background: '#f9fafb', borderBottom: '1px solid #f0f0f0' }}>-- Clear Selection --</div>
//                   {partyList.filter((p) => p.toLowerCase().includes(partySearch.toLowerCase())).map((p) => (
//                     <div key={p} onMouseDown={(e) => { e.preventDefault(); setCurrentParty(p); setPartySearch(p); setPartyOpen(false); }} style={{ padding: '6px 8px', fontSize: 13, color: '#333', cursor: 'pointer', borderBottom: '1px solid #f0f0f0' }}
//                       onMouseEnter={(e) => (e.currentTarget.style.background = '#ecfdf5')}
//                       onMouseLeave={(e) => (e.currentTarget.style.background = '#fff')}
//                     >{p}</div>
//                   ))}
//                 </div>
//               )}
//             </div>
//           </div>

//           <div style={{ width: '12%' }}>
//             <label style={{ ...labelStyle, color: accent }}>Receipt Date *</label>
//             <input type="date" value={rctDate} onChange={(e) => setRctDate(e.target.value)} style={inputStyle} />
//           </div>

//           <div style={{ width: '38%', display: 'flex', flexDirection: 'column' }}>
//             <label style={labelStyle}>Master Remark</label>
//             <textarea value={masterRemark} onChange={(e) => setMasterRemark(e.target.value)} placeholder="E.g., Payment received for printer repairs..." style={{ ...inputStyle, height: '100%', minHeight: 50, resize: 'vertical' }} />
//           </div>
//         </div>

//         {/* Grids */}
//         <div style={{ flex: 1, overflowY: 'auto', background: '#f3f4f6', padding: 12, display: 'flex', flexDirection: 'column', gap: 16, paddingBottom: 48 }}>
//           {needsAllocation && (
//             <div style={{ background: '#fff', border: '1px solid #d1d5db', borderRadius: 4, boxShadow: '0 1px 3px rgba(0,0,0,0.08)', display: 'flex', flexDirection: 'column', flexShrink: 0 }}>
//               <div style={{ background: '#f0f2f5', padding: '6px 12px', borderBottom: '1px solid #d1d5db', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderRadius: '4px 4px 0 0' }}>
//                 <span style={{ fontWeight: 600, fontSize: 13, color: '#1f2937' }}>
//                   {receiptAgainst === 'Debit Notes' ? '1. Debit Note Knock-off (Adjustment Allocation)' : '1. Invoice Knock-off (Allocation)'}
//                 </span>
//                 <button onClick={autoAllocate} style={{ padding: '2px 10px', fontSize: 11, borderRadius: 3, cursor: 'pointer', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 6, height: 24, border: '1px solid #ccc', backgroundColor: '#fff', color: accent }}>
//                   <svg width="14" height="14" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 14l-7 7m0 0l-7-7m7 7V3" /></svg>
//                   Auto-Allocate
//                 </button>
//               </div>
//               <div style={{ overflowX: 'auto', maxHeight: 220, overflowY: 'auto' }}>
//                 <table style={{ width: '100%', borderCollapse: 'collapse', whiteSpace: 'nowrap' }}>
//                   <thead>
//                     <tr>
//                       {[
//                         { label: receiptAgainst === 'Debit Notes' ? 'DN Date' : 'Inv Date', w: 100 },
//                         { label: receiptAgainst === 'Debit Notes' ? 'DN No.' : 'Inv No.', w: 130 },
//                         { label: 'Customer Name', w: 200 },
//                         { label: 'Remarks / Ref', w: 150 },
//                         { label: 'Total Amt', w: 100, align: 'right' },
//                         { label: 'Pending', w: 100, align: 'right' },
//                         { label: 'Status', w: 120, align: 'center' },
//                         { label: 'Amount Settle', w: 120, align: 'right', highlight: true },
//                       ].map((col) => (
//                         <th key={col.label} style={{ position: 'sticky', top: 0, background: col.highlight ? '#f0fdf4' : '#f0f0f0', color: col.highlight ? accent : '#333', fontSize: 12, fontWeight: 600, textAlign: col.align || 'left', padding: '6px 10px', borderBottom: '1px solid #d1d1d1', borderRight: '1px solid #d1d1d1', width: col.w, zIndex: 5 }}>{col.label}</th>
//                       ))}
//                     </tr>
//                   </thead>
//                   <tbody>
//                     {!currentParty ? (
//                       <tr><td colSpan={8} style={{ textAlign: 'center', color: '#9ca3af', padding: 24, fontStyle: 'italic', fontSize: 13 }}>Select a customer to view records.</td></tr>
//                     ) : allocRows.length === 0 ? (
//                       <tr><td colSpan={8} style={{ textAlign: 'center', color: '#9ca3af', padding: 24, fontStyle: 'italic', fontSize: 13 }}>No pending records found.</td></tr>
//                     ) : allocRows.map((item) => {
//                       const kv = parseFloat(knockoffVals[item.no] || '0') || 0;
//                       const isFullyPaid = kv === item.pending && item.pending > 0;
//                       const badge = getStatusBadge(item.dueDate, rctDate);
//                       const rowBg = isFullyPaid ? '#ecfdf5' : '#fff';
//                       return (
//                         <tr key={item.no}
//                           onMouseEnter={(e) => { if (!isFullyPaid) Array.from(e.currentTarget.children).forEach((td) => (td.style.backgroundColor = '#f2fdf7')); }}
//                           onMouseLeave={(e) => { if (!isFullyPaid) Array.from(e.currentTarget.children).forEach((td) => (td.style.backgroundColor = '')); }}
//                         >
//                           <td style={{ padding: '4px 10px', fontSize: 13, borderBottom: '1px solid #eee', borderRight: '1px solid #eee', background: rowBg }}>{item.date}</td>
//                           <td style={{ padding: '4px 10px', fontSize: 13, borderBottom: '1px solid #eee', borderRight: '1px solid #eee', fontWeight: 500, color: isFullyPaid ? '#047857' : '#1f2937', background: rowBg }}>{item.no}</td>
//                           <td style={{ padding: '4px 10px', fontSize: 12, borderBottom: '1px solid #eee', borderRight: '1px solid #eee', color: accent, fontWeight: 500, background: rowBg }}>{item.party}</td>
//                           <td style={{ padding: '4px 10px', fontSize: 12, borderBottom: '1px solid #eee', borderRight: '1px solid #eee', color: '#9ca3af', background: rowBg }}>{item.desc}</td>
//                           <td style={{ padding: '4px 10px', fontSize: 13, borderBottom: '1px solid #eee', borderRight: '1px solid #eee', textAlign: 'right', background: rowBg }}>₹ {item.amt.toFixed(2)}</td>
//                           <td style={{ padding: '4px 10px', fontSize: 13, borderBottom: '1px solid #eee', borderRight: '1px solid #eee', textAlign: 'right', color: '#dc2626', fontWeight: 700, cursor: 'pointer', background: rowBg }}
//                             onClick={() => setKnockoffVals((prev) => ({ ...prev, [item.no]: item.pending.toFixed(2) }))}
//                             onMouseEnter={(e) => (e.currentTarget.style.textDecoration = 'underline')}
//                             onMouseLeave={(e) => (e.currentTarget.style.textDecoration = 'none')}
//                           >₹ {item.pending.toFixed(2)}</td>
//                           <td style={{ padding: '4px 10px', fontSize: 13, borderBottom: '1px solid #eee', borderRight: '1px solid #eee', textAlign: 'center', background: rowBg }}>
//                             <span style={{ padding: '2px 8px', fontSize: 10, borderRadius: 999, fontWeight: 700, textTransform: 'uppercase', border: `1px solid ${badge.border}`, background: badge.bg, color: badge.color }}>{badge.label}</span>
//                           </td>
//                           <td style={{ padding: 0, background: isFullyPaid ? '#d1fae5' : 'rgba(240,253,244,0.4)', borderBottom: '1px solid #eee' }}>
//                             <input type="number" value={knockoffVals[item.no] ?? '0.00'} min={0} step={0.01}
//                               onChange={(e) => { let v = parseFloat(e.target.value) || 0; if (v > item.pending) v = item.pending; setKnockoffVals((prev) => ({ ...prev, [item.no]: v.toFixed(2) })); }}
//                               style={{ ...gridInputStyle, textAlign: 'right', fontWeight: 700, color: accent, padding: '5px 8px' }}
//                               onFocus={(e) => { e.target.style.borderColor = accent; e.target.style.background = '#fff'; }}
//                               onBlur={(e) => { e.target.style.borderColor = 'transparent'; e.target.style.background = 'transparent'; }}
//                             />
//                           </td>
//                         </tr>
//                       );
//                     })}
//                   </tbody>
//                 </table>
//               </div>
//             </div>
//           )}

//           {/* Receipt Modes Grid */}
//           <div style={{ background: '#fff', border: '1px solid #d1d5db', borderRadius: 4, boxShadow: '0 1px 3px rgba(0,0,0,0.08)', display: 'flex', flexDirection: 'column', flexShrink: 0 }}>
//             <div style={{ background: '#f0f2f5', padding: '6px 12px', borderBottom: '1px solid #d1d5db', display: 'flex', alignItems: 'center', gap: 8, borderRadius: '4px 4px 0 0' }}>
//               <svg width="16" height="16" style={{ color: '#005fb8' }} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
//               <span style={{ fontWeight: 600, fontSize: 13, color: '#1f2937' }}>
//                 {needsAllocation ? '2. Receipt Modes (Multi-Split)' : 'Receipt Details (Multi-Split)'}
//               </span>
//             </div>
//             <div style={{ overflowX: 'auto' }}>
//               <table style={{ width: '100%', borderCollapse: 'collapse', whiteSpace: 'nowrap' }}>
//                 <thead>
//                   <tr>
//                     {[
//                       { label: '#', w: 40, align: 'center', bg: '#f0f0f0', color: '#333' },
//                       { label: 'Receipt Mode', w: 150, align: 'left', bg: '#f0f0f0', color: '#333' },
//                       { label: 'Amount', w: 130, align: 'right', bg: '#eff6ff', color: '#1e40af' },
//                       { label: 'Inst / Ref No.', w: 160, align: 'left', bg: '#f0f0f0', color: '#333' },
//                       { label: 'Inst Date', w: 130, align: 'left', bg: '#f0f0f0', color: '#333' },
//                       { label: 'Bank / Card Description', w: 180, align: 'left', bg: '#f0f0f0', color: '#333' },
//                       { label: 'Delete', w: 50, align: 'center', bg: '#f0f0f0', color: '#333' },
//                     ].map((col) => (
//                       <th key={col.label} style={{ background: col.bg, color: col.color, fontSize: 12, fontWeight: 600, textAlign: col.align, padding: '6px 10px', borderBottom: '1px solid #d1d1d1', borderRight: '1px solid #d1d1d1', width: col.w }}>{col.label}</th>
//                     ))}
//                   </tr>
//                 </thead>
//                 <tbody>
//                   {rctRows.map((row, idx) => {
//                     const cfg = getModeConfig(row.mode);
//                     return (
//                       <UpdRctRow key={row.id} row={row} idx={idx} cfg={cfg} rctDate={rctDate} onUpdate={updateRctRow} onDelete={deleteRctRow} />
//                     );
//                   })}
//                 </tbody>
//               </table>
//             </div>
//             <div style={{ padding: '4px 8px', borderTop: '1px solid #e5e7eb', background: '#f9fafb', display: 'flex' }}>
//               <button onClick={addRctRow} style={{ padding: '2px 10px', fontSize: 11, borderRadius: 3, cursor: 'pointer', height: 24, border: '1px solid #ccc', backgroundColor: '#fff', color: '#6b7280', marginLeft: 4 }}>+ Add Split Mode Row</button>
//             </div>
//           </div>
//         </div>

//         {/* FOOTER */}
//         <div style={{ background: '#fff', borderTop: '1px solid #d1d1d1', flexShrink: 0, display: 'flex', height: 72 }}>
//           <div style={{ width: '50%', padding: 12, borderRight: '1px solid #e5e7eb', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
//             <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 13 }}>
//               <span style={{ color: '#6b7280', fontWeight: 500 }}>Ledger Posting Status:</span>
//               <div style={{ padding: '4px 12px', borderRadius: 4, fontWeight: 700, border: `1px solid ${validation.blockBorder}`, background: validation.blockBg, color: validation.blockColor, fontSize: 13 }}>
//                 {validation.statusLabel} {validation.unalloc}
//               </div>
//             </div>
//           </div>
//           <div style={{ width: '50%', padding: '8px 16px', background: '#f9fafb', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
//             <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
//               {needsAllocation && (
//                 <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, color: '#6b7280' }}>
//                   <span>Total Allocated:</span>
//                   <span style={{ fontWeight: 700, color: accent, width: 96, textAlign: 'right' }}>₹ {totKnock.toFixed(2)}</span>
//                 </div>
//               )}
//               <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, color: '#6b7280' }}>
//                 <span>Total Received:</span>
//                 <span style={{ fontWeight: 700, color: '#005fb8', width: 96, textAlign: 'right' }}>₹ {totRct.toFixed(2)}</span>
//               </div>
//             </div>
//             <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
//               <span style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', color: validation.msgColor }}>{validation.msg}</span>
//               <div style={{ height: 32, width: 1, background: '#d1d1d1', margin: '0 4px' }} />
//               <button onClick={onClose} style={{ padding: '4px 14px', fontSize: 12, borderRadius: 3, cursor: 'pointer', fontWeight: 600, height: 28, border: '1px solid #ccc', backgroundColor: '#fff', color: '#4b5563' }}
//                 onMouseEnter={(e) => (e.currentTarget.style.background = '#f0f0f0')}
//                 onMouseLeave={(e) => (e.currentTarget.style.background = '#fff')}
//               >Cancel</button>
//               <button onClick={handleSave} disabled={isSaveDisabled()} style={{ padding: '4px 24px', fontSize: 12, borderRadius: 3, cursor: isSaveDisabled() ? 'not-allowed' : 'pointer', fontWeight: 500, height: 28, border: '1px solid transparent', backgroundColor: isSaveDisabled() ? '#6ee7b7' : accent, color: 'white', opacity: isSaveDisabled() ? 0.7 : 1 }}
//                 onMouseEnter={(e) => { if (!isSaveDisabled()) e.currentTarget.style.backgroundColor = '#047857'; }}
//                 onMouseLeave={(e) => { if (!isSaveDisabled()) e.currentTarget.style.backgroundColor = accent; }}
//               >Update (F2)</button>
//             </div>
//           </div>
//         </div>
//       </div>
//     </div>
//   );
// }

// function UpdRctRow({ row, idx, cfg, rctDate, onUpdate, onDelete }) {
//   const [hovered, setHovered] = useState(false);
//   const accent = '#059669';
//   return (
//     <tr style={{ borderBottom: '1px solid #e5e7eb', background: hovered ? '#f2fdf7' : '#fff', transition: 'background 0.1s' }}
//       onMouseEnter={() => setHovered(true)}
//       onMouseLeave={() => setHovered(false)}
//     >
//       <td style={{ textAlign: 'center', padding: '4px 10px', fontSize: 11, fontWeight: 700, color: '#6b7280', borderRight: '1px solid #eee', width: 40 }}>{idx + 1}</td>
//       <td style={{ padding: 0, borderRight: '1px solid #eee' }}>
//         <select value={row.mode} onChange={(e) => onUpdate(row.id, 'mode', e.target.value)} style={{ width: '100%', border: '1px solid transparent', background: 'transparent', padding: '2px 4px', fontSize: 12, height: 30, outline: 'none', fontWeight: 500, color: '#005fb8', cursor: 'pointer', userSelect: 'text' }}
//           onFocus={(e) => { e.target.style.borderColor = accent; e.target.style.background = '#fff'; }}
//           onBlur={(e) => { e.target.style.borderColor = 'transparent'; e.target.style.background = 'transparent'; }}
//         >
//           {RECEIPT_MODES.map((m) => <option key={m}>{m}</option>)}
//         </select>
//       </td>
//       <td style={{ padding: 0, background: 'rgba(239,246,255,0.4)', borderRight: '1px solid #eee' }}>
//         <input type="number" value={row.amount} min={0} step={0.01} onChange={(e) => onUpdate(row.id, 'amount', e.target.value)} style={{ width: '100%', border: '1px solid transparent', background: 'transparent', padding: '5px 8px', fontSize: 12, height: '100%', outline: 'none', textAlign: 'right', fontWeight: 700, color: '#1e40af', userSelect: 'text', boxSizing: 'border-box' }}
//           onFocus={(e) => { e.target.style.borderColor = accent; e.target.style.background = '#fff'; }}
//           onBlur={(e) => { e.target.style.borderColor = 'transparent'; e.target.style.background = 'transparent'; }}
//         />
//       </td>
//       <td style={{ padding: 0, background: cfg.refDisabled ? '#fafafa' : 'transparent', borderRight: '1px solid #eee' }}>
//         <input type="text" value={row.ref} disabled={cfg.refDisabled} placeholder="Ref No." onChange={(e) => onUpdate(row.id, 'ref', e.target.value)} style={{ width: '100%', border: '1px solid transparent', background: 'transparent', padding: '5px 8px', fontSize: 12, height: '100%', outline: 'none', textTransform: 'uppercase', color: cfg.refDisabled ? '#9ca3af' : '#374151', userSelect: 'text', boxSizing: 'border-box', cursor: cfg.refDisabled ? 'not-allowed' : 'text' }}
//           onFocus={(e) => { if (!cfg.refDisabled) { e.target.style.borderColor = accent; e.target.style.background = '#fff'; } }}
//           onBlur={(e) => { e.target.style.borderColor = 'transparent'; e.target.style.background = 'transparent'; }}
//         />
//       </td>
//       <td style={{ padding: 0, background: cfg.dateDisabled ? '#fafafa' : 'transparent', borderRight: '1px solid #eee' }}>
//         <input type="date" value={row.instDate} disabled={cfg.dateDisabled} onChange={(e) => onUpdate(row.id, 'instDate', e.target.value)} style={{ width: '100%', border: '1px solid transparent', background: 'transparent', padding: '5px 8px', fontSize: 12, height: '100%', outline: 'none', color: row.mode === 'PDC' ? '#dc2626' : cfg.dateDisabled ? '#9ca3af' : '#4b5563', fontWeight: row.mode === 'PDC' ? 700 : 400, userSelect: 'text', boxSizing: 'border-box', cursor: cfg.dateDisabled ? 'not-allowed' : 'text' }}
//           onFocus={(e) => { if (!cfg.dateDisabled) { e.target.style.borderColor = accent; e.target.style.background = '#fff'; } }}
//           onBlur={(e) => { e.target.style.borderColor = 'transparent'; e.target.style.background = 'transparent'; }}
//         />
//       </td>
//       <td style={{ padding: 0, background: cfg.bankDisabled ? '#fafafa' : 'transparent', borderRight: '1px solid #eee' }}>
//         <input type="text" value={row.bank} disabled={cfg.bankDisabled} placeholder={cfg.bankPlaceholder} onChange={(e) => onUpdate(row.id, 'bank', e.target.value)} style={{ width: '100%', border: '1px solid transparent', background: 'transparent', padding: '5px 8px', fontSize: 12, height: '100%', outline: 'none', color: cfg.bankDisabled ? '#9ca3af' : '#374151', fontStyle: cfg.bankDisabled ? 'italic' : 'normal', userSelect: 'text', boxSizing: 'border-box', cursor: cfg.bankDisabled ? 'not-allowed' : 'text' }}
//           onFocus={(e) => { if (!cfg.bankDisabled) { e.target.style.borderColor = accent; e.target.style.background = '#fff'; } }}
//           onBlur={(e) => { e.target.style.borderColor = 'transparent'; e.target.style.background = 'transparent'; }}
//         />
//       </td>
//       <td style={{ textAlign: 'center', borderRight: '1px solid #eee', width: 50 }}>
//         <button onClick={() => onDelete(row.id)} title="Delete Row" style={{ padding: 4, color: '#ef4444', borderRadius: 3, cursor: 'pointer', border: 'none', background: 'transparent', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', opacity: hovered ? 1 : 0, transition: 'opacity 0.2s' }}
//           onMouseEnter={(e) => (e.currentTarget.style.background = '#fee2e2')}
//           onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
//         >
//           <svg width="14" height="14" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
//         </button>
//       </td>
//     </tr>
//   );
// }



// src/renderer/src/pages/transactions/ReceiptUpdate.jsx

import React from 'react'
import ReceiptAdd from './ReceiptAdd'

const ReceiptUpdate = ({ record, onClose, onSave }) => {
  return (
    <ReceiptAdd
      initialData={record}
      onClose={onClose}
      onSave={onSave}
      readOnly={false}
    />
  )
}

export default ReceiptUpdate
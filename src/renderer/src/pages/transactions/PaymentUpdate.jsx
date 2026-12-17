// import React, { useState, useEffect } from 'react';

// const dbInvoices = [
//   { party: 'Global Imaging & Spares', date: '12/04/2026', dueDate: '28/05/2026', no: 'PI-26-0422', desc: 'HP P1108 formatter boards', amt: 14500, pending: 14500 },
//   { party: 'PrintTech Refurbished Solutions', date: '28/04/2026', dueDate: '10/06/2026', no: 'PI-26-0518', desc: 'Refurbished Printers Bulk', amt: 35000, pending: 12000 },
//   { party: 'PrintTech Refurbished Solutions', date: '15/05/2026', dueDate: '02/06/2026', no: 'PI-26-0610', desc: 'Toner & Cartridge parts', amt: 8200, pending: 8200 },
// ];

// const dbCreditNotes = [
//   { party: 'Global Imaging & Spares', date: '10/05/2026', dueDate: '15/06/2026', no: 'CN-V-102', desc: 'Return: Faulty HP P1108 logic board', amt: 2500, pending: 2500 },
//   { party: 'PrintTech Refurbished Solutions', date: '12/05/2026', dueDate: '30/05/2026', no: 'CN-V-105', desc: 'Return: Canon LBP 2900b fuser unit', amt: 4800, pending: 4800 },
//   { party: 'Tech Innovators (Customer)', date: '20/05/2026', dueDate: '02/06/2026', no: 'CN-C-309', desc: 'Sales Return: Refurbished Unit Issue', amt: 6500, pending: 6500 },
// ];

// const partyList = ['Global Imaging & Spares', 'PrintTech Refurbished Solutions', 'Tech Innovators (Customer)'];

// function getStatusBadge(dueDateStr, pmtDateStr) {
//   const dp = dueDateStr.split('/');
//   const dueDateObj = new Date(dp[2], dp[1] - 1, dp[0]);
//   const pmtDateObj = pmtDateStr ? new Date(pmtDateStr) : new Date();
//   const diffTime = Math.ceil((dueDateObj - pmtDateObj) / (1000 * 60 * 60 * 24));
//   const absDays = Math.abs(diffTime);
//   let val = absDays, unit = 'D';
//   if (absDays >= 365) { val = Math.floor(absDays / 365); unit = 'Y'; }
//   else if (absDays >= 30) { val = Math.floor(absDays / 30); unit = 'M'; }
//   const formattedTime = `${val} - ${unit}`;
//   if (diffTime < 0) return { label: `Overdue ${formattedTime}`, cls: 'bg-red-50 text-red-700 border-red-200' };
//   if (diffTime === 0) return { label: 'Due Today', cls: 'bg-amber-50 text-amber-700 border-amber-200' };
//   return { label: `Due in ${formattedTime}`, cls: 'bg-blue-50 text-[#005fb8] border-blue-200' };
// }

// const inputStyle = {
//   width: '100%',
//   border: '1px solid #ccc',
//   borderRadius: 3,
//   padding: '4px 8px',
//   fontSize: 13,
//   outline: 'none',
//   backgroundColor: '#fff',
//   height: 26,
//   userSelect: 'text',
// };

// const labelStyle = {
//   display: 'block',
//   fontSize: 11,
//   color: '#555',
//   marginBottom: 2,
//   fontWeight: 600,
// };

// const gridInputStyle = {
//   width: '100%',
//   border: '1px solid transparent',
//   background: 'transparent',
//   padding: '2px 4px',
//   fontSize: 12,
//   height: 22,
//   outline: 'none',
//   borderRadius: 2,
//   userSelect: 'text',
// };

// export default function PaymentUpdate({ voucher, onClose, onSave }) {
//   const [voucherNo, setVoucherNo] = useState(voucher.voucherNo);
//   const [showVoucherEdit, setShowVoucherEdit] = useState(false);
//   const [voucherPrefix, setVoucherPrefix] = useState('PMT-');
//   const [voucherSeq, setVoucherSeq] = useState('');
//   const [paymentAgainst, setPaymentAgainst] = useState('Purchase Invoices');
//   const [partySearch, setPartySearch] = useState(voucher.party);
//   const [partyOpen, setPartyOpen] = useState(false);
//   const [currentParty, setCurrentParty] = useState(voucher.party);
//   const [pmtDate, setPmtDate] = useState('2026-06-02');
//   const [masterRemark, setMasterRemark] = useState('');
//   const [allocRows, setAllocRows] = useState([]);
//   const [pmtRows, setPmtRows] = useState([{ id: 1, mode: 'Bank Transfer', amount: String(voucher.paidAmt), ref: '', instDate: '2026-06-02', bank: '' }]);
//   const [knockoffVals, setKnockoffVals] = useState({});

//   const needsAllocation = paymentAgainst === 'Purchase Invoices' || paymentAgainst === 'Credit Notes';

//   useEffect(() => {
//     const handler = (e) => {
//       if (e.key === 'Escape') onClose();
//       if (e.key === 'F2') { e.preventDefault(); if (!isSaveDisabled()) handleSave(); }
//       if (e.altKey && (e.key === 'a' || e.key === 'A')) { e.preventDefault(); autoAllocate(); }
//     };
//     window.addEventListener('keydown', handler);
//     return () => window.removeEventListener('keydown', handler);
//   }, [allocRows, pmtRows, knockoffVals, needsAllocation]);

//   useEffect(() => {
//     renderAllocationRows();
//   }, [paymentAgainst, currentParty, pmtDate]);

//   function renderAllocationRows() {
//     if (!currentParty) { setAllocRows([]); return; }
//     const src = paymentAgainst === 'Credit Notes' ? dbCreditNotes : dbInvoices;
//     setAllocRows(src.filter((i) => i.party === currentParty));
//     setKnockoffVals({});
//   }

//   function getTotKnock() {
//     return allocRows.reduce((sum, item) => sum + (parseFloat(knockoffVals[item.no] || '0') || 0), 0);
//   }

//   function getTotPay() {
//     return pmtRows.reduce((sum, r) => sum + (parseFloat(r.amount) || 0), 0);
//   }

//   function getValidation() {
//     const totPay = getTotPay();
//     const totKnock = getTotKnock();
//     if (!needsAllocation) return { msg: 'Ready to Post', msgCls: 'text-[#005fb8]', blockCls: 'bg-blue-50 border-blue-200 text-[#005fb8]', unalloc: `₹ ${totPay.toFixed(2)}`, statusLabel: `Total ${paymentAgainst}:`, disabled: totPay <= 0 };
//     const diff = totPay - totKnock;
//     if (diff > 0) return { msg: 'Advance Included', msgCls: 'text-[#005fb8]', blockCls: 'bg-blue-50 border-blue-200 text-[#005fb8]', unalloc: `₹ ${diff.toFixed(2)}`, statusLabel: 'Unallocated Balance:', disabled: false };
//     if (diff < 0) return { msg: 'Under-Allocated!', msgCls: 'text-red-600', blockCls: 'bg-red-50 border-red-200 text-red-700', unalloc: `Negative (₹ ${Math.abs(diff).toFixed(2)})`, statusLabel: 'Unallocated Balance:', disabled: true };
//     return { msg: 'Balanced', msgCls: 'text-green-700', blockCls: 'bg-gray-100 border-gray-200 text-gray-700', unalloc: '₹ 0.00', statusLabel: 'Unallocated Balance:', disabled: totPay === 0 };
//   }

//   function isSaveDisabled() { return getValidation().disabled; }

//   function autoAllocate() {
//     let available = getTotPay();
//     if (available <= 0) { alert('Enter an Amount first.'); return; }
//     const newVals = {};
//     allocRows.forEach((item) => {
//       if (available >= item.pending) { newVals[item.no] = item.pending.toFixed(2); available -= item.pending; }
//       else if (available > 0) { newVals[item.no] = available.toFixed(2); available = 0; }
//       else { newVals[item.no] = '0.00'; }
//     });
//     setKnockoffVals(newVals);
//   }

//   function addPmtRow() {
//     setPmtRows((prev) => [...prev, { id: Date.now(), mode: 'Bank Transfer', amount: '0.00', ref: '', instDate: pmtDate, bank: '' }]);
//   }

//   function deletePmtRow(id) {
//     setPmtRows((prev) => {
//       if (prev.length <= 1) return prev.map((r) => r.id === id ? { ...r, amount: '0.00' } : r);
//       return prev.filter((r) => r.id !== id);
//     });
//   }

//   function updatePmtRow(id, field, value) {
//     setPmtRows((prev) => prev.map((r) => {
//       if (r.id !== id) return r;
//       const updated = { ...r, [field]: value };
//       if (field === 'mode') {
//         if (value === 'Cash') { updated.ref = ''; updated.instDate = ''; updated.bank = 'Cash Ledger'; }
//         else if (value === 'Card') { updated.bank = 'Gateway Ledger'; }
//       }
//       return updated;
//     }));
//   }

//   function saveVoucherNumber() {
//     setVoucherNo(voucherPrefix + voucherSeq);
//     setShowVoucherEdit(false);
//   }

//   function handleSave() {
//     onSave({ ...voucher, voucherNo, party: currentParty, pmtDate, masterRemark, billAmt: voucher.billAmt, paidAmt: getTotPay(), paymentStatus: voucher.paymentStatus });
//   }

//   const validation = getValidation();
//   const totKnock = getTotKnock();
//   const totPay = getTotPay();

//   return (
//     <div style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', background: '#f0f2f5', zIndex: 30, display: 'flex', flexDirection: 'column', fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif' }}>
//       {/* Header */}
//       <div style={{ padding: '8px 16px', background: '#fff', borderBottom: '1px solid #d1d1d1', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0, boxShadow: '0 1px 3px rgba(0,0,0,0.08)', zIndex: 20 }}>
//         <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
//           <span style={{ fontSize: 17, fontWeight: 700, color: '#005fb8' }}>Edit Payment / Receipt</span>
//           <div style={{ height: 20, width: 1, background: '#d1d1d1', margin: '0 8px' }} />
//           <div style={{ display: 'flex', alignItems: 'center', gap: 12, background: '#f3f3f3', padding: '4px 12px', borderRadius: 4, border: '1px solid #e5e7eb' }}>
//             <span style={{ fontSize: 11, fontWeight: 700, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Shortcuts:</span>
//             <span style={{ fontSize: 11, fontWeight: 500, color: '#374151' }}><kbd style={{ background: '#fff', border: '1px solid #d1d1d1', padding: '0 4px', borderRadius: 3, color: '#4b5563' }}>Alt + A</kbd> Auto-Allocate</span>
//             <span style={{ fontSize: 11, fontWeight: 500, color: '#374151' }}><kbd style={{ background: '#fff', border: '1px solid #d1d1d1', padding: '0 4px', borderRadius: 3, color: '#4b5563' }}>F2</kbd> Save</span>
//           </div>
//         </div>

//         <div style={{ display: 'flex', alignItems: 'center', gap: 24 }}>
//           {!showVoucherEdit ? (
//             <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
//               <span style={{ fontSize: 11, fontWeight: 700, color: '#005fb8', textTransform: 'uppercase', letterSpacing: '0.05em' }}>VOUCHER NO</span>
//               <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
//                 <input type="text" value={voucherNo} readOnly style={{ ...inputStyle, width: 128, textAlign: 'center', fontSize: 14, fontFamily: 'monospace', fontWeight: 800, background: '#eff6ff', color: '#1e40af', border: '1px solid #005fb8', paddingRight: 28 }} />
//                 <button onClick={() => { setShowVoucherEdit(true); const si = voucherNo.indexOf('-'); if (si > -1) { setVoucherPrefix(voucherNo.substring(0, si + 1)); setVoucherSeq(voucherNo.substring(si + 1)); } }} style={{ position: 'absolute', right: 4, color: '#005fb8', background: 'transparent', border: 'none', cursor: 'pointer', padding: 2 }}>
//                   <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" /></svg>
//                 </button>
//               </div>
//             </div>
//           ) : (
//             <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
//               <span style={{ fontSize: 11, fontWeight: 700, color: '#005fb8', textTransform: 'uppercase', letterSpacing: '0.05em' }}>SET VOUCHER</span>
//               <div style={{ display: 'flex', alignItems: 'center', border: '1px solid #60a5fa', borderRadius: 3, overflow: 'hidden', background: '#fff', height: 26 }}>
//                 <select value={voucherPrefix} onChange={(e) => setVoucherPrefix(e.target.value)} style={{ background: '#eff6ff', borderRight: '1px solid #bfdbfe', fontSize: 13, fontFamily: 'monospace', fontWeight: 700, color: '#005fb8', outline: 'none', padding: '0 4px', height: '100%', userSelect: 'text' }}>
//                   {['PMT-', 'RCT-', 'VCH-', 'ADV-'].map((p) => (<option key={p}>{p}</option>))}
//                 </select>
//                 <input type="text" value={voucherSeq} onChange={(e) => setVoucherSeq(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') saveVoucherNumber(); }} style={{ width: 80, fontSize: 14, fontFamily: 'monospace', fontWeight: 800, color: '#1f2937', outline: 'none', padding: '0 8px', height: '100%', userSelect: 'text' }} placeholder="0000" />
//                 <button onClick={saveVoucherNumber} style={{ background: '#dbeafe', color: '#005fb8', border: 'none', borderLeft: '1px solid #bfdbfe', padding: '0 8px', height: '100%', cursor: 'pointer', display: 'flex', alignItems: 'center' }}>
//                   <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>
//                 </button>
//                 <button onClick={() => setShowVoucherEdit(false)} style={{ background: '#f3f4f6', color: '#4b5563', border: 'none', borderLeft: '1px solid #d1d5db', padding: '0 8px', height: '100%', cursor: 'pointer', display: 'flex', alignItems: 'center' }}>
//                   <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
//                 </button>
//               </div>
//             </div>
//           )}
//         </div>
//       </div>

//       {/* Body - same structure as PaymentAdd */}
//       <div style={{ flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column', position: 'relative', zIndex: 10 }}>
//         {/* Top Form */}
//         <div style={{ background: '#fff', padding: 12, borderBottom: '1px solid #e5e7eb', flexShrink: 0, display: 'flex', gap: 16 }}>
//           <div style={{ width: '20%' }}>
//             <label style={{ ...labelStyle, color: '#005fb8' }}>Payment Against *</label>
//             <select value={paymentAgainst} onChange={(e) => setPaymentAgainst(e.target.value)} style={{ ...inputStyle, fontWeight: 600, color: '#1f2937', borderColor: '#005fb8' }}>
//               <option>Purchase Invoices</option>
//               <option>Credit Notes</option>
//               <option>Advance / On Account</option>
//             </select>
//           </div>

//           <div style={{ width: '30%' }}>
//             <label style={{ ...labelStyle, color: '#005fb8' }}>Party / Ledger Account</label>
//             <div style={{ position: 'relative' }}>
//               <input type="text" value={partySearch} onChange={(e) => { setPartySearch(e.target.value); if (e.target.value === '') setCurrentParty(''); }} onFocus={() => setPartyOpen(true)} onBlur={() => setTimeout(() => setPartyOpen(false), 150)} placeholder="Select Creditor/Debtor..." style={{ ...inputStyle, paddingRight: 24 }} />
//               <svg style={{ position: 'absolute', right: 6, top: 6, pointerEvents: 'none', color: '#9ca3af', width: 14, height: 14, transform: partyOpen ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
//               {partyOpen && (
//                 <div style={{ position: 'absolute', top: '100%', left: 0, right: 0, marginTop: 2, maxHeight: 200, overflowY: 'auto', background: '#fff', border: '1px solid #ccc', borderRadius: 3, boxShadow: '0 4px 12px rgba(0,0,0,0.15)', zIndex: 100 }}>
//                   <div onMouseDown={(e) => { e.preventDefault(); setCurrentParty(''); setPartySearch(''); setPartyOpen(false); }} style={{ padding: '6px 8px', fontSize: 13, color: '#6b7280', cursor: 'pointer', fontWeight: 600, background: '#f9fafb', borderBottom: '1px solid #f0f0f0' }}>-- Clear Selection --</div>
//                   {partyList.filter((p) => p.toLowerCase().includes(partySearch.toLowerCase())).map((p) => (
//                     <div key={p} onMouseDown={(e) => { e.preventDefault(); setCurrentParty(p); setPartySearch(p); setPartyOpen(false); }} style={{ padding: '6px 8px', fontSize: 13, color: '#333', cursor: 'pointer', borderBottom: '1px solid #f0f0f0' }}
//                       onMouseEnter={(e) => (e.currentTarget.style.background = '#f0f7ff')}
//                       onMouseLeave={(e) => (e.currentTarget.style.background = '#fff')}
//                     >{p}</div>
//                   ))}
//                 </div>
//               )}
//             </div>
//           </div>

//           <div style={{ width: '12%' }}>
//             <label style={{ ...labelStyle, color: '#005fb8' }}>Payment Date *</label>
//             <input type="date" value={pmtDate} onChange={(e) => setPmtDate(e.target.value)} style={inputStyle} />
//           </div>

//           <div style={{ width: '38%', display: 'flex', flexDirection: 'column' }}>
//             <label style={labelStyle}>Master Remark</label>
//             <textarea value={masterRemark} onChange={(e) => setMasterRemark(e.target.value)} placeholder="E.g., Final settlement..." style={{ ...inputStyle, height: '100%', minHeight: 50, resize: 'vertical' }} />
//           </div>
//         </div>

//         {/* Grids */}
//         <div style={{ flex: 1, overflowY: 'auto', background: '#e5e7eb', padding: 12, display: 'flex', flexDirection: 'column', gap: 16, paddingBottom: 48 }}>
//           {needsAllocation && (
//             <div style={{ background: '#fff', border: '1px solid #d1d1d1', borderRadius: 4, boxShadow: '0 1px 3px rgba(0,0,0,0.08)', display: 'flex', flexDirection: 'column', flexShrink: 0 }}>
//               <div style={{ background: '#f0f2f5', padding: '6px 12px', borderBottom: '1px solid #d1d1d1', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
//                 <span style={{ fontWeight: 600, fontSize: 13, color: '#1f2937' }}>1. Invoice Knock-off (Allocation)</span>
//                 <button onClick={autoAllocate} style={{ padding: '2px 10px', fontSize: 11, borderRadius: 3, cursor: 'pointer', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 6, height: 24, border: '1px solid #ccc', backgroundColor: '#fff', color: '#005fb8' }}>
//                   <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 14l-7 7m0 0l-7-7m7 7V3" /></svg>
//                   Auto-Allocate
//                 </button>
//               </div>
//               <div style={{ overflowX: 'auto', maxHeight: 220, overflowY: 'auto' }}>
//                 <table style={{ width: '100%', borderCollapse: 'collapse', whiteSpace: 'nowrap' }}>
//                   <thead>
//                     <tr>
//                       {['Inv Date', 'Inv No.', 'Party Name', 'Remarks / Ref', 'Total Amt', 'Pending', 'Status', 'Amount Settle'].map((h, i) => (
//                         <th key={h} style={{ background: i === 7 ? '#eff6ff' : '#f0f0f0', color: i === 7 ? '#005fb8' : '#333', fontSize: 12, fontWeight: 600, textAlign: [4, 5, 7].includes(i) ? 'right' : i === 6 ? 'center' : 'left', padding: '6px 10px', borderBottom: '1px solid #d1d1d1', borderRight: '1px solid #d1d1d1' }}>{h}</th>
//                       ))}
//                     </tr>
//                   </thead>
//                   <tbody>
//                     {!currentParty ? (
//                       <tr><td colSpan={8} style={{ textAlign: 'center', color: '#9ca3af', padding: 16, fontStyle: 'italic', fontSize: 13 }}>Select a party to view records.</td></tr>
//                     ) : allocRows.length === 0 ? (
//                       <tr><td colSpan={8} style={{ textAlign: 'center', color: '#9ca3af', padding: 16, fontStyle: 'italic', fontSize: 13 }}>No pending records found.</td></tr>
//                     ) : allocRows.map((item) => {
//                       const kv = parseFloat(knockoffVals[item.no] || '0') || 0;
//                       const isFullyPaid = kv === item.pending && item.pending > 0;
//                       const badge = getStatusBadge(item.dueDate, pmtDate);
//                       return (
//                         <tr key={item.no} style={{ borderBottom: '1px solid #eee', background: isFullyPaid ? '#ecfdf5' : '#fff' }}>
//                           <td style={{ padding: '4px 10px', fontSize: 13, borderRight: '1px solid #eee' }}>{item.date}</td>
//                           <td style={{ padding: '4px 10px', fontSize: 13, borderRight: '1px solid #eee', fontWeight: 500 }}>{item.no}</td>
//                           <td style={{ padding: '4px 10px', fontSize: 12, borderRight: '1px solid #eee', color: '#005fb8' }}>{item.party}</td>
//                           <td style={{ padding: '4px 10px', fontSize: 12, borderRight: '1px solid #eee', color: '#9ca3af' }}>{item.desc}</td>
//                           <td style={{ padding: '4px 10px', fontSize: 13, borderRight: '1px solid #eee', textAlign: 'right' }}>₹ {item.amt.toFixed(2)}</td>
//                           <td style={{ padding: '4px 10px', fontSize: 13, borderRight: '1px solid #eee', textAlign: 'right', color: '#dc2626', fontWeight: 700, cursor: 'pointer' }} onClick={() => setKnockoffVals((prev) => ({ ...prev, [item.no]: item.pending.toFixed(2) }))}>₹ {item.pending.toFixed(2)}</td>
//                           <td style={{ padding: '4px 10px', fontSize: 13, borderRight: '1px solid #eee', textAlign: 'center' }}>
//                             <span style={{ padding: '2px 8px', fontSize: 10, borderRadius: 999, fontWeight: 700, textTransform: 'uppercase', border: '1px solid' }} className={badge.cls}>{badge.label}</span>
//                           </td>
//                           <td style={{ padding: 0, background: 'rgba(239,246,255,0.3)' }}>
//                             <input type="number" value={knockoffVals[item.no] ?? '0.00'} min={0} step={0.01} onChange={(e) => { let v = parseFloat(e.target.value) || 0; if (v > item.pending) v = item.pending; setKnockoffVals((prev) => ({ ...prev, [item.no]: v.toFixed(2) })); }} style={{ ...gridInputStyle, textAlign: 'right', fontWeight: 700, color: '#005fb8', height: '100%', padding: '6px 4px' }}
//                               onFocus={(e) => { e.target.style.borderColor = '#005fb8'; e.target.style.background = '#fff'; }}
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

//           {/* Payment Modes Grid */}
//           <div style={{ background: '#fff', border: '1px solid #d1d1d1', borderRadius: 4, boxShadow: '0 1px 3px rgba(0,0,0,0.08)', display: 'flex', flexDirection: 'column', flexShrink: 0, flex: 1 }}>
//             <div style={{ background: '#f0f2f5', padding: '6px 12px', borderBottom: '1px solid #d1d1d1', display: 'flex', alignItems: 'center', gap: 8 }}>
//               <svg className="w-4 h-4" style={{ color: '#047857' }} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
//               <span style={{ fontWeight: 600, fontSize: 13, color: '#1f2937' }}>2. Payment / Receipt Modes (Multi-Split)</span>
//             </div>
//             <div style={{ overflowX: 'auto' }}>
//               <table style={{ width: '100%', borderCollapse: 'collapse', whiteSpace: 'nowrap' }}>
//                 <thead>
//                   <tr>
//                     {['#', 'Payment Mode', 'Amount', 'Inst / Ref No.', 'Inst Date', 'Bank / Drawn On', 'Delete'].map((h, i) => (
//                       <th key={h} style={{ background: i === 2 ? '#f0fdf4' : '#f0f0f0', color: i === 2 ? '#166534' : '#333', fontSize: 12, fontWeight: 600, textAlign: i === 0 || i === 6 ? 'center' : i === 2 ? 'right' : 'left', padding: '6px 10px', borderBottom: '1px solid #d1d1d1', borderRight: '1px solid #d1d1d1', width: i === 0 ? 40 : i === 1 ? 150 : i === 2 ? 130 : i === 3 ? 160 : i === 4 ? 130 : i === 6 ? 50 : 'auto' }}>{h}</th>
//                     ))}
//                   </tr>
//                 </thead>
//                 <tbody>
//                   {pmtRows.map((row, idx) => {
//                     const isCash = row.mode === 'Cash';
//                     const isCard = row.mode === 'Card';
//                     return (
//                       <tr key={row.id} style={{ borderBottom: '1px solid #e5e7eb' }}
//                         onMouseEnter={(e) => Array.from(e.currentTarget.children).forEach((td) => (td.style.backgroundColor = '#f2f7fd'))}
//                         onMouseLeave={(e) => Array.from(e.currentTarget.children).forEach((td) => (td.style.backgroundColor = ''))}
//                       >
//                         <td style={{ textAlign: 'center', padding: '4px 10px', fontSize: 11, fontWeight: 700, color: '#6b7280', borderRight: '1px solid #eee' }}>{idx + 1}</td>
//                         <td style={{ padding: 0, borderRight: '1px solid #eee' }}>
//                           <select value={row.mode} onChange={(e) => updatePmtRow(row.id, 'mode', e.target.value)} style={{ width: '100%', border: '1px solid transparent', background: 'transparent', padding: '2px 4px', fontSize: 12, height: 22, outline: 'none', fontWeight: 500, color: '#005fb8', cursor: 'pointer', userSelect: 'text' }}>
//                             {['Bank Transfer', 'Cash', 'Cheque', 'PDC', 'Card'].map((m) => (<option key={m}>{m}</option>))}
//                           </select>
//                         </td>
//                         <td style={{ padding: 0, background: 'rgba(240,253,244,0.3)', borderRight: '1px solid #eee' }}>
//                           <input type="number" value={row.amount} min={0} step={0.01} onChange={(e) => updatePmtRow(row.id, 'amount', e.target.value)} style={{ ...gridInputStyle, textAlign: 'right', fontWeight: 700, color: '#047857', height: '100%', padding: '6px 4px' }}
//                             onFocus={(e) => { e.target.style.borderColor = '#005fb8'; e.target.style.background = '#fff'; }}
//                             onBlur={(e) => { e.target.style.borderColor = 'transparent'; e.target.style.background = 'transparent'; }}
//                           />
//                         </td>
//                         <td style={{ padding: 0, background: isCash ? '#fafafa' : 'transparent', borderRight: '1px solid #eee' }}>
//                           <input type="text" value={row.ref} disabled={isCash} onChange={(e) => updatePmtRow(row.id, 'ref', e.target.value)} placeholder="Ref No." style={{ ...gridInputStyle, textTransform: 'uppercase', color: isCash ? '#9ca3af' : '#374151', height: '100%', padding: '6px 4px' }}
//                             onFocus={(e) => { if (!isCash) { e.target.style.borderColor = '#005fb8'; e.target.style.background = '#fff'; } }}
//                             onBlur={(e) => { e.target.style.borderColor = 'transparent'; e.target.style.background = 'transparent'; }}
//                           />
//                         </td>
//                         <td style={{ padding: 0, background: isCash ? '#fafafa' : 'transparent', borderRight: '1px solid #eee' }}>
//                           <input type="date" value={row.instDate} disabled={isCash} onChange={(e) => updatePmtRow(row.id, 'instDate', e.target.value)} style={{ ...gridInputStyle, color: row.mode === 'PDC' ? '#dc2626' : isCash ? '#9ca3af' : '#4b5563', fontWeight: row.mode === 'PDC' ? 700 : 400, height: '100%', padding: '6px 4px' }}
//                             onFocus={(e) => { if (!isCash) { e.target.style.borderColor = '#005fb8'; e.target.style.background = '#fff'; } }}
//                             onBlur={(e) => { e.target.style.borderColor = 'transparent'; e.target.style.background = 'transparent'; }}
//                           />
//                         </td>
//                         <td style={{ padding: 0, background: (isCash || isCard) ? '#fafafa' : 'transparent', borderRight: '1px solid #eee' }}>
//                           <input type="text" value={row.bank} disabled={isCash || isCard} onChange={(e) => updatePmtRow(row.id, 'bank', e.target.value)} placeholder="Bank Name" style={{ ...gridInputStyle, color: (isCash || isCard) ? '#9ca3af' : '#374151', height: '100%', padding: '6px 4px' }}
//                             onFocus={(e) => { if (!isCash && !isCard) { e.target.style.borderColor = '#005fb8'; e.target.style.background = '#fff'; } }}
//                             onBlur={(e) => { e.target.style.borderColor = 'transparent'; e.target.style.background = 'transparent'; }}
//                           />
//                         </td>
//                         <td style={{ textAlign: 'center', borderRight: '1px solid #eee' }}>
//                           <button onClick={() => deletePmtRow(row.id)} style={{ padding: 4, color: '#ef4444', borderRadius: 3, cursor: 'pointer', border: 'none', background: 'transparent', display: 'inline-flex', justifyContent: 'center', alignItems: 'center' }}
//                             onMouseEnter={(e) => { e.currentTarget.style.background = '#fee2e2'; }}
//                             onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; }}
//                           >
//                             <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
//                           </button>
//                         </td>
//                       </tr>
//                     );
//                   })}
//                 </tbody>
//               </table>
//             </div>
//             <div style={{ padding: '4px 8px', borderTop: '1px solid #e5e7eb', background: '#f9fafb', display: 'flex' }}>
//               <button onClick={addPmtRow} style={{ padding: '2px 10px', fontSize: 11, borderRadius: 3, cursor: 'pointer', height: 24, border: '1px solid #ccc', backgroundColor: '#fff', color: '#6b7280', marginLeft: 4 }}>+ Add Split Mode Row</button>
//             </div>
//           </div>
//         </div>

//         {/* Footer */}
//         <div style={{ background: '#fff', borderTop: '1px solid #d1d1d1', flexShrink: 0, display: 'flex', height: 72 }}>
//           <div style={{ width: '50%', padding: 12, borderRight: '1px solid #e5e7eb', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
//             <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 13 }}>
//               <span style={{ color: '#6b7280', fontWeight: 500 }}>Ledger Posting Status:</span>
//               <div style={{ padding: '4px 12px', borderRadius: 4, fontWeight: 700, border: '1px solid', fontSize: 13 }} className={validation.blockCls}>
//                 {validation.statusLabel} {validation.unalloc}
//               </div>
//             </div>
//           </div>
//           <div style={{ width: '50%', padding: '8px 16px', background: '#f9fafb', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
//             <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
//               {needsAllocation && (
//                 <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, color: '#6b7280' }}>
//                   <span>Total Allocated:</span>
//                   <span style={{ fontWeight: 700, color: '#005fb8', width: 96, textAlign: 'right' }}>₹ {totKnock.toFixed(2)}</span>
//                 </div>
//               )}
//               <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, color: '#6b7280' }}>
//                 <span>Total Paid/Received:</span>
//                 <span style={{ fontWeight: 700, color: '#047857', width: 96, textAlign: 'right' }}>₹ {totPay.toFixed(2)}</span>
//               </div>
//             </div>
//             <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
//               <span style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase' }} className={validation.msgCls}>{validation.msg}</span>
//               <div style={{ height: 32, width: 1, background: '#d1d1d1', margin: '0 4px' }} />
//               <button onClick={onClose} style={{ padding: '4px 14px', fontSize: 12, borderRadius: 3, cursor: 'pointer', fontWeight: 600, height: 28, border: '1px solid #ccc', backgroundColor: '#fff', color: '#4b5563' }}>Cancel</button>
//               <button onClick={handleSave} disabled={isSaveDisabled()} style={{ padding: '4px 24px', fontSize: 12, borderRadius: 3, cursor: isSaveDisabled() ? 'not-allowed' : 'pointer', fontWeight: 500, height: 28, border: '1px solid transparent', backgroundColor: isSaveDisabled() ? '#93c5fd' : '#005fb8', color: 'white', opacity: isSaveDisabled() ? 0.7 : 1 }}>Update (F2)</button>
//             </div>
//           </div>
//         </div>
//       </div>
//     </div>
//   );
// }


// import React, { useState, useEffect } from 'react';

// const dbInvoices = [
//   { party: 'Global Imaging & Spares', date: '12/04/2026', dueDate: '28/05/2026', no: 'PI-26-0422', desc: 'HP P1108 formatter boards', amt: 14500, pending: 14500 },
//   { party: 'PrintTech Refurbished Solutions', date: '28/04/2026', dueDate: '10/06/2026', no: 'PI-26-0518', desc: 'Refurbished Printers Bulk', amt: 35000, pending: 12000 },
//   { party: 'PrintTech Refurbished Solutions', date: '15/05/2026', dueDate: '02/06/2026', no: 'PI-26-0610', desc: 'Toner & Cartridge parts', amt: 8200, pending: 8200 },
// ];

// const dbCreditNotes = [
//   { party: 'Global Imaging & Spares', date: '10/05/2026', dueDate: '15/06/2026', no: 'CN-V-102', desc: 'Return: Faulty HP P1108 logic board', amt: 2500, pending: 2500 },
//   { party: 'PrintTech Refurbished Solutions', date: '12/05/2026', dueDate: '30/05/2026', no: 'CN-V-105', desc: 'Return: Canon LBP 2900b fuser unit', amt: 4800, pending: 4800 },
//   { party: 'Tech Innovators (Customer)', date: '20/05/2026', dueDate: '02/06/2026', no: 'CN-C-309', desc: 'Sales Return: Refurbished Unit Issue', amt: 6500, pending: 6500 },
// ];

// const partyList = ['Global Imaging & Spares', 'PrintTech Refurbished Solutions', 'Tech Innovators (Customer)'];

// const PAYMENT_MODES = ['Bank Transfer', 'Cash', 'Cheque', 'PDC', 'Debit Card', 'Credit Card'];

// function getStatusBadge(dueDateStr, pmtDateStr) {
//   const dp = dueDateStr.split('/');
//   const dueDateObj = new Date(dp[2], dp[1] - 1, dp[0]);
//   const pmtDateObj = pmtDateStr ? new Date(pmtDateStr) : new Date();
//   const diffTime = Math.ceil((dueDateObj - pmtDateObj) / (1000 * 60 * 60 * 24));
//   const absDays = Math.abs(diffTime);
//   let val = absDays, unit = 'D';
//   if (absDays >= 365) { val = Math.floor(absDays / 365); unit = 'Y'; }
//   else if (absDays >= 30) { val = Math.floor(absDays / 30); unit = 'M'; }
//   const formattedTime = `${val} - ${unit}`;
//   if (diffTime < 0) return { label: `Overdue ${formattedTime}`, color: '#b91c1c', bg: '#fef2f2', border: '#fecaca' };
//   if (diffTime === 0) return { label: 'Due Today', color: '#92400e', bg: '#fffbeb', border: '#fde68a' };
//   return { label: `Due in ${formattedTime}`, color: '#005fb8', bg: '#eff6ff', border: '#bfdbfe' };
// }

// function getModeConfig(mode) {
//   switch (mode) {
//     case 'Cash':
//       return { refDisabled: true, dateDisabled: true, bankDisabled: true, bankValue: 'Cash Ledger', bankPlaceholder: 'Cash Ledger' };
//     case 'Debit Card':
//       return { refDisabled: false, dateDisabled: false, bankDisabled: false, bankValue: '', bankPlaceholder: 'Bank Name (Debit)' };
//     case 'Credit Card':
//       return { refDisabled: false, dateDisabled: false, bankDisabled: true, bankValue: 'Credit Card A/c', bankPlaceholder: 'Credit Card A/c' };
//     default:
//       return { refDisabled: false, dateDisabled: false, bankDisabled: false, bankValue: '', bankPlaceholder: 'Bank Name' };
//   }
// }

// const inputStyle = {
//   width: '100%', border: '1px solid #ccc', borderRadius: 3, padding: '4px 8px',
//   fontSize: 13, outline: 'none', backgroundColor: '#fff', height: 26, userSelect: 'text',
// };

// const labelStyle = {
//   display: 'block', fontSize: 11, color: '#555', marginBottom: 2, fontWeight: 600,
// };

// const gridInputStyle = {
//   width: '100%', border: '1px solid transparent', background: 'transparent',
//   padding: '2px 4px', fontSize: 12, height: '100%', outline: 'none',
//   borderRadius: 2, userSelect: 'text', boxSizing: 'border-box',
// };

// export default function PaymentUpdate({ voucher, onClose, onSave }) {
//   const [voucherNo, setVoucherNo] = useState(voucher.voucherNo);
//   const [showVoucherEdit, setShowVoucherEdit] = useState(false);
//   const [voucherPrefix, setVoucherPrefix] = useState('PMT-');
//   const [voucherSeq, setVoucherSeq] = useState('');
//   const [paymentAgainst, setPaymentAgainst] = useState('Purchase Invoices');
//   const [partySearch, setPartySearch] = useState(voucher.party || '');
//   const [partyOpen, setPartyOpen] = useState(false);
//   const [currentParty, setCurrentParty] = useState(voucher.party || '');
//   const [pmtDate, setPmtDate] = useState('2026-06-02');
//   const [masterRemark, setMasterRemark] = useState('');
//   const [allocRows, setAllocRows] = useState([]);
//   const [pmtRows, setPmtRows] = useState([
//     { id: 1, mode: 'Bank Transfer', amount: String(voucher.paidAmt || '0.00'), ref: '', instDate: '2026-06-02', bank: '' },
//   ]);
//   const [knockoffVals, setKnockoffVals] = useState({});

//   const needsAllocation = paymentAgainst === 'Purchase Invoices' || paymentAgainst === 'Credit Notes';

//   useEffect(() => {
//     renderAllocationRows();
//   }, [paymentAgainst, currentParty, pmtDate]);

//   useEffect(() => {
//     const handler = (e) => {
//       if (e.key === 'Escape') onClose();
//       if (e.key === 'F2') { e.preventDefault(); if (!isSaveDisabled()) handleSave(); }
//       if (e.altKey && (e.key === 'a' || e.key === 'A')) { e.preventDefault(); autoAllocate(); }
//     };
//     window.addEventListener('keydown', handler);
//     return () => window.removeEventListener('keydown', handler);
//   }, [allocRows, pmtRows, knockoffVals, needsAllocation]);

//   function renderAllocationRows() {
//     if (!currentParty) { setAllocRows([]); return; }
//     const src = paymentAgainst === 'Credit Notes' ? dbCreditNotes : dbInvoices;
//     setAllocRows(src.filter((i) => i.party === currentParty));
//     setKnockoffVals({});
//   }

//   function getTotKnock() {
//     return allocRows.reduce((sum, item) => sum + (parseFloat(knockoffVals[item.no] || '0') || 0), 0);
//   }

//   function getTotPay() {
//     return pmtRows.reduce((sum, r) => sum + (parseFloat(r.amount) || 0), 0);
//   }

//   function getValidation() {
//     const totPay = getTotPay();
//     const totKnock = getTotKnock();
//     if (!needsAllocation) {
//       return { msg: 'Ready to Post', msgColor: '#005fb8', blockBg: '#eff6ff', blockBorder: '#bfdbfe', blockColor: '#005fb8', unalloc: `₹ ${totPay.toFixed(2)}`, statusLabel: `Total ${paymentAgainst}:`, disabled: totPay <= 0 };
//     }
//     const diff = totPay - totKnock;
//     if (diff > 0) return { msg: 'Advance Included', msgColor: '#005fb8', blockBg: '#eff6ff', blockBorder: '#bfdbfe', blockColor: '#005fb8', unalloc: `₹ ${diff.toFixed(2)}`, statusLabel: 'Unallocated Balance:', disabled: false };
//     if (diff < 0) return { msg: 'Under-Allocated!', msgColor: '#dc2626', blockBg: '#fef2f2', blockBorder: '#fecaca', blockColor: '#b91c1c', unalloc: `Negative (₹ ${Math.abs(diff).toFixed(2)})`, statusLabel: 'Unallocated Balance:', disabled: true };
//     return { msg: 'Balanced', msgColor: '#047857', blockBg: '#f3f4f6', blockBorder: '#e5e7eb', blockColor: '#374151', unalloc: '₹ 0.00', statusLabel: 'Unallocated Balance:', disabled: totPay === 0 };
//   }

//   function isSaveDisabled() { return getValidation().disabled; }

//   function autoAllocate() {
//     let available = getTotPay();
//     if (available <= 0) { alert('Enter an Amount first.'); return; }
//     const newVals = {};
//     allocRows.forEach((item) => {
//       if (available >= item.pending) { newVals[item.no] = item.pending.toFixed(2); available -= item.pending; }
//       else if (available > 0) { newVals[item.no] = available.toFixed(2); available = 0; }
//       else { newVals[item.no] = '0.00'; }
//     });
//     setKnockoffVals(newVals);
//   }

//   function addPmtRow() {
//     const cfg = getModeConfig('Bank Transfer');
//     setPmtRows((prev) => [...prev, { id: Date.now(), mode: 'Bank Transfer', amount: '0.00', ref: '', instDate: pmtDate, bank: cfg.bankValue }]);
//   }

//   function deletePmtRow(id) {
//     setPmtRows((prev) => {
//       if (prev.length <= 1) return prev.map((r) => r.id === id ? { ...r, amount: '0.00' } : r);
//       return prev.filter((r) => r.id !== id);
//     });
//   }

//   function updatePmtRow(id, field, value) {
//     setPmtRows((prev) => prev.map((r) => {
//       if (r.id !== id) return r;
//       const updated = { ...r, [field]: value };
//       if (field === 'mode') {
//         const cfg = getModeConfig(value);
//         updated.bank = cfg.bankValue;
//         if (cfg.dateDisabled) updated.instDate = '';
//         else if (!updated.instDate) updated.instDate = pmtDate;
//         if (cfg.refDisabled) updated.ref = '';
//       }
//       return updated;
//     }));
//   }

//   function saveVoucherNumber() {
//     setVoucherNo(voucherPrefix + voucherSeq);
//     setShowVoucherEdit(false);
//   }

//   function handleSave() {
//     onSave({ ...voucher, voucherNo, party: currentParty, pmtDate, masterRemark, paidAmt: getTotPay() });
//   }

//   const validation = getValidation();
//   const totKnock = getTotKnock();
//   const totPay = getTotPay();

//   return (
//     <div style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', background: '#f0f2f5', zIndex: 30, display: 'flex', flexDirection: 'column', fontFamily: 'system-ui,-apple-system,"Segoe UI",Roboto,Helvetica,Arial,sans-serif' }}>

//       {/* ── HEADER ── */}
//       <div style={{ padding: '8px 16px', background: '#fff', borderBottom: '1px solid #d1d1d1', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0, boxShadow: '0 1px 3px rgba(0,0,0,0.08)', zIndex: 20 }}>
//         <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
//           <span style={{ fontSize: 17, fontWeight: 700, color: '#005fb8' }}>Edit Payment / Receipt</span>
//           <div style={{ height: 20, width: 1, background: '#d1d1d1' }} />
//           <div style={{ display: 'flex', alignItems: 'center', gap: 12, background: '#f3f3f3', padding: '4px 12px', borderRadius: 4, border: '1px solid #e5e7eb' }}>
//             <span style={{ fontSize: 11, fontWeight: 700, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Shortcuts:</span>
//             <span style={{ fontSize: 11, color: '#374151' }}><kbd style={{ background: '#fff', border: '1px solid #d1d1d1', padding: '0 4px', borderRadius: 3, color: '#4b5563' }}>Alt+A</kbd> Auto-Allocate</span>
//             <span style={{ fontSize: 11, color: '#374151' }}><kbd style={{ background: '#fff', border: '1px solid #d1d1d1', padding: '0 4px', borderRadius: 3, color: '#4b5563' }}>F2</kbd> Save</span>
//           </div>
//         </div>

//         {/* Voucher Number */}
//         {!showVoucherEdit ? (
//           <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
//             <span style={{ fontSize: 11, fontWeight: 700, color: '#005fb8', textTransform: 'uppercase', letterSpacing: '0.05em' }}>VOUCHER NO</span>
//             <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
//               <input type="text" value={voucherNo} readOnly style={{ ...inputStyle, width: 128, textAlign: 'center', fontSize: 14, fontFamily: 'monospace', fontWeight: 800, background: '#eff6ff', color: '#1e40af', border: '1px solid #005fb8', paddingRight: 28 }} />
//               <button onClick={() => { setShowVoucherEdit(true); const si = voucherNo.indexOf('-'); if (si > -1) { setVoucherPrefix(voucherNo.substring(0, si + 1)); setVoucherSeq(voucherNo.substring(si + 1)); } }} style={{ position: 'absolute', right: 4, color: '#005fb8', background: 'transparent', border: 'none', cursor: 'pointer', padding: 2, display: 'flex', alignItems: 'center' }}>
//                 <svg width="14" height="14" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" /></svg>
//               </button>
//             </div>
//           </div>
//         ) : (
//           <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
//             <span style={{ fontSize: 11, fontWeight: 700, color: '#005fb8', textTransform: 'uppercase', letterSpacing: '0.05em' }}>SET VOUCHER</span>
//             <div style={{ display: 'flex', alignItems: 'center', border: '1px solid #60a5fa', borderRadius: 3, overflow: 'hidden', background: '#fff', height: 26 }}>
//               <select value={voucherPrefix} onChange={(e) => setVoucherPrefix(e.target.value)} style={{ background: '#eff6ff', borderRight: '1px solid #bfdbfe', fontSize: 13, fontFamily: 'monospace', fontWeight: 700, color: '#005fb8', outline: 'none', padding: '0 4px', height: '100%', userSelect: 'text' }}>
//                 {['PMT-', 'RCT-', 'VCH-', 'ADV-'].map((p) => <option key={p}>{p}</option>)}
//               </select>
//               <input type="text" value={voucherSeq} onChange={(e) => setVoucherSeq(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') saveVoucherNumber(); }} style={{ width: 80, fontSize: 14, fontFamily: 'monospace', fontWeight: 800, color: '#1f2937', outline: 'none', padding: '0 8px', height: '100%', userSelect: 'text' }} placeholder="0000" />
//               <button onClick={saveVoucherNumber} style={{ background: '#dbeafe', color: '#005fb8', border: 'none', borderLeft: '1px solid #bfdbfe', padding: '0 8px', height: '100%', cursor: 'pointer', display: 'flex', alignItems: 'center' }}>
//                 <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>
//               </button>
//               <button onClick={() => setShowVoucherEdit(false)} style={{ background: '#f3f4f6', color: '#4b5563', border: 'none', borderLeft: '1px solid #d1d5db', padding: '0 8px', height: '100%', cursor: 'pointer', display: 'flex', alignItems: 'center' }}>
//                 <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
//               </button>
//             </div>
//           </div>
//         )}
//       </div>

//       {/* ── BODY ── */}
//       <div style={{ flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>

//         {/* Top Form */}
//         <div style={{ background: '#fff', padding: 12, borderBottom: '1px solid #e5e7eb', flexShrink: 0, display: 'flex', gap: 16 }}>
//           <div style={{ width: '20%' }}>
//             <label style={{ ...labelStyle, color: '#005fb8' }}>Payment Against *</label>
//             <select value={paymentAgainst} onChange={(e) => setPaymentAgainst(e.target.value)} style={{ ...inputStyle, fontWeight: 600, color: '#1f2937', borderColor: '#005fb8', backgroundColor: 'rgba(239,246,255,0.3)' }}>
//               <option>Purchase Invoices</option>
//               <option>Credit Notes</option>
//               <option>Advance / On Account</option>
//             </select>
//           </div>

//           <div style={{ width: '30%', position: 'relative' }}>
//             <label style={{ ...labelStyle, color: '#005fb8' }}>Party / Ledger Account</label>
//             <div style={{ position: 'relative' }}>
//               <input type="text" value={partySearch}
//                 onChange={(e) => { setPartySearch(e.target.value); if (e.target.value === '') setCurrentParty(''); }}
//                 onFocus={() => setPartyOpen(true)}
//                 onBlur={() => setTimeout(() => setPartyOpen(false), 150)}
//                 placeholder="Select Creditor/Debtor..."
//                 style={{ ...inputStyle, paddingRight: 24 }}
//               />
//               <svg style={{ position: 'absolute', right: 6, top: 6, pointerEvents: 'none', color: '#9ca3af', width: 14, height: 14, transform: partyOpen ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
//               {partyOpen && (
//                 <div style={{ position: 'absolute', top: '100%', left: 0, right: 0, marginTop: 2, maxHeight: 200, overflowY: 'auto', background: '#fff', border: '1px solid #ccc', borderRadius: 3, boxShadow: '0 4px 12px rgba(0,0,0,0.15)', zIndex: 100 }}>
//                   <div onMouseDown={(e) => { e.preventDefault(); setCurrentParty(''); setPartySearch(''); setPartyOpen(false); }} style={{ padding: '6px 8px', fontSize: 13, color: '#6b7280', cursor: 'pointer', fontWeight: 600, background: '#f9fafb', borderBottom: '1px solid #f0f0f0' }}>-- Clear Selection --</div>
//                   {partyList.filter((p) => p.toLowerCase().includes(partySearch.toLowerCase())).map((p) => (
//                     <div key={p}
//                       onMouseDown={(e) => { e.preventDefault(); setCurrentParty(p); setPartySearch(p); setPartyOpen(false); }}
//                       style={{ padding: '6px 8px', fontSize: 13, color: '#333', cursor: 'pointer', borderBottom: '1px solid #f0f0f0' }}
//                       onMouseEnter={(e) => (e.currentTarget.style.background = '#f0f7ff')}
//                       onMouseLeave={(e) => (e.currentTarget.style.background = '#fff')}
//                     >{p}</div>
//                   ))}
//                 </div>
//               )}
//             </div>
//           </div>

//           <div style={{ width: '12%' }}>
//             <label style={{ ...labelStyle, color: '#005fb8' }}>Payment Date *</label>
//             <input type="date" value={pmtDate} onChange={(e) => setPmtDate(e.target.value)} style={{ ...inputStyle, fontWeight: 500 }} />
//           </div>

//           <div style={{ width: '38%', display: 'flex', flexDirection: 'column' }}>
//             <label style={labelStyle}>Master Remark</label>
//             <textarea value={masterRemark} onChange={(e) => setMasterRemark(e.target.value)} placeholder="E.g., Final settlement..." style={{ ...inputStyle, height: '100%', minHeight: 50, resize: 'vertical' }} />
//           </div>
//         </div>

//         {/* Grids */}
//         <div style={{ flex: 1, overflowY: 'auto', background: '#e5e7eb', padding: 12, display: 'flex', flexDirection: 'column', gap: 16, paddingBottom: 48 }}>

//           {/* Allocation Grid */}
//           {needsAllocation && (
//             <div style={{ background: '#fff', border: '1px solid #d1d1d1', borderRadius: 4, boxShadow: '0 1px 3px rgba(0,0,0,0.08)', display: 'flex', flexDirection: 'column', flexShrink: 0 }}>
//               <div style={{ background: '#f0f2f5', padding: '6px 12px', borderBottom: '1px solid #d1d1d1', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderRadius: '4px 4px 0 0' }}>
//                 <span style={{ fontWeight: 600, fontSize: 13, color: '#1f2937' }}>1. Invoice Knock-off (Allocation)</span>
//                 <button onClick={autoAllocate} style={{ padding: '2px 10px', fontSize: 11, borderRadius: 3, cursor: 'pointer', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 6, height: 24, border: '1px solid #ccc', backgroundColor: '#fff', color: '#005fb8' }}>
//                   <svg width="14" height="14" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 14l-7 7m0 0l-7-7m7 7V3" /></svg>
//                   Auto-Allocate
//                 </button>
//               </div>
//               <div style={{ overflowX: 'auto', maxHeight: 220, overflowY: 'auto' }}>
//                 <table style={{ width: '100%', borderCollapse: 'collapse', whiteSpace: 'nowrap' }}>
//                   <thead>
//                     <tr>
//                       {[
//                         { label: 'Inv Date', w: 100, align: 'left' },
//                         { label: 'Inv No.', w: 130, align: 'left' },
//                         { label: 'Party Name', w: 200, align: 'left' },
//                         { label: 'Remarks / Ref', w: 150, align: 'left' },
//                         { label: 'Total Amt', w: 100, align: 'right' },
//                         { label: 'Pending', w: 100, align: 'right' },
//                         { label: 'Status', w: 120, align: 'center' },
//                         { label: 'Amount Settle', w: 120, align: 'right', highlight: true },
//                       ].map((col) => (
//                         <th key={col.label} style={{ position: 'sticky', top: 0, background: col.highlight ? '#eff6ff' : '#f0f0f0', color: col.highlight ? '#005fb8' : '#333', fontSize: 12, fontWeight: 600, textAlign: col.align, padding: '6px 10px', borderBottom: '1px solid #d1d1d1', borderRight: '1px solid #d1d1d1', width: col.w, zIndex: 5 }}>{col.label}</th>
//                       ))}
//                     </tr>
//                   </thead>
//                   <tbody>
//                     {!currentParty ? (
//                       <tr><td colSpan={8} style={{ textAlign: 'center', color: '#9ca3af', padding: 16, fontStyle: 'italic', fontSize: 13 }}>Select a party to view records.</td></tr>
//                     ) : allocRows.length === 0 ? (
//                       <tr><td colSpan={8} style={{ textAlign: 'center', color: '#9ca3af', padding: 16, fontStyle: 'italic', fontSize: 13 }}>No pending records found.</td></tr>
//                     ) : allocRows.map((item) => {
//                       const kv = parseFloat(knockoffVals[item.no] || '0') || 0;
//                       const isFullyPaid = kv === item.pending && item.pending > 0;
//                       const badge = getStatusBadge(item.dueDate, pmtDate);
//                       const rowBg = isFullyPaid ? '#ecfdf5' : '#fff';
//                       return (
//                         <tr key={item.no}
//                           onMouseEnter={(e) => { if (!isFullyPaid) Array.from(e.currentTarget.children).forEach((td) => (td.style.backgroundColor = '#f2f7fd')); }}
//                           onMouseLeave={(e) => { if (!isFullyPaid) Array.from(e.currentTarget.children).forEach((td) => (td.style.backgroundColor = '')); }}
//                         >
//                           <td style={{ padding: '4px 10px', fontSize: 13, borderBottom: '1px solid #eee', borderRight: '1px solid #eee', background: rowBg }}>{item.date}</td>
//                           <td style={{ padding: '4px 10px', fontSize: 13, borderBottom: '1px solid #eee', borderRight: '1px solid #eee', fontWeight: 500, color: isFullyPaid ? '#047857' : '#1f2937', background: rowBg }}>{item.no}</td>
//                           <td style={{ padding: '4px 10px', fontSize: 12, borderBottom: '1px solid #eee', borderRight: '1px solid #eee', color: '#005fb8', background: rowBg }}>{item.party}</td>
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
//                           <td style={{ padding: 0, background: isFullyPaid ? '#d1fae5' : 'rgba(239,246,255,0.4)', borderBottom: '1px solid #eee' }}>
//                             <input type="number" value={knockoffVals[item.no] ?? '0.00'} min={0} step={0.01}
//                               onChange={(e) => { let v = parseFloat(e.target.value) || 0; if (v > item.pending) v = item.pending; setKnockoffVals((prev) => ({ ...prev, [item.no]: v.toFixed(2) })); }}
//                               style={{ ...gridInputStyle, textAlign: 'right', fontWeight: 700, color: '#005fb8', padding: '5px 8px' }}
//                               onFocus={(e) => { e.target.style.borderColor = '#005fb8'; e.target.style.background = '#fff'; }}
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

//           {/* Payment Modes Grid */}
//           <div style={{ background: '#fff', border: '1px solid #d1d1d1', borderRadius: 4, boxShadow: '0 1px 3px rgba(0,0,0,0.08)', display: 'flex', flexDirection: 'column', flexShrink: 0 }}>
//             <div style={{ background: '#f0f2f5', padding: '6px 12px', borderBottom: '1px solid #d1d1d1', display: 'flex', alignItems: 'center', gap: 8, borderRadius: '4px 4px 0 0' }}>
//               <svg width="16" height="16" style={{ color: '#047857' }} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
//               <span style={{ fontWeight: 600, fontSize: 13, color: '#1f2937' }}>
//                 {needsAllocation ? '2. Payment / Receipt Modes (Multi-Split)' : 'Payment Details (Multi-Split)'}
//               </span>
//             </div>
//             <div style={{ overflowX: 'auto' }}>
//               <table style={{ width: '100%', borderCollapse: 'collapse', whiteSpace: 'nowrap' }}>
//                 <thead>
//                   <tr>
//                     {[
//                       { label: '#', w: 40, align: 'center', bg: '#f0f0f0', color: '#333' },
//                       { label: 'Payment Mode', w: 150, align: 'left', bg: '#f0f0f0', color: '#333' },
//                       { label: 'Amount', w: 130, align: 'right', bg: '#f0fdf4', color: '#166534' },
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
//                   {pmtRows.map((row, idx) => (
//                     <UpdatePmtRow key={row.id} row={row} idx={idx} pmtDate={pmtDate} onUpdate={updatePmtRow} onDelete={deletePmtRow} />
//                   ))}
//                 </tbody>
//               </table>
//             </div>
//             <div style={{ padding: '4px 8px', borderTop: '1px solid #e5e7eb', background: '#f9fafb', display: 'flex' }}>
//               <button onClick={addPmtRow} style={{ padding: '2px 10px', fontSize: 11, borderRadius: 3, cursor: 'pointer', height: 24, border: '1px solid #ccc', backgroundColor: '#fff', color: '#6b7280', marginLeft: 4 }}>+ Add Split Mode Row</button>
//             </div>
//           </div>
//         </div>

//         {/* ── FOOTER ── */}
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
//                   <span style={{ fontWeight: 700, color: '#005fb8', width: 96, textAlign: 'right' }}>₹ {totKnock.toFixed(2)}</span>
//                 </div>
//               )}
//               <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, color: '#6b7280' }}>
//                 <span>Total Paid/Received:</span>
//                 <span style={{ fontWeight: 700, color: '#047857', width: 96, textAlign: 'right' }}>₹ {totPay.toFixed(2)}</span>
//               </div>
//             </div>
//             <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
//               <span style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', color: validation.msgColor }}>{validation.msg}</span>
//               <div style={{ height: 32, width: 1, background: '#d1d1d1', margin: '0 4px' }} />
//               <button onClick={onClose} style={{ padding: '4px 14px', fontSize: 12, borderRadius: 3, cursor: 'pointer', fontWeight: 600, height: 28, border: '1px solid #ccc', backgroundColor: '#fff', color: '#4b5563' }}
//                 onMouseEnter={(e) => (e.currentTarget.style.background = '#f0f0f0')}
//                 onMouseLeave={(e) => (e.currentTarget.style.background = '#fff')}
//               >Cancel</button>
//               <button onClick={handleSave} disabled={isSaveDisabled()}
//                 style={{ padding: '4px 24px', fontSize: 12, borderRadius: 3, cursor: isSaveDisabled() ? 'not-allowed' : 'pointer', fontWeight: 500, height: 28, border: '1px solid transparent', backgroundColor: isSaveDisabled() ? '#93c5fd' : '#005fb8', color: 'white', opacity: isSaveDisabled() ? 0.7 : 1 }}
//                 onMouseEnter={(e) => { if (!isSaveDisabled()) e.currentTarget.style.backgroundColor = '#00509e'; }}
//                 onMouseLeave={(e) => { if (!isSaveDisabled()) e.currentTarget.style.backgroundColor = '#005fb8'; }}
//               >Update (F2)</button>
//             </div>
//           </div>
//         </div>
//       </div>
//     </div>
//   );
// }

// function UpdatePmtRow({ row, idx, pmtDate, onUpdate, onDelete }) {
//   const cfg = getModeConfig(row.mode);
//   const [hovered, setHovered] = useState(false);

//   return (
//     <tr
//       style={{ borderBottom: '1px solid #e5e7eb', background: hovered ? '#f2f7fd' : '#fff', transition: 'background 0.1s' }}
//       onMouseEnter={() => setHovered(true)}
//       onMouseLeave={() => setHovered(false)}
//     >
//       <td style={{ textAlign: 'center', padding: '4px 10px', fontSize: 11, fontWeight: 700, color: '#6b7280', borderRight: '1px solid #eee', width: 40 }}>{idx + 1}</td>

//       <td style={{ padding: 0, borderRight: '1px solid #eee' }}>
//         <select value={row.mode} onChange={(e) => onUpdate(row.id, 'mode', e.target.value)}
//           style={{ width: '100%', border: '1px solid transparent', background: 'transparent', padding: '2px 4px', fontSize: 12, height: 30, outline: 'none', fontWeight: 500, color: '#005fb8', cursor: 'pointer', userSelect: 'text' }}
//           onFocus={(e) => { e.target.style.borderColor = '#005fb8'; e.target.style.background = '#fff'; }}
//           onBlur={(e) => { e.target.style.borderColor = 'transparent'; e.target.style.background = 'transparent'; }}
//         >
//           {PAYMENT_MODES.map((m) => <option key={m}>{m}</option>)}
//         </select>
//       </td>

//       <td style={{ padding: 0, background: 'rgba(240,253,244,0.4)', borderRight: '1px solid #eee' }}>
//         <input type="number" value={row.amount} min={0} step={0.01} onChange={(e) => onUpdate(row.id, 'amount', e.target.value)}
//           style={{ ...gridInputStyle, textAlign: 'right', fontWeight: 700, color: '#047857', padding: '5px 8px' }}
//           onFocus={(e) => { e.target.style.borderColor = '#005fb8'; e.target.style.background = '#fff'; e.target.style.boxShadow = '0 0 0 1px rgba(0,95,184,0.2)'; }}
//           onBlur={(e) => { e.target.style.borderColor = 'transparent'; e.target.style.background = 'transparent'; e.target.style.boxShadow = 'none'; }}
//         />
//       </td>

//       <td style={{ padding: 0, background: cfg.refDisabled ? '#fafafa' : 'transparent', borderRight: '1px solid #eee' }}>
//         <input type="text" value={row.ref} disabled={cfg.refDisabled} placeholder="Ref No."
//           onChange={(e) => onUpdate(row.id, 'ref', e.target.value)}
//           style={{ ...gridInputStyle, textTransform: 'uppercase', color: cfg.refDisabled ? '#9ca3af' : '#374151', padding: '5px 8px', cursor: cfg.refDisabled ? 'not-allowed' : 'text' }}
//           onFocus={(e) => { if (!cfg.refDisabled) { e.target.style.borderColor = '#005fb8'; e.target.style.background = '#fff'; } }}
//           onBlur={(e) => { e.target.style.borderColor = 'transparent'; e.target.style.background = 'transparent'; }}
//         />
//       </td>

//       <td style={{ padding: 0, background: cfg.dateDisabled ? '#fafafa' : 'transparent', borderRight: '1px solid #eee' }}>
//         <input type="date" value={row.instDate} disabled={cfg.dateDisabled}
//           onChange={(e) => onUpdate(row.id, 'instDate', e.target.value)}
//           style={{ ...gridInputStyle, color: row.mode === 'PDC' ? '#dc2626' : cfg.dateDisabled ? '#9ca3af' : '#4b5563', fontWeight: row.mode === 'PDC' ? 700 : 400, padding: '5px 8px', cursor: cfg.dateDisabled ? 'not-allowed' : 'text' }}
//           onFocus={(e) => { if (!cfg.dateDisabled) { e.target.style.borderColor = '#005fb8'; e.target.style.background = '#fff'; } }}
//           onBlur={(e) => { e.target.style.borderColor = 'transparent'; e.target.style.background = 'transparent'; }}
//         />
//       </td>

//       <td style={{ padding: 0, background: cfg.bankDisabled ? '#fafafa' : 'transparent', borderRight: '1px solid #eee' }}>
//         <input type="text" value={row.bank} disabled={cfg.bankDisabled}
//           placeholder={cfg.bankPlaceholder}
//           onChange={(e) => onUpdate(row.id, 'bank', e.target.value)}
//           style={{ ...gridInputStyle, color: cfg.bankDisabled ? '#9ca3af' : '#374151', padding: '5px 8px', cursor: cfg.bankDisabled ? 'not-allowed' : 'text', fontStyle: cfg.bankDisabled ? 'italic' : 'normal' }}
//           onFocus={(e) => { if (!cfg.bankDisabled) { e.target.style.borderColor = '#005fb8'; e.target.style.background = '#fff'; } }}
//           onBlur={(e) => { e.target.style.borderColor = 'transparent'; e.target.style.background = 'transparent'; }}
//         />
//       </td>

//       <td style={{ textAlign: 'center', borderRight: '1px solid #eee', width: 50 }}>
//         <button onClick={() => onDelete(row.id)} title="Delete Row"
//           style={{ padding: 4, color: '#ef4444', borderRadius: 3, cursor: 'pointer', border: 'none', background: 'transparent', display: 'inline-flex', justifyContent: 'center', alignItems: 'center', opacity: hovered ? 1 : 0, transition: 'opacity 0.2s' }}
//           onMouseEnter={(e) => (e.currentTarget.style.background = '#fee2e2')}
//           onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
//         >
//           <svg width="14" height="14" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
//         </button>
//       </td>
//     </tr>
//   );
// }



// import React, { useState, useEffect } from 'react';
// import { toast } from 'react-toastify';
// import { useCompanyStore } from '../../store/companyStore';
// import { useSettingsStore } from '../../store/settingsStore';
// import { getLedgers } from '../../services/ledgerApi';

// const PAYMENT_MODES = ['Bank Transfer', 'Cash', 'Cheque', 'Post Dated Cheque', 'Debit Card', 'Credit Card'];

// function getStatusBadge(dueDateStr, pmtDateStr) {
//   const dp = dueDateStr.split('/');
//   const dueDateObj = new Date(dp[2], dp[1] - 1, dp[0]);
//   const pmtDateObj = pmtDateStr ? new Date(pmtDateStr) : new Date();
//   const diffTime = Math.ceil((dueDateObj - pmtDateObj) / (1000 * 60 * 60 * 24));
//   const absDays = Math.abs(diffTime);
//   let val = absDays, unit = 'D';
//   if (absDays >= 365) { val = Math.floor(absDays / 365); unit = 'Y'; }
//   else if (absDays >= 30) { val = Math.floor(absDays / 30); unit = 'M'; }
//   const formattedTime = `${val} - ${unit}`;
//   if (diffTime < 0) return { label: `Overdue ${formattedTime}`, color: '#b91c1c', bg: '#fef2f2', border: '#fecaca' };
//   if (diffTime === 0) return { label: 'Due Today', color: '#92400e', bg: '#fffbeb', border: '#fde68a' };
//   return { label: `Due in ${formattedTime}`, color: '#005fb8', bg: '#eff6ff', border: '#bfdbfe' };
// }

// function getModeConfig(mode) {
//   switch (mode) {
//     case 'Cash':
//       return { refDisabled: true, dateDisabled: true, bankDisabled: true, bankValue: 'Cash Ledger', bankPlaceholder: 'Cash Ledger' };
//     case 'Debit Card':
//       return { refDisabled: false, dateDisabled: false, bankDisabled: false, bankValue: '', bankPlaceholder: 'Bank Name (Debit)' };
//     case 'Credit Card':
//       return { refDisabled: false, dateDisabled: false, bankDisabled: true, bankValue: 'Credit Card A/c', bankPlaceholder: 'Credit Card A/c' };
//     default:
//       return { refDisabled: false, dateDisabled: false, bankDisabled: false, bankValue: '', bankPlaceholder: 'Bank Name' };
//   }
// }

// const inputStyle = {
//   width: '100%', border: '1px solid #ccc', borderRadius: 3, padding: '4px 8px',
//   fontSize: 13, outline: 'none', backgroundColor: '#fff', height: 26, userSelect: 'text',
// };

// const labelStyle = {
//   display: 'block', fontSize: 11, marginBottom: 2, fontWeight: 600,
// };

// const gridInputStyle = {
//   width: '100%', border: '1px solid transparent', background: 'transparent',
//   padding: '2px 4px', fontSize: 12, height: '100%', outline: 'none',
//   borderRadius: 2, userSelect: 'text', boxSizing: 'border-box',
// };

// export default function PaymentUpdate({ voucher, onClose, onSave }) {
//   const { currentCompany } = useCompanyStore();
//   const companyId = currentCompany?.id;

//   const [voucherNo, setVoucherNo] = useState(voucher.voucherNo);
//   const [showVoucherEdit, setShowVoucherEdit] = useState(false);
//   const [voucherPrefix, setVoucherPrefix] = useState('PMT-');
//   const [voucherSeq, setVoucherSeq] = useState('');
//   const [paymentAgainst, setPaymentAgainst] = useState('Purchase Invoices');
//   const [partySearch, setPartySearch] = useState(voucher.party || '');
//   const [partyOpen, setPartyOpen] = useState(false);
//   const [currentParty, setCurrentParty] = useState(voucher.party || '');
//   const [currentPartyId, setCurrentPartyId] = useState(voucher.partyId || null);
//   const [pmtDate, setPmtDate] = useState(voucher.date || new Date().toISOString().split('T')[0]);
//   const [masterRemark, setMasterRemark] = useState(voucher.transRemark || '');
//   const [allocRows, setAllocRows] = useState([]);
//   const [pmtRows, setPmtRows] = useState([
//     { id: 1, mode: 'Bank Transfer', amount: String(voucher.paidAmt || '0.00'), ref: '', instDate: voucher.date || new Date().toISOString().split('T')[0], bank: '' },
//   ]);
//   const [knockoffVals, setKnockoffVals] = useState({});
//   const [partyList, setPartyList] = useState([]);
//   const [partyLoading, setPartyLoading] = useState(false);

//   // Validation touched state
//   const [touched, setTouched] = useState({});

//   const needsAllocation = paymentAgainst === 'Purchase Invoices' || paymentAgainst === 'Credit Notes';

//   // Fetch ledger list for party dropdown
//   useEffect(() => {
//     if (companyId) {
//       setPartyLoading(true);
//       getLedgers(companyId)
//         .then((data) => {
//           const list = data.map((l) => ({ id: l.id, name: l.name, group: l.group }));
//           setPartyList(list);
//         })
//         .catch(() => {
//           setPartyList([]);
//         })
//         .finally(() => setPartyLoading(false));
//     }
//   }, [companyId]);

//   useEffect(() => {
//     const handler = (e) => {
//       if (e.key === 'Escape') onClose();
//       if (e.key === 'F2') { e.preventDefault(); if (!isSaveDisabled()) handleSave(); }
//       if (e.altKey && (e.key === 'a' || e.key === 'A')) { e.preventDefault(); autoAllocate(); }
//     };
//     window.addEventListener('keydown', handler);
//     return () => window.removeEventListener('keydown', handler);
//   }, [allocRows, pmtRows, knockoffVals, needsAllocation]);

//   function getTotKnock() {
//     return allocRows.reduce((sum, item) => sum + (parseFloat(knockoffVals[item.no] || '0') || 0), 0);
//   }

//   function getTotPay() {
//     return pmtRows.reduce((sum, r) => sum + (parseFloat(r.amount) || 0), 0);
//   }

//   function getValidation() {
//     const totPay = getTotPay();
//     const totKnock = getTotKnock();
//     if (!needsAllocation) {
//       return { msg: 'Ready to Post', msgColor: '#005fb8', blockBg: '#eff6ff', blockBorder: '#bfdbfe', blockColor: '#005fb8', unalloc: `₹ ${totPay.toFixed(2)}`, statusLabel: `Total ${paymentAgainst}:`, disabled: totPay <= 0 };
//     }
//     const diff = totPay - totKnock;
//     if (diff > 0) return { msg: 'Advance Included', msgColor: '#005fb8', blockBg: '#eff6ff', blockBorder: '#bfdbfe', blockColor: '#005fb8', unalloc: `₹ ${diff.toFixed(2)}`, statusLabel: 'Unallocated Balance:', disabled: false };
//     if (diff < 0) return { msg: 'Under-Allocated!', msgColor: '#dc2626', blockBg: '#fef2f2', blockBorder: '#fecaca', blockColor: '#b91c1c', unalloc: `Negative (₹ ${Math.abs(diff).toFixed(2)})`, statusLabel: 'Unallocated Balance:', disabled: true };
//     return { msg: 'Balanced', msgColor: '#047857', blockBg: '#f3f4f6', blockBorder: '#e5e7eb', blockColor: '#374151', unalloc: '₹ 0.00', statusLabel: 'Unallocated Balance:', disabled: totPay === 0 };
//   }

//   function isSaveDisabled() { return getValidation().disabled; }

//   function autoAllocate() {
//     let available = getTotPay();
//     if (available <= 0) { toast.warn('Enter an Amount first.'); return; }
//     const newVals = {};
//     allocRows.forEach((item) => {
//       if (available >= item.pending) { newVals[item.no] = item.pending.toFixed(2); available -= item.pending; }
//       else if (available > 0) { newVals[item.no] = available.toFixed(2); available = 0; }
//       else { newVals[item.no] = '0.00'; }
//     });
//     setKnockoffVals(newVals);
//   }

//   function addPmtRow() {
//     const cfg = getModeConfig('Bank Transfer');
//     setPmtRows((prev) => [...prev, { id: Date.now(), mode: 'Bank Transfer', amount: '0.00', ref: '', instDate: pmtDate, bank: cfg.bankValue }]);
//   }

//   function deletePmtRow(id) {
//     setPmtRows((prev) => {
//       if (prev.length <= 1) return prev.map((r) => r.id === id ? { ...r, amount: '0.00' } : r);
//       return prev.filter((r) => r.id !== id);
//     });
//   }

//   function updatePmtRow(id, field, value) {
//     setPmtRows((prev) => prev.map((r) => {
//       if (r.id !== id) return r;
//       const updated = { ...r, [field]: value };
//       if (field === 'mode') {
//         const cfg = getModeConfig(value);
//         updated.bank = cfg.bankValue;
//         if (cfg.dateDisabled) updated.instDate = '';
//         else if (!updated.instDate) updated.instDate = pmtDate;
//         if (cfg.refDisabled) updated.ref = '';
//       }
//       return updated;
//     }));
//   }

//   function saveVoucherNumber() {
//     setVoucherNo(voucherPrefix + voucherSeq);
//     setShowVoucherEdit(false);
//   }

//   function handleSave() {
//     setTouched({ pmtDate: true, party: true });

//     if (!pmtDate) {
//       toast.error('Payment Date is required.');
//       return;
//     }
//     if (getTotPay() <= 0) {
//       toast.error('Total payment amount must be greater than zero.');
//       return;
//     }

//     onSave({
//       ...voucher,
//       voucherNo,
//       party: currentParty,
//       partyId: currentPartyId,
//       pmtDate,
//       masterRemark,
//       billAmt: getTotPay(),
//       paidAmt: getTotPay(),
//     });
//   }

//   function handleBlur(field) {
//     setTouched((prev) => ({ ...prev, [field]: true }));
//   }

//   const isDateError = touched.pmtDate && !pmtDate;

//   const validation = getValidation();
//   const totKnock = getTotKnock();
//   const totPay = getTotPay();

//   const filteredPartyList = partyList.filter((p) =>
//     p.name.toLowerCase().includes(partySearch.toLowerCase())
//   );

//   return (
//     <div style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', background: '#f0f2f5', zIndex: 30, display: 'flex', flexDirection: 'column', fontFamily: 'system-ui,-apple-system,"Segoe UI",Roboto,Helvetica,Arial,sans-serif' }}>

//       {/* ── HEADER ── */}
//       <div style={{ padding: '8px 16px', background: '#fff', borderBottom: '1px solid #d1d1d1', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0, boxShadow: '0 1px 3px rgba(0,0,0,0.08)', zIndex: 20 }}>
//         <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
//           <span style={{ fontSize: 17, fontWeight: 700, color: '#005fb8' }}>Edit Payment / Receipt</span>
//           <div style={{ height: 20, width: 1, background: '#d1d1d1' }} />
//           <div style={{ display: 'flex', alignItems: 'center', gap: 12, background: '#f3f3f3', padding: '4px 12px', borderRadius: 4, border: '1px solid #e5e7eb' }}>
//             <span style={{ fontSize: 11, fontWeight: 700, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Shortcuts:</span>
//             <span style={{ fontSize: 11, color: '#374151' }}><kbd style={{ background: '#fff', border: '1px solid #d1d1d1', padding: '0 4px', borderRadius: 3, color: '#4b5563' }}>Alt+A</kbd> Auto-Allocate</span>
//             <span style={{ fontSize: 11, color: '#374151' }}><kbd style={{ background: '#fff', border: '1px solid #d1d1d1', padding: '0 4px', borderRadius: 3, color: '#4b5563' }}>F2</kbd> Save</span>
//           </div>
//         </div>

//         {/* Voucher Number */}
//         {!showVoucherEdit ? (
//           <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
//             <span style={{ fontSize: 11, fontWeight: 700, color: '#005fb8', textTransform: 'uppercase', letterSpacing: '0.05em' }}>VOUCHER NO</span>
//             <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
//               <input type="text" value={voucherNo} readOnly style={{ ...inputStyle, width: 128, textAlign: 'center', fontSize: 14, fontFamily: 'monospace', fontWeight: 800, background: '#eff6ff', color: '#1e40af', border: '1px solid #005fb8', paddingRight: 28 }} />
//               <button onClick={() => { setShowVoucherEdit(true); const si = voucherNo.indexOf('-'); if (si > -1) { setVoucherPrefix(voucherNo.substring(0, si + 1)); setVoucherSeq(voucherNo.substring(si + 1)); } }} style={{ position: 'absolute', right: 4, color: '#005fb8', background: 'transparent', border: 'none', cursor: 'pointer', padding: 2, display: 'flex', alignItems: 'center' }}>
//                 <svg width="14" height="14" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" /></svg>
//               </button>
//             </div>
//           </div>
//         ) : (
//           <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
//             <span style={{ fontSize: 11, fontWeight: 700, color: '#005fb8', textTransform: 'uppercase', letterSpacing: '0.05em' }}>SET VOUCHER</span>
//             <div style={{ display: 'flex', alignItems: 'center', border: '1px solid #60a5fa', borderRadius: 3, overflow: 'hidden', background: '#fff', height: 26 }}>
//               <select value={voucherPrefix} onChange={(e) => setVoucherPrefix(e.target.value)} style={{ background: '#eff6ff', borderRight: '1px solid #bfdbfe', fontSize: 13, fontFamily: 'monospace', fontWeight: 700, color: '#005fb8', outline: 'none', padding: '0 4px', height: '100%', userSelect: 'text' }}>
//                 {['PMT-', 'RCT-', 'VCH-', 'ADV-'].map((p) => <option key={p}>{p}</option>)}
//               </select>
//               <input type="text" value={voucherSeq} onChange={(e) => setVoucherSeq(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') saveVoucherNumber(); }} style={{ width: 80, fontSize: 14, fontFamily: 'monospace', fontWeight: 800, color: '#1f2937', outline: 'none', padding: '0 8px', height: '100%', userSelect: 'text' }} placeholder="0000" />
//               <button onClick={saveVoucherNumber} style={{ background: '#dbeafe', color: '#005fb8', border: 'none', borderLeft: '1px solid #bfdbfe', padding: '0 8px', height: '100%', cursor: 'pointer', display: 'flex', alignItems: 'center' }}>
//                 <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>
//               </button>
//               <button onClick={() => setShowVoucherEdit(false)} style={{ background: '#f3f4f6', color: '#4b5563', border: 'none', borderLeft: '1px solid #d1d5db', padding: '0 8px', height: '100%', cursor: 'pointer', display: 'flex', alignItems: 'center' }}>
//                 <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
//               </button>
//             </div>
//           </div>
//         )}
//       </div>

//       {/* ── BODY ── */}
//       <div style={{ flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>

//         {/* Top Form */}
//         <div style={{ background: '#fff', padding: 12, borderBottom: '1px solid #e5e7eb', flexShrink: 0, display: 'flex', gap: 16 }}>
//           <div style={{ width: '20%' }}>
//             <label style={{ ...labelStyle, color: '#005fb8' }}>Payment Against *</label>
//             <select value={paymentAgainst} onChange={(e) => setPaymentAgainst(e.target.value)} style={{ ...inputStyle, fontWeight: 600, color: '#1f2937', borderColor: '#005fb8', backgroundColor: 'rgba(239,246,255,0.3)' }}>
//               <option>Purchase Invoices</option>
//               <option>Credit Notes</option>
//               <option>Advance / On Account</option>
//             </select>
//           </div>

//           <div style={{ width: '30%', position: 'relative' }}>
//             <label style={{ ...labelStyle, color: '#005fb8' }}>Party / Ledger Account</label>
//             <div style={{ position: 'relative' }}>
//               <input type="text" value={partySearch}
//                 onChange={(e) => { setPartySearch(e.target.value); if (e.target.value === '') { setCurrentParty(''); setCurrentPartyId(null); } }}
//                 onFocus={() => setPartyOpen(true)}
//                 onBlur={() => { setTimeout(() => setPartyOpen(false), 150); handleBlur('party'); }}
//                 placeholder={partyLoading ? 'Loading ledgers...' : 'Select Creditor/Debtor...'}
//                 style={{ ...inputStyle, paddingRight: 24 }}
//               />
//               <svg style={{ position: 'absolute', right: 6, top: 6, pointerEvents: 'none', color: '#9ca3af', width: 14, height: 14, transform: partyOpen ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
//               {partyOpen && (
//                 <div style={{ position: 'absolute', top: '100%', left: 0, right: 0, marginTop: 2, maxHeight: 200, overflowY: 'auto', background: '#fff', border: '1px solid #ccc', borderRadius: 3, boxShadow: '0 4px 12px rgba(0,0,0,0.15)', zIndex: 100 }}>
//                   <div onMouseDown={(e) => { e.preventDefault(); setCurrentParty(''); setCurrentPartyId(null); setPartySearch(''); setPartyOpen(false); }} style={{ padding: '6px 8px', fontSize: 13, color: '#6b7280', cursor: 'pointer', fontWeight: 600, background: '#f9fafb', borderBottom: '1px solid #f0f0f0' }}>-- Clear Selection --</div>
//                   {partyLoading ? (
//                     <div style={{ padding: '10px 8px', fontSize: 13, color: '#9ca3af', textAlign: 'center' }}>Loading...</div>
//                   ) : filteredPartyList.length === 0 ? (
//                     <div style={{ padding: '10px 8px', fontSize: 13, color: '#9ca3af', textAlign: 'center', fontStyle: 'italic' }}>No ledgers found.</div>
//                   ) : filteredPartyList.map((p) => (
//                     <div key={p.id}
//                       onMouseDown={(e) => { e.preventDefault(); setCurrentParty(p.name); setCurrentPartyId(p.id); setPartySearch(p.name); setPartyOpen(false); }}
//                       style={{ padding: '6px 8px', fontSize: 13, color: '#333', cursor: 'pointer', borderBottom: '1px solid #f0f0f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
//                       onMouseEnter={(e) => (e.currentTarget.style.background = '#f0f7ff')}
//                       onMouseLeave={(e) => (e.currentTarget.style.background = '#fff')}
//                     >
//                       <span>{p.name}</span>
//                       <span style={{ fontSize: 10, color: '#9ca3af', fontWeight: 500 }}>{p.group}</span>
//                     </div>
//                   ))}
//                 </div>
//               )}
//             </div>
//           </div>

//           <div style={{ width: '12%' }}>
//             <label style={{ ...labelStyle, color: isDateError ? '#dc2626' : '#005fb8' }}>Payment Date *</label>
//             <input type="date" value={pmtDate}
//               onChange={(e) => setPmtDate(e.target.value)}
//               onBlur={() => handleBlur('pmtDate')}
//               style={{ ...inputStyle, fontWeight: 500, borderColor: isDateError ? '#dc2626' : '#ccc' }}
//             />
//             {isDateError && <span style={{ fontSize: 10, color: '#dc2626', fontWeight: 600 }}>Date is required</span>}
//           </div>

//           <div style={{ width: '38%', display: 'flex', flexDirection: 'column' }}>
//             <label style={{ ...labelStyle, color: '#555' }}>Master Remark</label>
//             <textarea value={masterRemark} onChange={(e) => setMasterRemark(e.target.value)} placeholder="E.g., Final settlement..." style={{ ...inputStyle, height: '100%', minHeight: 50, resize: 'vertical' }} />
//           </div>
//         </div>

//         {/* Grids */}
//         <div style={{ flex: 1, overflowY: 'auto', background: '#e5e7eb', padding: 12, display: 'flex', flexDirection: 'column', gap: 16, paddingBottom: 48 }}>

//           {/* Payment Modes Grid */}
//           <div style={{ background: '#fff', border: '1px solid #d1d1d1', borderRadius: 4, boxShadow: '0 1px 3px rgba(0,0,0,0.08)', display: 'flex', flexDirection: 'column', flexShrink: 0 }}>
//             <div style={{ background: '#f0f2f5', padding: '6px 12px', borderBottom: '1px solid #d1d1d1', display: 'flex', alignItems: 'center', gap: 8, borderRadius: '4px 4px 0 0' }}>
//               <svg width="16" height="16" style={{ color: '#047857' }} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
//               <span style={{ fontWeight: 600, fontSize: 13, color: '#1f2937' }}>
//                 {needsAllocation ? '2. Payment / Receipt Modes (Multi-Split)' : 'Payment Details (Multi-Split)'}
//               </span>
//             </div>
//             <div style={{ overflowX: 'auto' }}>
//               <table style={{ width: '100%', borderCollapse: 'collapse', whiteSpace: 'nowrap' }}>
//                 <thead>
//                   <tr>
//                     {[
//                       { label: '#', w: 40, align: 'center', bg: '#f0f0f0', color: '#333' },
//                       { label: 'Payment Mode', w: 150, align: 'left', bg: '#f0f0f0', color: '#333' },
//                       { label: 'Amount', w: 130, align: 'right', bg: '#f0fdf4', color: '#166534' },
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
//                   {pmtRows.map((row, idx) => (
//                     <UpdatePmtRow key={row.id} row={row} idx={idx} pmtDate={pmtDate} onUpdate={updatePmtRow} onDelete={deletePmtRow} />
//                   ))}
//                 </tbody>
//               </table>
//             </div>
//             <div style={{ padding: '4px 8px', borderTop: '1px solid #e5e7eb', background: '#f9fafb', display: 'flex' }}>
//               <button onClick={addPmtRow} style={{ padding: '2px 10px', fontSize: 11, borderRadius: 3, cursor: 'pointer', height: 24, border: '1px solid #ccc', backgroundColor: '#fff', color: '#6b7280', marginLeft: 4 }}>+ Add Split Mode Row</button>
//             </div>
//           </div>
//         </div>

//         {/* ── FOOTER ── */}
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
//                   <span style={{ fontWeight: 700, color: '#005fb8', width: 96, textAlign: 'right' }}>₹ {totKnock.toFixed(2)}</span>
//                 </div>
//               )}
//               <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, color: '#6b7280' }}>
//                 <span>Total Paid/Received:</span>
//                 <span style={{ fontWeight: 700, color: '#047857', width: 96, textAlign: 'right' }}>₹ {totPay.toFixed(2)}</span>
//               </div>
//             </div>
//             <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
//               <span style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', color: validation.msgColor }}>{validation.msg}</span>
//               <div style={{ height: 32, width: 1, background: '#d1d1d1', margin: '0 4px' }} />
//               <button onClick={onClose} style={{ padding: '4px 14px',  fontSize: 12, borderRadius: 3, cursor: 'pointer', fontWeight: 600, height: 28, border: '1px solid #ccc', backgroundColor: '#fff', color: '#4b5563' }}
//                 onMouseEnter={(e) => (e.currentTarget.style.background = '#f0f0f0')}
//                 onMouseLeave={(e) => (e.currentTarget.style.background = '#fff')}
//               >Cancel</button>
//               <button onClick={handleSave} disabled={isSaveDisabled()}
//                 style={{ padding: '4px 24px', fontSize: 12, borderRadius: 3, cursor: isSaveDisabled() ? 'not-allowed' : 'pointer', fontWeight: 500, height: 28, border: '1px solid transparent', backgroundColor: isSaveDisabled() ? '#93c5fd' : '#005fb8', color: 'white', opacity: isSaveDisabled() ? 0.7 : 1 }}
//                 onMouseEnter={(e) => { if (!isSaveDisabled()) e.currentTarget.style.backgroundColor = '#00509e'; }}
//                 onMouseLeave={(e) => { if (!isSaveDisabled()) e.currentTarget.style.backgroundColor = '#005fb8'; }}
//               >Update (F2)</button>
//             </div>
//           </div>
//         </div>
//       </div>
//     </div>
//   );
// }

// /* ─────────────────────────────────────────
//    Update Payment Row Sub-Component
// ───────────────────────────────────────── */
// function UpdatePmtRow({ row, idx, pmtDate, onUpdate, onDelete }) {
//   const cfg = getModeConfig(row.mode);
//   const [hovered, setHovered] = useState(false);

//   return (
//     <tr
//       style={{ borderBottom: '1px solid #e5e7eb', background: hovered ? '#f2f7fd' : '#fff', transition: 'background 0.1s' }}
//       onMouseEnter={() => setHovered(true)}
//       onMouseLeave={() => setHovered(false)}
//     >
//       <td style={{ textAlign: 'center', padding: '4px 10px', fontSize: 11, fontWeight: 700, color: '#6b7280', borderRight: '1px solid #eee', width: 40 }}>{idx + 1}</td>

//       <td style={{ padding: 0, borderRight: '1px solid #eee' }}>
//         <select value={row.mode} onChange={(e) => onUpdate(row.id, 'mode', e.target.value)}
//           style={{ width: '100%', border: '1px solid transparent', background: 'transparent', padding: '2px 4px', fontSize: 12, height: 30, outline: 'none', fontWeight: 500, color: '#005fb8', cursor: 'pointer', userSelect: 'text' }}
//           onFocus={(e) => { e.target.style.borderColor = '#005fb8'; e.target.style.background = '#fff'; }}
//           onBlur={(e) => { e.target.style.borderColor = 'transparent'; e.target.style.background = 'transparent'; }}
//         >
//           {PAYMENT_MODES.map((m) => <option key={m}>{m}</option>)}
//         </select>
//       </td>

//       <td style={{ padding: 0, background: 'rgba(240,253,244,0.4)', borderRight: '1px solid #eee' }}>
//         <input type="number" value={row.amount} min={0} step={0.01} onChange={(e) => onUpdate(row.id, 'amount', e.target.value)}
//           style={{ ...gridInputStyle, textAlign: 'right', fontWeight: 700, color: '#047857', padding: '5px 8px' }}
//           onFocus={(e) => { e.target.style.borderColor = '#005fb8'; e.target.style.background = '#fff'; e.target.style.boxShadow = '0 0 0 1px rgba(0,95,184,0.2)'; }}
//           onBlur={(e) => { e.target.style.borderColor = 'transparent'; e.target.style.background = 'transparent'; e.target.style.boxShadow = 'none'; }}
//         />
//       </td>

//       <td style={{ padding: 0, background: cfg.refDisabled ? '#fafafa' : 'transparent', borderRight: '1px solid #eee' }}>
//         <input type="text" value={row.ref} disabled={cfg.refDisabled} placeholder="Ref No."
//           onChange={(e) => onUpdate(row.id, 'ref', e.target.value)}
//           style={{ ...gridInputStyle, textTransform: 'uppercase', color: cfg.refDisabled ? '#9ca3af' : '#374151', padding: '5px 8px', cursor: cfg.refDisabled ? 'not-allowed' : 'text' }}
//           onFocus={(e) => { if (!cfg.refDisabled) { e.target.style.borderColor = '#005fb8'; e.target.style.background = '#fff'; } }}
//           onBlur={(e) => { e.target.style.borderColor = 'transparent'; e.target.style.background = 'transparent'; }}
//         />
//       </td>

//       <td style={{ padding: 0, background: cfg.dateDisabled ? '#fafafa' : 'transparent', borderRight: '1px solid #eee' }}>
//         <input type="date" value={row.instDate} disabled={cfg.dateDisabled}
//           onChange={(e) => onUpdate(row.id, 'instDate', e.target.value)}
//           style={{ ...gridInputStyle, color: row.mode === 'Post Dated Cheque' ? '#dc2626' : cfg.dateDisabled ? '#9ca3af' : '#4b5563', fontWeight: row.mode === 'Post Dated Cheque' ? 700 : 400, padding: '5px 8px', cursor: cfg.dateDisabled ? 'not-allowed' : 'text' }}
//           onFocus={(e) => { if (!cfg.dateDisabled) { e.target.style.borderColor = '#005fb8'; e.target.style.background = '#fff'; } }}
//           onBlur={(e) => { e.target.style.borderColor = 'transparent'; e.target.style.background = 'transparent'; }}
//         />
//       </td>

//       <td style={{ padding: 0, background: cfg.bankDisabled ? '#fafafa' : 'transparent', borderRight: '1px solid #eee' }}>
//         <input type="text" value={row.bank} disabled={cfg.bankDisabled}
//           placeholder={cfg.bankPlaceholder}
//           onChange={(e) => onUpdate(row.id, 'bank', e.target.value)}
//           style={{ ...gridInputStyle, color: cfg.bankDisabled ? '#9ca3af' : '#374151', padding: '5px 8px', cursor: cfg.bankDisabled ? 'not-allowed' : 'text', fontStyle: cfg.bankDisabled ? 'italic' : 'normal' }}
//           onFocus={(e) => { if (!cfg.bankDisabled) { e.target.style.borderColor = '#005fb8'; e.target.style.background = '#fff'; } }}
//           onBlur={(e) => { e.target.style.borderColor = 'transparent'; e.target.style.background = 'transparent'; }}
//         />
//       </td>

//       <td style={{ textAlign: 'center', borderRight: '1px solid #eee', width: 50 }}>
//         <button onClick={() => onDelete(row.id)} title="Delete Row"
//           style={{ padding: 4, color: '#ef4444', borderRadius: 3, cursor: 'pointer', border: 'none', background: 'transparent', display: 'inline-flex', justifyContent: 'center', alignItems: 'center', opacity: hovered ? 1 : 0, transition: 'opacity 0.2s' }}
//           onMouseEnter={(e) => (e.currentTarget.style.background = '#fee2e2')}
//           onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
//         >
//           <svg width="14" height="14" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
//         </button>
//       </td>
//     </tr>
//   );
// }




// import React, { useState, useEffect } from 'react';
// import { toast } from 'react-toastify';
// import { useCompanyStore } from '../../store/companyStore';
// import { useSettingsStore } from '../../store/settingsStore';
// import { getLedgers } from '../../services/ledgerApi';

// const PAYMENT_MODES = ['Bank Transfer', 'Cash', 'Cheque', 'Post Dated Cheque', 'Debit Card', 'Credit Card'];

// const dbInvoices = [
//   { party: 'Global Imaging & Spares', date: '12/04/2026', dueDate: '28/05/2026', no: 'PI-26-0422', desc: 'HP P1108 formatter boards', amt: 14500, pending: 14500 },
//   { party: 'PrintTech Refurbished Solutions', date: '28/04/2026', dueDate: '10/06/2026', no: 'PI-26-0518', desc: 'Refurbished Printers Bulk', amt: 35000, pending: 12000 },
//   { party: 'PrintTech Refurbished Solutions', date: '15/05/2026', dueDate: '02/06/2026', no: 'PI-26-0610', desc: 'Toner & Cartridge parts', amt: 8200, pending: 8200 },
// ];

// const dbCreditNotes = [
//   { party: 'Global Imaging & Spares', date: '10/05/2026', dueDate: '15/06/2026', no: 'CN-V-102', desc: 'Return: Faulty HP P1108 logic board', amt: 2500, pending: 2500 },
//   { party: 'PrintTech Refurbished Solutions', date: '12/05/2026', dueDate: '30/05/2026', no: 'CN-V-105', desc: 'Return: Canon LBP 2900b fuser unit', amt: 4800, pending: 4800 },
//   { party: 'Tech Innovators (Customer)', date: '20/05/2026', dueDate: '02/06/2026', no: 'CN-C-309', desc: 'Sales Return: Refurbished Unit Issue', amt: 6500, pending: 6500 },
// ];

// function getStatusBadge(dueDateStr, pmtDateStr) {
//   const dp = dueDateStr.split('/');
//   const dueDateObj = new Date(dp[2], dp[1] - 1, dp[0]);
//   const pmtDateObj = pmtDateStr ? new Date(pmtDateStr) : new Date();
//   const diffTime = Math.ceil((dueDateObj - pmtDateObj) / (1000 * 60 * 60 * 24));
//   const absDays = Math.abs(diffTime);
//   let val = absDays, unit = 'D';
//   if (absDays >= 365) { val = Math.floor(absDays / 365); unit = 'Y'; }
//   else if (absDays >= 30) { val = Math.floor(absDays / 30); unit = 'M'; }
//   const formattedTime = `${val} - ${unit}`;
//   if (diffTime < 0) return { label: `Overdue ${formattedTime}`, color: '#b91c1c', bg: '#fef2f2', border: '#fecaca' };
//   if (diffTime === 0) return { label: 'Due Today', color: '#92400e', bg: '#fffbeb', border: '#fde68a' };
//   return { label: `Due in ${formattedTime}`, color: '#005fb8', bg: '#eff6ff', border: '#bfdbfe' };
// }

// function getModeConfig(mode) {
//   switch (mode) {
//     case 'Cash':
//       return { refDisabled: true, dateDisabled: true, bankDisabled: true, bankValue: 'Cash Ledger', bankPlaceholder: 'Cash Ledger' };
//     case 'Debit Card':
//       return { refDisabled: false, dateDisabled: false, bankDisabled: false, bankValue: '', bankPlaceholder: 'Bank Name (Debit)' };
//     case 'Credit Card':
//       return { refDisabled: false, dateDisabled: false, bankDisabled: true, bankValue: 'Credit Card A/c', bankPlaceholder: 'Credit Card A/c' };
//     default:
//       return { refDisabled: false, dateDisabled: false, bankDisabled: false, bankValue: '', bankPlaceholder: 'Bank Name' };
//   }
// }

// const inputStyle = {
//   width: '100%', border: '1px solid #ccc', borderRadius: 3, padding: '4px 8px',
//   fontSize: 13, outline: 'none', backgroundColor: '#fff', height: 26, userSelect: 'text',
// };

// const labelStyle = {
//   display: 'block', fontSize: 11, marginBottom: 2, fontWeight: 600,
// };

// const gridInputStyle = {
//   width: '100%', border: '1px solid transparent', background: 'transparent',
//   padding: '2px 4px', fontSize: 12, height: '100%', outline: 'none',
//   borderRadius: 2, userSelect: 'text', boxSizing: 'border-box',
// };

// export default function PaymentUpdate({ voucher, onClose, onSave }) {
//   const { currentCompany } = useCompanyStore();
//   const companyId = currentCompany?.id;

//   const [voucherNo, setVoucherNo] = useState(voucher.voucherNo);
//   const [showVoucherEdit, setShowVoucherEdit] = useState(false);
//   const [voucherPrefix, setVoucherPrefix] = useState('PMT-');
//   const [voucherSeq, setVoucherSeq] = useState('');
//   const [paymentAgainst, setPaymentAgainst] = useState('Purchase Invoices');
//   const [partySearch, setPartySearch] = useState(voucher.party || '');
//   const [partyOpen, setPartyOpen] = useState(false);
//   const [currentParty, setCurrentParty] = useState(voucher.party || '');
//   const [currentPartyId, setCurrentPartyId] = useState(voucher.partyId || null);
//   const [pmtDate, setPmtDate] = useState(voucher.date || new Date().toISOString().split('T')[0]);
//   const [masterRemark, setMasterRemark] = useState(voucher.transRemark || '');
//   const [allocRows, setAllocRows] = useState([]);
//   const [pmtRows, setPmtRows] = useState([
//     { id: 1, mode: 'Bank Transfer', amount: String(voucher.paidAmt || '0.00'), ref: '', instDate: voucher.date || new Date().toISOString().split('T')[0], bank: '' },
//   ]);
//   const [knockoffVals, setKnockoffVals] = useState({});
//   const [partyList, setPartyList] = useState([]);
//   const [partyLoading, setPartyLoading] = useState(false);
//   const [touched, setTouched] = useState({});

//   const needsAllocation = paymentAgainst === 'Purchase Invoices' || paymentAgainst === 'Credit Notes';

//   useEffect(() => {
//     if (companyId) {
//       setPartyLoading(true);
//       getLedgers(companyId)
//         .then((data) => {
//           const list = data.map((l) => ({ id: l.id, name: l.name, group: l.group }));
//           setPartyList(list);
//         })
//         .catch(() => {
//           setPartyList([]);
//         })
//         .finally(() => setPartyLoading(false));
//     }
//   }, [companyId]);

//   function renderAllocationRows() {
//     if (!currentParty) { setAllocRows([]); return; }
//     const src = paymentAgainst === 'Credit Notes' ? dbCreditNotes : dbInvoices;
//     setAllocRows(src.filter((i) => i.party === currentParty));
//     setKnockoffVals({});
//   }

//   useEffect(() => {
//     renderAllocationRows();
//   }, [paymentAgainst, currentParty, pmtDate]);

//   useEffect(() => {
//     const handler = (e) => {
//       if (e.key === 'Escape') onClose();
//       if (e.key === 'F2') { e.preventDefault(); if (!isSaveDisabled()) handleSave(); }
//       if (e.altKey && (e.key === 'a' || e.key === 'A')) { e.preventDefault(); autoAllocate(); }
//     };
//     window.addEventListener('keydown', handler);
//     return () => window.removeEventListener('keydown', handler);
//   }, [allocRows, pmtRows, knockoffVals, needsAllocation]);

//   function getTotKnock() {
//     return allocRows.reduce((sum, item) => sum + (parseFloat(knockoffVals[item.no] || '0') || 0), 0);
//   }

//   function getTotPay() {
//     return pmtRows.reduce((sum, r) => sum + (parseFloat(r.amount) || 0), 0);
//   }

//   function getValidation() {
//     const totPay = getTotPay();
//     const totKnock = getTotKnock();
//     if (!needsAllocation) {
//       return { msg: 'Ready to Post', msgColor: '#005fb8', blockBg: '#eff6ff', blockBorder: '#bfdbfe', blockColor: '#005fb8', unalloc: `₹ ${totPay.toFixed(2)}`, statusLabel: `Total ${paymentAgainst}:`, disabled: totPay <= 0 };
//     }
//     const diff = totPay - totKnock;
//     if (diff > 0) return { msg: 'Advance Included', msgColor: '#005fb8', blockBg: '#eff6ff', blockBorder: '#bfdbfe', blockColor: '#005fb8', unalloc: `₹ ${diff.toFixed(2)}`, statusLabel: 'Unallocated Balance:', disabled: false };
//     if (diff < 0) return { msg: 'Under-Allocated!', msgColor: '#dc2626', blockBg: '#fef2f2', blockBorder: '#fecaca', blockColor: '#b91c1c', unalloc: `Negative (₹ ${Math.abs(diff).toFixed(2)})`, statusLabel: 'Unallocated Balance:', disabled: true };
//     return { msg: 'Balanced', msgColor: '#047857', blockBg: '#f3f4f6', blockBorder: '#e5e7eb', blockColor: '#374151', unalloc: '₹ 0.00', statusLabel: 'Unallocated Balance:', disabled: totPay === 0 };
//   }

//   function isSaveDisabled() { return getValidation().disabled; }

//   function autoAllocate() {
//     let available = getTotPay();
//     if (available <= 0) { toast.warn('Enter an Amount first.'); return; }
//     const newVals = {};
//     allocRows.forEach((item) => {
//       if (available >= item.pending) { newVals[item.no] = item.pending.toFixed(2); available -= item.pending; }
//       else if (available > 0) { newVals[item.no] = available.toFixed(2); available = 0; }
//       else { newVals[item.no] = '0.00'; }
//     });
//     setKnockoffVals(newVals);
//   }

//   function addPmtRow() {
//     const cfg = getModeConfig('Bank Transfer');
//     setPmtRows((prev) => [...prev, { id: Date.now(), mode: 'Bank Transfer', amount: '0.00', ref: '', instDate: pmtDate, bank: cfg.bankValue }]);
//   }

//   function deletePmtRow(id) {
//     setPmtRows((prev) => {
//       if (prev.length <= 1) return prev.map((r) => r.id === id ? { ...r, amount: '0.00' } : r);
//       return prev.filter((r) => r.id !== id);
//     });
//   }

//   function updatePmtRow(id, field, value) {
//     setPmtRows((prev) => prev.map((r) => {
//       if (r.id !== id) return r;
//       const updated = { ...r, [field]: value };
//       if (field === 'mode') {
//         const cfg = getModeConfig(value);
//         updated.bank = cfg.bankValue;
//         if (cfg.dateDisabled) updated.instDate = '';
//         else if (!updated.instDate) updated.instDate = pmtDate;
//         if (cfg.refDisabled) updated.ref = '';
//       }
//       return updated;
//     }));
//   }

//   function saveVoucherNumber() {
//     setVoucherNo(voucherPrefix + voucherSeq);
//     setShowVoucherEdit(false);
//   }

//   function handleSave() {
//     setTouched({ pmtDate: true, party: true });

//     if (!pmtDate) {
//       toast.error('Payment Date is required.');
//       return;
//     }
//     if (getTotPay() <= 0) {
//       toast.error('Total payment amount must be greater than zero.');
//       return;
//     }

//     onSave({
//       ...voucher,
//       voucherNo,
//       party: currentParty,
//       partyId: currentPartyId,
//       pmtDate,
//       masterRemark,
//       billAmt: getTotPay(),
//       paidAmt: getTotPay(),
//     });
//   }

//   function handleBlur(field) {
//     setTouched((prev) => ({ ...prev, [field]: true }));
//   }

//   const isDateError = touched.pmtDate && !pmtDate;

//   const validation = getValidation();
//   const totKnock = getTotKnock();
//   const totPay = getTotPay();

//   const filteredPartyList = partyList.filter((p) =>
//     p.name.toLowerCase().includes(partySearch.toLowerCase())
//   );

//   return (
//     <div style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', background: '#f0f2f5', zIndex: 30, display: 'flex', flexDirection: 'column', fontFamily: 'system-ui,-apple-system,"Segoe UI",Roboto,Helvetica,Arial,sans-serif' }}>

//       {/* ── HEADER ── */}
//       <div style={{ padding: '8px 16px', background: '#fff', borderBottom: '1px solid #d1d1d1', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0, boxShadow: '0 1px 3px rgba(0,0,0,0.08)', zIndex: 20 }}>
//         <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
//           <span style={{ fontSize: 17, fontWeight: 700, color: '#005fb8' }}>Edit Payment / Receipt</span>
//           <div style={{ height: 20, width: 1, background: '#d1d1d1' }} />
//           <div style={{ display: 'flex', alignItems: 'center', gap: 12, background: '#f3f3f3', padding: '4px 12px', borderRadius: 4, border: '1px solid #e5e7eb' }}>
//             <span style={{ fontSize: 11, fontWeight: 700, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Shortcuts:</span>
//             <span style={{ fontSize: 11, color: '#374151' }}><kbd style={{ background: '#fff', border: '1px solid #d1d1d1', padding: '0 4px', borderRadius: 3, color: '#4b5563' }}>Alt+A</kbd> Auto-Allocate</span>
//             <span style={{ fontSize: 11, color: '#374151' }}><kbd style={{ background: '#fff', border: '1px solid #d1d1d1', padding: '0 4px', borderRadius: 3, color: '#4b5563' }}>F2</kbd> Save</span>
//           </div>
//         </div>

//         {!showVoucherEdit ? (
//           <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
//             <span style={{ fontSize: 11, fontWeight: 700, color: '#005fb8', textTransform: 'uppercase', letterSpacing: '0.05em' }}>VOUCHER NO</span>
//             <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
//               <input type="text" value={voucherNo} readOnly style={{ ...inputStyle, width: 128, textAlign: 'center', fontSize: 14, fontFamily: 'monospace', fontWeight: 800, background: '#eff6ff', color: '#1e40af', border: '1px solid #005fb8', paddingRight: 28 }} />
//               <button onClick={() => { setShowVoucherEdit(true); const si = voucherNo.indexOf('-'); if (si > -1) { setVoucherPrefix(voucherNo.substring(0, si + 1)); setVoucherSeq(voucherNo.substring(si + 1)); } }} style={{ position: 'absolute', right: 4, color: '#005fb8', background: 'transparent', border: 'none', cursor: 'pointer', padding: 2, display: 'flex', alignItems: 'center' }}>
//                 <svg width="14" height="14" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" /></svg>
//               </button>
//             </div>
//           </div>
//         ) : (
//           <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
//             <span style={{ fontSize: 11, fontWeight: 700, color: '#005fb8', textTransform: 'uppercase', letterSpacing: '0.05em' }}>SET VOUCHER</span>
//             <div style={{ display: 'flex', alignItems: 'center', border: '1px solid #60a5fa', borderRadius: 3, overflow: 'hidden', background: '#fff', height: 26 }}>
//               <select value={voucherPrefix} onChange={(e) => setVoucherPrefix(e.target.value)} style={{ background: '#eff6ff', borderRight: '1px solid #bfdbfe', fontSize: 13, fontFamily: 'monospace', fontWeight: 700, color: '#005fb8', outline: 'none', padding: '0 4px', height: '100%', userSelect: 'text' }}>
//                 {['PMT-', 'RCT-', 'VCH-', 'ADV-'].map((p) => <option key={p}>{p}</option>)}
//               </select>
//               <input type="text" value={voucherSeq} onChange={(e) => setVoucherSeq(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') saveVoucherNumber(); }} style={{ width: 80, fontSize: 14, fontFamily: 'monospace', fontWeight: 800, color: '#1f2937', outline: 'none', padding: '0 8px', height: '100%', userSelect: 'text' }} placeholder="0000" />
//               <button onClick={saveVoucherNumber} style={{ background: '#dbeafe', color: '#005fb8', border: 'none', borderLeft: '1px solid #bfdbfe', padding: '0 8px', height: '100%', cursor: 'pointer', display: 'flex', alignItems: 'center' }}>
//                 <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>
//               </button>
//               <button onClick={() => setShowVoucherEdit(false)} style={{ background: '#f3f4f6', color: '#4b5563', border: 'none', borderLeft: '1px solid #d1d5db', padding: '0 8px', height: '100%', cursor: 'pointer', display: 'flex', alignItems: 'center' }}>
//                 <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
//               </button>
//             </div>
//           </div>
//         )}
//       </div>

//       {/* ── BODY ── */}
//       <div style={{ flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>

//         {/* Top Form */}
//         <div style={{ background: '#fff', padding: 12, borderBottom: '1px solid #e5e7eb', flexShrink: 0, display: 'flex', gap: 16 }}>
//           <div style={{ width: '20%' }}>
//             <label style={{ ...labelStyle, color: '#005fb8' }}>Payment Against *</label>
//             <select value={paymentAgainst} onChange={(e) => setPaymentAgainst(e.target.value)} style={{ ...inputStyle, fontWeight: 600, color: '#1f2937', borderColor: '#005fb8', backgroundColor: 'rgba(239,246,255,0.3)' }}>
//               <option>Purchase Invoices</option>
//               <option>Credit Notes</option>
//               <option>Advance / On Account</option>
//             </select>
//           </div>

//           <div style={{ width: '30%', position: 'relative' }}>
//             <label style={{ ...labelStyle, color: '#005fb8' }}>Party / Ledger Account</label>
//             <div style={{ position: 'relative' }}>
//               <input type="text" value={partySearch}
//                 onChange={(e) => { setPartySearch(e.target.value); if (e.target.value === '') { setCurrentParty(''); setCurrentPartyId(null); } }}
//                 onFocus={() => setPartyOpen(true)}
//                 onBlur={() => { setTimeout(() => setPartyOpen(false), 150); handleBlur('party'); }}
//                 placeholder={partyLoading ? 'Loading ledgers...' : 'Select Creditor/Debtor...'}
//                 style={{ ...inputStyle, paddingRight: 24 }}
//               />
//               <svg style={{ position: 'absolute', right: 6, top: 6, pointerEvents: 'none', color: '#9ca3af', width: 14, height: 14, transform: partyOpen ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
//               {partyOpen && (
//                 <div style={{ position: 'absolute', top: '100%', left: 0, right: 0, marginTop: 2, maxHeight: 200, overflowY: 'auto', background: '#fff', border: '1px solid #ccc', borderRadius: 3, boxShadow: '0 4px 12px rgba(0,0,0,0.15)', zIndex: 100 }}>
//                   <div onMouseDown={(e) => { e.preventDefault(); setCurrentParty(''); setCurrentPartyId(null); setPartySearch(''); setPartyOpen(false); }} style={{ padding: '6px 8px', fontSize: 13, color: '#6b7280', cursor: 'pointer', fontWeight: 600, background: '#f9fafb', borderBottom: '1px solid #f0f0f0' }}>-- Clear Selection --</div>
//                   {partyLoading ? (
//                     <div style={{ padding: '10px 8px', fontSize: 13, color: '#9ca3af', textAlign: 'center' }}>Loading...</div>
//                   ) : filteredPartyList.length === 0 ? (
//                     <div style={{ padding: '10px 8px', fontSize: 13, color: '#9ca3af', textAlign: 'center', fontStyle: 'italic' }}>No ledgers found.</div>
//                   ) : filteredPartyList.map((p) => (
//                     <div key={p.id}
//                       onMouseDown={(e) => { e.preventDefault(); setCurrentParty(p.name); setCurrentPartyId(p.id); setPartySearch(p.name); setPartyOpen(false); }}
//                       style={{ padding: '6px 8px', fontSize: 13, color: '#333', cursor: 'pointer', borderBottom: '1px solid #f0f0f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
//                       onMouseEnter={(e) => (e.currentTarget.style.background = '#f0f7ff')}
//                       onMouseLeave={(e) => (e.currentTarget.style.background = '#fff')}
//                     >
//                       <span>{p.name}</span>
//                       <span style={{ fontSize: 10, color: '#9ca3af', fontWeight: 500 }}>{p.group}</span>
//                     </div>
//                   ))}
//                 </div>
//               )}
//             </div>
//           </div>

//           <div style={{ width: '12%' }}>
//             <label style={{ ...labelStyle, color: isDateError ? '#dc2626' : '#005fb8' }}>Payment Date *</label>
//             <input type="date" value={pmtDate}
//               onChange={(e) => setPmtDate(e.target.value)}
//               onBlur={() => handleBlur('pmtDate')}
//               style={{ ...inputStyle, fontWeight: 500, borderColor: isDateError ? '#dc2626' : '#ccc' }}
//             />
//             {isDateError && <span style={{ fontSize: 10, color: '#dc2626', fontWeight: 600 }}>Date is required</span>}
//           </div>

//           <div style={{ width: '38%', display: 'flex', flexDirection: 'column' }}>
//             <label style={{ ...labelStyle, color: '#555' }}>Master Remark</label>
//             <textarea value={masterRemark} onChange={(e) => setMasterRemark(e.target.value)} placeholder="E.g., Final settlement..." style={{ ...inputStyle, height: '100%', minHeight: 50, resize: 'vertical' }} />
//           </div>
//         </div>

//         {/* Grids */}
//         <div style={{ flex: 1, overflowY: 'auto', background: '#e5e7eb', padding: 12, display: 'flex', flexDirection: 'column', gap: 16, paddingBottom: 48 }}>

//           {/* ── ALLOCATION GRID ── */}
//           {needsAllocation && (
//             <div style={{ background: '#fff', border: '1px solid #d1d1d1', borderRadius: 4, boxShadow: '0 1px 3px rgba(0,0,0,0.08)', display: 'flex', flexDirection: 'column', flexShrink: 0 }}>
//               <div style={{ background: '#f0f2f5', padding: '6px 12px', borderBottom: '1px solid #d1d1d1', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderRadius: '4px 4px 0 0' }}>
//                 <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
//                   <svg width="16" height="16" style={{ color: '#005fb8' }} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" /></svg>
//                   <span style={{ fontWeight: 600, fontSize: 13, color: '#1f2937' }}>
//                     {paymentAgainst === 'Credit Notes' ? '1. Credit Note Knock-off (Refund Allocation)' : '1. Invoice Knock-off (Allocation)'}
//                   </span>
//                 </div>
//                 <button onClick={autoAllocate} style={{ padding: '2px 10px', fontSize: 11, borderRadius: 3, cursor: 'pointer', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 6, height: 24, border: '1px solid #ccc', backgroundColor: '#fff', color: '#005fb8', boxShadow: '0 1px 2px rgba(0,0,0,0.06)' }}>
//                   <svg width="14" height="14" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 14l-7 7m0 0l-7-7m7 7V3" /></svg>
//                   Auto-Allocate
//                 </button>
//               </div>

//               <div style={{ overflowX: 'auto', maxHeight: 220, overflowY: 'auto' }}>
//                 <table style={{ width: '100%', borderCollapse: 'collapse', whiteSpace: 'nowrap' }}>
//                   <thead>
//                     <tr>
//                       {[
//                         { label: paymentAgainst === 'Credit Notes' ? 'CN Date' : 'Inv Date', w: 100, align: 'left' },
//                         { label: paymentAgainst === 'Credit Notes' ? 'CN No.' : 'Inv No.', w: 130, align: 'left' },
//                         { label: 'Party Name', w: 200, align: 'left' },
//                         { label: 'Remarks / Ref', w: 150, align: 'left' },
//                         { label: 'Total Amt', w: 100, align: 'right' },
//                         { label: 'Pending', w: 100, align: 'right' },
//                         { label: 'Status', w: 120, align: 'center' },
//                         { label: 'Amount Settle', w: 120, align: 'right', highlight: true },
//                       ].map((col) => (
//                         <th key={col.label} style={{ position: 'sticky', top: 0, background: col.highlight ? '#eff6ff' : '#f0f0f0', color: col.highlight ? '#005fb8' : '#333', fontSize: 12, fontWeight: 600, textAlign: col.align, padding: '6px 10px', borderBottom: '1px solid #d1d1d1', borderRight: '1px solid #d1d1d1', width: col.w, zIndex: 5 }}>{col.label}</th>
//                       ))}
//                     </tr>
//                   </thead>
//                   <tbody>
//                     {!currentParty ? (
//                       <tr><td colSpan={8} style={{ textAlign: 'center', color: '#9ca3af', padding: 16, fontStyle: 'italic', fontSize: 13 }}>Please select a Party / Ledger Account to view pending records.</td></tr>
//                     ) : allocRows.length === 0 ? (
//                       <tr><td colSpan={8} style={{ textAlign: 'center', color: '#9ca3af', padding: 16, fontStyle: 'italic', fontSize: 13 }}>No pending records found for the selected criteria.</td></tr>
//                     ) : allocRows.map((item) => {
//                       const kv = parseFloat(knockoffVals[item.no] || '0') || 0;
//                       const isFullyPaid = kv === item.pending && item.pending > 0;
//                       const badge = getStatusBadge(item.dueDate, pmtDate);
//                       const rowBg = isFullyPaid ? '#ecfdf5' : '#fff';
//                       const textColor = isFullyPaid ? '#047857' : '#444';
//                       return (
//                         <tr key={item.no}
//                           onMouseEnter={(e) => { if (!isFullyPaid) Array.from(e.currentTarget.children).forEach((td) => (td.style.backgroundColor = '#f2f7fd')); }}
//                           onMouseLeave={(e) => { if (!isFullyPaid) Array.from(e.currentTarget.children).forEach((td) => (td.style.backgroundColor = '')); }}
//                         >
//                           <td style={{ padding: '4px 10px', fontSize: 13, borderBottom: '1px solid #eee', borderRight: '1px solid #eee', color: textColor, background: rowBg }}>{item.date}</td>
//                           <td style={{ padding: '4px 10px', fontSize: 13, borderBottom: '1px solid #eee', borderRight: '1px solid #eee', fontWeight: 500, color: isFullyPaid ? '#047857' : '#1f2937', background: rowBg }}>{item.no}</td>
//                           <td style={{ padding: '4px 10px', fontSize: 12, borderBottom: '1px solid #eee', borderRight: '1px solid #eee', color: '#005fb8', fontWeight: 500, maxWidth: 180, overflow: 'hidden', textOverflow: 'ellipsis', background: rowBg }}>{item.party}</td>
//                           <td style={{ padding: '4px 10px', fontSize: 12, borderBottom: '1px solid #eee', borderRight: '1px solid #eee', color: '#9ca3af', maxWidth: 150, overflow: 'hidden', textOverflow: 'ellipsis', background: rowBg }}>{item.desc}</td>
//                           <td style={{ padding: '4px 10px', fontSize: 13, borderBottom: '1px solid #eee', borderRight: '1px solid #eee', textAlign: 'right', fontWeight: 500, background: rowBg }}>₹ {item.amt.toFixed(2)}</td>
//                           <td style={{ padding: '4px 10px', fontSize: 13, borderBottom: '1px solid #eee', borderRight: '1px solid #eee', textAlign: 'right', color: '#dc2626', fontWeight: 700, cursor: 'pointer', background: rowBg }}
//                             title="Click to auto-fill"
//                             onClick={() => setKnockoffVals((prev) => ({ ...prev, [item.no]: item.pending.toFixed(2) }))}
//                             onMouseEnter={(e) => (e.currentTarget.style.textDecoration = 'underline')}
//                             onMouseLeave={(e) => (e.currentTarget.style.textDecoration = 'none')}
//                           >₹ {item.pending.toFixed(2)}</td>
//                           <td style={{ padding: '4px 10px', fontSize: 13, borderBottom: '1px solid #eee', borderRight: '1px solid #eee', textAlign: 'center', background: rowBg }}>
//                             <span style={{ padding: '2px 8px', fontSize: 10, borderRadius: 999, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', whiteSpace: 'nowrap', border: `1px solid ${badge.border}`, background: badge.bg, color: badge.color }}>{badge.label}</span>
//                           </td>
//                           <td style={{ padding: 0, background: isFullyPaid ? '#d1fae5' : 'rgba(239,246,255,0.4)', borderBottom: '1px solid #eee' }}>
//                             <input type="number" value={knockoffVals[item.no] ?? '0.00'} min={0} step={0.01}
//                               onChange={(e) => { let v = parseFloat(e.target.value) || 0; if (v > item.pending) v = item.pending; setKnockoffVals((prev) => ({ ...prev, [item.no]: v.toFixed(2) })); }}
//                               style={{ ...gridInputStyle, textAlign: 'right', fontWeight: 700, color: '#005fb8', padding: '5px 8px' }}
//                               onFocus={(e) => { e.target.style.borderColor = '#005fb8'; e.target.style.background = '#fff'; e.target.style.boxShadow = '0 0 0 1px rgba(0,95,184,0.2)'; }}
//                               onBlur={(e) => { e.target.style.borderColor = 'transparent'; e.target.style.background = 'transparent'; e.target.style.boxShadow = 'none'; }}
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

//           {/* ── PAYMENT MODES GRID ── */}
//           <div style={{ background: '#fff', border: '1px solid #d1d1d1', borderRadius: 4, boxShadow: '0 1px 3px rgba(0,0,0,0.08)', display: 'flex', flexDirection: 'column', flexShrink: 0 }}>
//             <div style={{ background: '#f0f2f5', padding: '6px 12px', borderBottom: '1px solid #d1d1d1', display: 'flex', alignItems: 'center', gap: 8, borderRadius: '4px 4px 0 0' }}>
//               <svg width="16" height="16" style={{ color: '#047857' }} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
//               <span style={{ fontWeight: 600, fontSize: 13, color: '#1f2937' }}>
//                 {needsAllocation ? '2. Payment / Receipt Modes (Multi-Split)' : 'Payment Details (Multi-Split)'}
//               </span>
//             </div>
//             <div style={{ overflowX: 'auto' }}>
//               <table style={{ width: '100%', borderCollapse: 'collapse', whiteSpace: 'nowrap' }}>
//                 <thead>
//                   <tr>
//                     {[
//                       { label: '#', w: 40, align: 'center', bg: '#f0f0f0', color: '#333' },
//                       { label: 'Payment Mode', w: 150, align: 'left', bg: '#f0f0f0', color: '#333' },
//                       { label: 'Amount', w: 130, align: 'right', bg: '#f0fdf4', color: '#166534' },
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
//                   {pmtRows.map((row, idx) => (
//                     <UpdatePmtRow key={row.id} row={row} idx={idx} pmtDate={pmtDate} onUpdate={updatePmtRow} onDelete={deletePmtRow} />
//                   ))}
//                 </tbody>
//               </table>
//             </div>
//             <div style={{ padding: '4px 8px', borderTop: '1px solid #e5e7eb', background: '#f9fafb', display: 'flex' }}>
//               <button onClick={addPmtRow} style={{ padding: '2px 10px', fontSize: 11, borderRadius: 3, cursor: 'pointer', height: 24, border: '1px solid #ccc', backgroundColor: '#fff', color: '#6b7280', marginLeft: 4 }}>+ Add Split Mode Row</button>
//             </div>
//           </div>
//         </div>

//         {/* ── FOOTER ── */}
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
//                   <span style={{ fontWeight: 700, color: '#005fb8', width: 96, textAlign: 'right' }}>₹ {totKnock.toFixed(2)}</span>
//                 </div>
//               )}
//               <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, color: '#6b7280' }}>
//                 <span>Total Paid/Received:</span>
//                 <span style={{ fontWeight: 700, color: '#047857', width: 96, textAlign: 'right' }}>₹ {totPay.toFixed(2)}</span>
//               </div>
//             </div>
//             <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
//               <span style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', color: validation.msgColor }}>{validation.msg}</span>
//               <div style={{ height: 32, width: 1, background: '#d1d1d1', margin: '0 4px' }} />
//               <button onClick={onClose} style={{ padding: '4px 14px', fontSize: 12, borderRadius: 3, cursor: 'pointer', fontWeight: 600, height: 28, border: '1px solid #ccc', backgroundColor: '#fff', color: '#4b5563' }}
//                 onMouseEnter={(e) => (e.currentTarget.style.background = '#f0f0f0')}
//                 onMouseLeave={(e) => (e.currentTarget.style.background = '#fff')}
//               >Cancel</button>
//               <button onClick={handleSave} disabled={isSaveDisabled()}
//                 style={{ padding: '4px 24px', fontSize: 12, borderRadius: 3, cursor: isSaveDisabled() ? 'not-allowed' : 'pointer', fontWeight: 500, height: 28, border: '1px solid transparent', backgroundColor: isSaveDisabled() ? '#93c5fd' : '#005fb8', color: 'white', opacity: isSaveDisabled() ? 0.7 : 1 }}
//                 onMouseEnter={(e) => { if (!isSaveDisabled()) e.currentTarget.style.backgroundColor = '#00509e'; }}
//                 onMouseLeave={(e) => { if (!isSaveDisabled()) e.currentTarget.style.backgroundColor = '#005fb8'; }}
//               >Update (F2)</button>
//             </div>
//           </div>
//         </div>
//       </div>
//     </div>
//   );
// }

// /* ─────────────────────────────────────────
//    Update Payment Row Sub-Component
// ───────────────────────────────────────── */
// function UpdatePmtRow({ row, idx, pmtDate, onUpdate, onDelete }) {
//   const cfg = getModeConfig(row.mode);
//   const [hovered, setHovered] = useState(false);

//   return (
//     <tr
//       style={{ borderBottom: '1px solid #e5e7eb', background: hovered ? '#f2f7fd' : '#fff', transition: 'background 0.1s' }}
//       onMouseEnter={() => setHovered(true)}
//       onMouseLeave={() => setHovered(false)}
//     >
//       <td style={{ textAlign: 'center', padding: '4px 10px', fontSize: 11, fontWeight: 700, color: '#6b7280', borderRight: '1px solid #eee', width: 40 }}>{idx + 1}</td>

//       <td style={{ padding: 0, borderRight: '1px solid #eee' }}>
//         <select value={row.mode} onChange={(e) => onUpdate(row.id, 'mode', e.target.value)}
//           style={{ width: '100%', border: '1px solid transparent', background: 'transparent', padding: '2px 4px', fontSize: 12, height: 30, outline: 'none', fontWeight: 500, color: '#005fb8', cursor: 'pointer', userSelect: 'text' }}
//           onFocus={(e) => { e.target.style.borderColor = '#005fb8'; e.target.style.background = '#fff'; }}
//           onBlur={(e) => { e.target.style.borderColor = 'transparent'; e.target.style.background = 'transparent'; }}
//         >
//           {PAYMENT_MODES.map((m) => <option key={m}>{m}</option>)}
//         </select>
//       </td>

//       <td style={{ padding: 0, background: 'rgba(240,253,244,0.4)', borderRight: '1px solid #eee' }}>
//         <input type="number" value={row.amount} min={0} step={0.01} onChange={(e) => onUpdate(row.id, 'amount', e.target.value)}
//           style={{ ...gridInputStyle, textAlign: 'right', fontWeight: 700, color: '#047857', padding: '5px 8px' }}
//           onFocus={(e) => { e.target.style.borderColor = '#005fb8'; e.target.style.background = '#fff'; e.target.style.boxShadow = '0 0 0 1px rgba(0,95,184,0.2)'; }}
//           onBlur={(e) => { e.target.style.borderColor = 'transparent'; e.target.style.background = 'transparent'; e.target.style.boxShadow = 'none'; }}
//         />
//       </td>

//       <td style={{ padding: 0, background: cfg.refDisabled ? '#fafafa' : 'transparent', borderRight: '1px solid #eee' }}>
//         <input type="text" value={row.ref} disabled={cfg.refDisabled} placeholder="Ref No."
//           onChange={(e) => onUpdate(row.id, 'ref', e.target.value)}
//           style={{ ...gridInputStyle, textTransform: 'uppercase', color: cfg.refDisabled ? '#9ca3af' : '#374151', padding: '5px 8px', cursor: cfg.refDisabled ? 'not-allowed' : 'text' }}
//           onFocus={(e) => { if (!cfg.refDisabled) { e.target.style.borderColor = '#005fb8'; e.target.style.background = '#fff'; } }}
//           onBlur={(e) => { e.target.style.borderColor = 'transparent'; e.target.style.background = 'transparent'; }}
//         />
//       </td>

//       <td style={{ padding: 0, background: cfg.dateDisabled ? '#fafafa' : 'transparent', borderRight: '1px solid #eee' }}>
//         <input type="date" value={row.instDate} disabled={cfg.dateDisabled}
//           onChange={(e) => onUpdate(row.id, 'instDate', e.target.value)}
//           style={{ ...gridInputStyle, color: row.mode === 'Post Dated Cheque' ? '#dc2626' : cfg.dateDisabled ? '#9ca3af' : '#4b5563', fontWeight: row.mode === 'Post Dated Cheque' ? 700 : 400, padding: '5px 8px', cursor: cfg.dateDisabled ? 'not-allowed' : 'text' }}
//           onFocus={(e) => { if (!cfg.dateDisabled) { e.target.style.borderColor = '#005fb8'; e.target.style.background = '#fff'; } }}
//           onBlur={(e) => { e.target.style.borderColor = 'transparent'; e.target.style.background = 'transparent'; }}
//         />
//       </td>

//       <td style={{ padding: 0, background: cfg.bankDisabled ? '#fafafa' : 'transparent', borderRight: '1px solid #eee' }}>
//         <input type="text" value={row.bank} disabled={cfg.bankDisabled}
//           placeholder={cfg.bankPlaceholder}
//           onChange={(e) => onUpdate(row.id, 'bank', e.target.value)}
//           style={{ ...gridInputStyle, color: cfg.bankDisabled ? '#9ca3af' : '#374151', padding: '5px 8px', cursor: cfg.bankDisabled ? 'not-allowed' : 'text', fontStyle: cfg.bankDisabled ? 'italic' : 'normal' }}
//           onFocus={(e) => { if (!cfg.bankDisabled) { e.target.style.borderColor = '#005fb8'; e.target.style.background = '#fff'; } }}
//           onBlur={(e) => { e.target.style.borderColor = 'transparent'; e.target.style.background = 'transparent'; }}
//         />
//       </td>

//       <td style={{ textAlign: 'center', borderRight: '1px solid #eee', width: 50 }}>
//         <button onClick={() => onDelete(row.id)} title="Delete Row"
//           style={{ padding: 4, color: '#ef4444', borderRadius: 3, cursor: 'pointer', border: 'none', background: 'transparent', display: 'inline-flex', justifyContent: 'center', alignItems: 'center', opacity: hovered ? 1 : 0, transition: 'opacity 0.2s' }}
//           onMouseEnter={(e) => (e.currentTarget.style.background = '#fee2e2')}
//           onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
//         >
//           <svg width="14" height="14" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
//         </button>
//       </td>
//     </tr>
//   );
// }


// src/renderer/src/pages/transactions/PaymentUpdate.jsx

import React from 'react'
import PaymentMasterAdd from './PaymentAdd'

const PaymentUpdate = ({ record, onClose, onSave }) => {
  return (
    <PaymentMasterAdd
      initialData={record}
      onClose={onClose}
      onSave={onSave}
      readOnly={false}
    />
  )
}

export default PaymentUpdate
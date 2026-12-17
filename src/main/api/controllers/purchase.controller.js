// import prisma from '../../database/client.js'

// // ── Helpers ──────────────────────────────────────────────────────────────────

// const handleResponse = (res, data, status = 200) => res.status(status).json({ success: true, data })

// const handleError = (res, err, next) => next(err)

// // ── GET ALL ──────────────────────────────────────────────────────────────────

// export const getPurchases = async (req, res, next) => {
//   try {
//     const { companyId, showDeleted, sortKey, sortDir, transType } = req.query

//     if (!companyId) {
//       return res.status(400).json({ success: false, error: 'Company ID is required.' })
//     }

//     const cid = parseInt(companyId)
//     if (isNaN(cid) || cid <= 0) {
//       return res.status(400).json({ success: false, error: 'Invalid Company ID.' })
//     }

//     const isDeleted = showDeleted === 'true'
//     const txType = transType || 'Purchase'

//     const orderBy = {}
//     if (sortKey && sortKey !== 'null') {
//       orderBy[sortKey] = sortDir === 'desc' ? 'desc' : 'asc'
//     } else {
//       orderBy.createdAt = 'desc'
//     }

//     const records = await prisma.transBook.findMany({
//       where: {
//         companyId: cid,
//         transType: txType,
//         isDeleted
//       },
//       orderBy,
//       include: {
//         crLedger: { select: { id: true, name: true } },
//         drLedger: { select: { id: true, name: true } },
//         purchaseTransaction: true,
//         transItems: { orderBy: { sortOrder: 'asc' } }
//       }
//     })

//     return handleResponse(res, records)
//   } catch (err) {
//     next(err)
//   }
// }

// // ── GET ONE ──────────────────────────────────────────────────────────────────

// export const getPurchaseById = async (req, res, next) => {
//   try {
//     const { id } = req.params
//     const record = await prisma.transBook.findUnique({
//       where: { id: parseInt(id) },
//       include: {
//         crLedger: true,
//         drLedger: true,
//         purchaseTransaction: true,
//         transItems: { orderBy: { sortOrder: 'asc' } }
//       }
//     })

//     if (!record) {
//       return res.status(404).json({ success: false, error: 'Purchase record not found.' })
//     }

//     return handleResponse(res, record)
//   } catch (err) {
//     next(err)
//   }
// }

// // ── CREATE ───────────────────────────────────────────────────────────────────

// export const createPurchase = async (req, res, next) => {
//   try {
//     const {
//       companyId,
//       transType,
//       docNo,
//       transDate,
//       crLedgerId,
//       drLedgerId,
//       inwardNo,
//       transRemark,
//       netAmount,
//       hsnCode,
//       creditDays,
//       dueDate,
//       roundOff,
//       billTotal,
//       stateCode,
//       stateLabel,
//       addressFull,
//       isCash,
//       items
//     } = req.body

//     if (!companyId) {
//       return res.status(400).json({ success: false, error: 'Company ID is required.' })
//     }
//     if (!crLedgerId) {
//       return res.status(400).json({ success: false, error: 'Party Ledger is required.' })
//     }
//     if (!docNo || !docNo.trim()) {
//       return res.status(400).json({ success: false, error: 'Invoice No. is required.' })
//     }
//     if (!items || !Array.isArray(items) || items.length === 0) {
//       return res.status(400).json({ success: false, error: 'At least one item is required.' })
//     }

//     const txType = transType || 'Purchase'

//     const result = await prisma.$transaction(async (tx) => {
//       // 1. Create TransBook
//       const transBook = await tx.transBook.create({
//         data: {
//           companyId: parseInt(companyId),
//           transType: txType,
//           docNo: docNo.trim(),
//           transDate: transDate || null,
//           crLedgerId: parseInt(crLedgerId),
//           drLedgerId: drLedgerId ? parseInt(drLedgerId) : null,
//           inwardNo: inwardNo || null,
//           transRemark: transRemark || null,
//           netAmount: parseFloat(netAmount) || 0,
//           isDeleted: false
//         }
//       })

//       // 2. Create PurchaseTransaction
//       await tx.purchaseTransaction.create({
//         data: {
//           transId: transBook.id,
//           hsnCode: hsnCode || null,
//           creditDays: creditDays || null,
//           dueDate: dueDate || null,
//           roundOff: parseFloat(roundOff) || 0,
//           billTotal: billTotal || null,
//           stateCode: stateCode || null,
//           stateLabel: stateLabel || null,
//           addressFull: addressFull || null,
//           isCash: isCash || false
//         }
//       })

//       // 3. Create TransItems
//       const itemData = items.map((it, idx) => ({
//         transId: transBook.id,
//         itemId: it.itemId ? parseInt(it.itemId) : null,
//         itemName: it.itemName || null,
//         itemSku: it.itemSku || null,
//         itemUom: it.itemUom || null,
//         itemHsn: it.itemHsn || null,
//         itemQty: parseFloat(it.itemQty) || 0,
//         itemRate: parseFloat(it.itemRate) || 0,
//         itemTaxrate: parseFloat(it.itemTaxrate) || 0,
//         itemTaxAmt: parseFloat(it.itemTaxAmt) || 0,
//         itemTotal: parseFloat(it.itemTotal) || 0,
//         itemBatch: it.itemBatch || null,
//         itemExpiry: it.itemExpiry || null,
//         itemRemark: it.itemRemark || null,
//         sortOrder: idx
//       }))

//       await tx.transItem.createMany({ data: itemData })

//       return transBook
//     })

//     // Return full record
//     const full = await prisma.transBook.findUnique({
//       where: { id: result.id },
//       include: {
//         crLedger: true,
//         drLedger: true,
//         purchaseTransaction: true,
//         transItems: { orderBy: { sortOrder: 'asc' } }
//       }
//     })

//     return handleResponse(res, full, 201)
//   } catch (err) {
//     next(err)
//   }
// }

// // ── UPDATE ───────────────────────────────────────────────────────────────────

// export const updatePurchase = async (req, res, next) => {
//   try {
//     const { id } = req.params
//     const {
//       docNo,
//       transDate,
//       crLedgerId,
//       drLedgerId,
//       inwardNo,
//       transRemark,
//       netAmount,
//       hsnCode,
//       creditDays,
//       dueDate,
//       roundOff,
//       billTotal,
//       stateCode,
//       stateLabel,
//       addressFull,
//       isCash,
//       items
//     } = req.body

//     if (!docNo || !docNo.trim()) {
//       return res.status(400).json({ success: false, error: 'Invoice No. is required.' })
//     }
//     if (!items || !Array.isArray(items) || items.length === 0) {
//       return res.status(400).json({ success: false, error: 'At least one item is required.' })
//     }

//     const tid = parseInt(id)

//     await prisma.$transaction(async (tx) => {
//       // 1. Update TransBook
//       await tx.transBook.update({
//         where: { id: tid },
//         data: {
//           docNo: docNo.trim(),
//           transDate: transDate || null,
//           crLedgerId: crLedgerId ? parseInt(crLedgerId) : null,
//           drLedgerId: drLedgerId ? parseInt(drLedgerId) : null,
//           inwardNo: inwardNo || null,
//           transRemark: transRemark || null,
//           netAmount: parseFloat(netAmount) || 0
//         }
//       })

//       // 2. Update PurchaseTransaction (upsert — safe if somehow missing)
//       await tx.purchaseTransaction.upsert({
//         where: { transId: tid },
//         update: {
//           hsnCode: hsnCode || null,
//           creditDays: creditDays || null,
//           dueDate: dueDate || null,
//           roundOff: parseFloat(roundOff) || 0,
//           billTotal: billTotal || null,
//           stateCode: stateCode || null,
//           stateLabel: stateLabel || null,
//           addressFull: addressFull || null,
//           isCash: isCash || false
//         },
//         create: {
//           transId: tid,
//           hsnCode: hsnCode || null,
//           creditDays: creditDays || null,
//           dueDate: dueDate || null,
//           roundOff: parseFloat(roundOff) || 0,
//           billTotal: billTotal || null,
//           stateCode: stateCode || null,
//           stateLabel: stateLabel || null,
//           addressFull: addressFull || null,
//           isCash: isCash || false
//         }
//       })

//       // 3. Delete old items and recreate
//       await tx.transItem.deleteMany({ where: { transId: tid } })

//       const itemData = items.map((it, idx) => ({
//         transId: tid,
//         itemId: it.itemId ? parseInt(it.itemId) : null,
//         itemName: it.itemName || null,
//         itemSku: it.itemSku || null,
//         itemUom: it.itemUom || null,
//         itemHsn: it.itemHsn || null,
//         itemQty: parseFloat(it.itemQty) || 0,
//         itemRate: parseFloat(it.itemRate) || 0,
//         itemTaxrate: parseFloat(it.itemTaxrate) || 0,
//         itemTaxAmt: parseFloat(it.itemTaxAmt) || 0,
//         itemTotal: parseFloat(it.itemTotal) || 0,
//         itemBatch: it.itemBatch || null,
//         itemExpiry: it.itemExpiry || null,
//         itemRemark: it.itemRemark || null,
//         sortOrder: idx
//       }))

//       await tx.transItem.createMany({ data: itemData })
//     })

//     const full = await prisma.transBook.findUnique({
//       where: { id: tid },
//       include: {
//         crLedger: true,
//         drLedger: true,
//         purchaseTransaction: true,
//         transItems: { orderBy: { sortOrder: 'asc' } }
//       }
//     })

//     return handleResponse(res, full)
//   } catch (err) {
//     next(err)
//   }
// }

// // ── SOFT DELETE ───────────────────────────────────────────────────────────────

// export const deletePurchase = async (req, res, next) => {
//   try {
//     const { id } = req.params
//     const { deletedBy } = req.body

//     const record = await prisma.transBook.update({
//       where: { id: parseInt(id) },
//       data: {
//         isDeleted: true,
//         deletedBy: deletedBy || 'Admin'
//       }
//     })

//     return handleResponse(res, record)
//   } catch (err) {
//     next(err)
//   }
// }

// // ── PERMANENT DELETE ──────────────────────────────────────────────────────────

// export const permanentDeletePurchase = async (req, res, next) => {
//   try {
//     const { id } = req.params

//     await prisma.transBook.delete({ where: { id: parseInt(id) } })

//     return res.status(200).json({ success: true, message: 'Purchase permanently deleted.' })
//   } catch (err) {
//     next(err)
//   }
// }

// // ── GET NEXT INWARD NO ────────────────────────────────────────────────────────

// export const getNextInwardNo = async (req, res, next) => {
//   try {
//     const { companyId, prefix = 'P-' } = req.query

//     if (!companyId) {
//       return res.status(400).json({ success: false, error: 'Company ID is required.' })
//     }

//     const cid = parseInt(companyId)

//     const records = await prisma.transBook.findMany({
//       where: {
//         companyId: cid,
//         docNo: { startsWith: prefix }
//       },
//       select: { docNo: true }
//     })

//     let maxSeq = 0
//     records.forEach((r) => {
//       const seq = parseInt((r.docNo || '').replace(prefix, ''))
//       if (!isNaN(seq) && seq > maxSeq) maxSeq = seq
//     })

//     const nextSeq = maxSeq + 1

//     return res.status(200).json({ success: true, data: { nextSeq, maxSeq, prefix } })
//   } catch (err) {
//     next(err)
//   }
// }

// // ── CHECK INWARD NO EXISTS ────────────────────────────────────────────────────

// export const checkInwardNoExists = async (req, res, next) => {
//   try {
//     const { companyId, inwardNo } = req.query

//     if (!companyId || !inwardNo) {
//       return res.status(400).json({ success: false, error: 'companyId and inwardNo are required.' })
//     }

//     const record = await prisma.transBook.findFirst({
//       where: {
//         companyId: parseInt(companyId),
//         docNo: inwardNo,
//         isDeleted: false
//       },
//       select: { id: true }
//     })

//     return res.status(200).json({ success: true, exists: !!record })
//   } catch (err) {
//     next(err)
//   }
// }

// src/main/api/controllers/purchase.controller.js

// import prisma from '../../database/client.js'

// // ── Helpers ──────────────────────────────────────────────────────────────────

// const handleResponse = (res, data, status = 200) => res.status(status).json({ success: true, data })

// // ── GET ALL ──────────────────────────────────────────────────────────────────

// export const getPurchases = async (req, res, next) => {
//   try {
//     const { companyId, showDeleted, sortKey, sortDir, transType } = req.query

//     if (!companyId) {
//       return res.status(400).json({ success: false, error: 'Company ID is required.' })
//     }

//     const cid = parseInt(companyId)
//     if (isNaN(cid) || cid <= 0) {
//       return res.status(400).json({ success: false, error: 'Invalid Company ID.' })
//     }

//     const isDeleted = showDeleted === 'true'
//     const txType = transType || 'Purchase'

//     const orderBy = {}
//     if (sortKey && sortKey !== 'null') {
//       orderBy[sortKey] = sortDir === 'desc' ? 'desc' : 'asc'
//     } else {
//       orderBy.createdAt = 'desc'
//     }

//     const records = await prisma.transBook.findMany({
//       where: {
//         companyId: cid,
//         transType: txType,
//         isDeleted
//       },
//       orderBy,
//       include: {
//         crLedger: { select: { id: true, name: true } },
//         drLedger: { select: { id: true, name: true } },
//         purchaseTransaction: true,
//         transItems: { orderBy: { sortOrder: 'asc' } }
//       }
//     })

//     return handleResponse(res, records)
//   } catch (err) {
//     next(err)
//   }
// }

// // ── GET ONE ──────────────────────────────────────────────────────────────────

// export const getPurchaseById = async (req, res, next) => {
//   try {
//     const { id } = req.params
//     const record = await prisma.transBook.findUnique({
//       where: { id: parseInt(id) },
//       include: {
//         crLedger: true,
//         drLedger: true,
//         purchaseTransaction: true,
//         transItems: { orderBy: { sortOrder: 'asc' } }
//       }
//     })

//     if (!record) {
//       return res.status(404).json({ success: false, error: 'Purchase record not found.' })
//     }

//     return handleResponse(res, record)
//   } catch (err) {
//     next(err)
//   }
// }

// // ── CREATE ───────────────────────────────────────────────────────────────────

// export const createPurchase = async (req, res, next) => {
//   try {
//     const {
//       companyId,
//       transType,
//       docNo,
//       transDate,
//       crLedgerId,
//       drLedgerId,
//       inwardNo,
//       transRemark,
//       netAmount,
//       hsnCode,
//       creditDays,
//       dueDate,
//       roundOff,
//       billTotal,
//       stateCode,
//       stateLabel,
//       addressFull,
//       isCash,
//       manualPartyName,
//       items
//     } = req.body

//     if (!companyId) {
//       return res.status(400).json({ success: false, error: 'Company ID is required.' })
//     }
//     // Allow null crLedgerId when manualPartyName is provided
//     if (!crLedgerId && !manualPartyName) {
//       return res.status(400).json({ success: false, error: 'Party Ledger is required.' })
//     }
//     if (!docNo || !docNo.trim()) {
//       return res.status(400).json({ success: false, error: 'Invoice No. is required.' })
//     }
//     if (!items || !Array.isArray(items) || items.length === 0) {
//       return res.status(400).json({ success: false, error: 'At least one item is required.' })
//     }

//     const txType = transType || 'Purchase'

//     const result = await prisma.$transaction(async (tx) => {
//       // 1. Create TransBook
//       const transBook = await tx.transBook.create({
//         data: {
//           companyId: parseInt(companyId),
//           transType: txType,
//           docNo: docNo.trim(),
//           transDate: transDate || null,
//           crLedgerId: crLedgerId ? parseInt(crLedgerId) : null,
//           drLedgerId: drLedgerId ? parseInt(drLedgerId) : null,
//           inwardNo: inwardNo || null,
//           transRemark: transRemark || null,
//           netAmount: parseFloat(netAmount) || 0,
//           isDeleted: false
//         }
//       })

//       // 2. Create PurchaseTransaction
//       await tx.purchaseTransaction.create({
//         data: {
//           transId: transBook.id,
//           hsnCode: hsnCode || null,
//           creditDays: creditDays || null,
//           dueDate: dueDate || null,
//           roundOff: parseFloat(roundOff) || 0,
//           billTotal: billTotal || null,
//           stateCode: stateCode || null,
//           stateLabel: stateLabel || null,
//           addressFull: addressFull || null,
//           isCash: isCash || false,
//           manualPartyName: manualPartyName || null
//         }
//       })

//       // 3. Create TransItems
//       const itemData = items.map((it, idx) => ({
//         transId: transBook.id,
//         itemId: it.itemId ? parseInt(it.itemId) : null,
//         itemName: it.itemName || null,
//         itemSku: it.itemSku || null,
//         itemUom: it.itemUom || null,
//         itemHsn: it.itemHsn || null,
//         itemQty: parseFloat(it.itemQty) || 0,
//         itemRate: parseFloat(it.itemRate) || 0,
//         itemTaxrate: parseFloat(it.itemTaxrate) || 0,
//         itemTaxAmt: parseFloat(it.itemTaxAmt) || 0,
//         itemTotal: parseFloat(it.itemTotal) || 0,
//         itemBatch: it.itemBatch || null,
//         itemExpiry: it.itemExpiry || null,
//         itemRemark: it.itemRemark || null,
//         sortOrder: idx
//       }))

//       await tx.transItem.createMany({ data: itemData })

//       return transBook
//     })

//     // Return full record
//     const full = await prisma.transBook.findUnique({
//       where: { id: result.id },
//       include: {
//         crLedger: true,
//         drLedger: true,
//         purchaseTransaction: true,
//         transItems: { orderBy: { sortOrder: 'asc' } }
//       }
//     })

//     return handleResponse(res, full, 201)
//   } catch (err) {
//     next(err)
//   }
// }

// // ── UPDATE ───────────────────────────────────────────────────────────────────

// export const updatePurchase = async (req, res, next) => {
//   try {
//     const { id } = req.params
//     const {
//       docNo,
//       transDate,
//       crLedgerId,
//       drLedgerId,
//       inwardNo,
//       transRemark,
//       netAmount,
//       hsnCode,
//       creditDays,
//       dueDate,
//       roundOff,
//       billTotal,
//       stateCode,
//       stateLabel,
//       addressFull,
//       isCash,
//       manualPartyName,
//       items
//     } = req.body

//     if (!docNo || !docNo.trim()) {
//       return res.status(400).json({ success: false, error: 'Invoice No. is required.' })
//     }
//     if (!items || !Array.isArray(items) || items.length === 0) {
//       return res.status(400).json({ success: false, error: 'At least one item is required.' })
//     }

//     const tid = parseInt(id)

//     await prisma.$transaction(async (tx) => {
//       // 1. Update TransBook
//       await tx.transBook.update({
//         where: { id: tid },
//         data: {
//           docNo: docNo.trim(),
//           transDate: transDate || null,
//           crLedgerId: crLedgerId ? parseInt(crLedgerId) : null,
//           drLedgerId: drLedgerId ? parseInt(drLedgerId) : null,
//           inwardNo: inwardNo || null,
//           transRemark: transRemark || null,
//           netAmount: parseFloat(netAmount) || 0
//         }
//       })

//       // 2. Update PurchaseTransaction (upsert)
//       await tx.purchaseTransaction.upsert({
//         where: { transId: tid },
//         update: {
//           hsnCode: hsnCode || null,
//           creditDays: creditDays || null,
//           dueDate: dueDate || null,
//           roundOff: parseFloat(roundOff) || 0,
//           billTotal: billTotal || null,
//           stateCode: stateCode || null,
//           stateLabel: stateLabel || null,
//           addressFull: addressFull || null,
//           isCash: isCash || false,
//           manualPartyName: manualPartyName || null
//         },
//         create: {
//           transId: tid,
//           hsnCode: hsnCode || null,
//           creditDays: creditDays || null,
//           dueDate: dueDate || null,
//           roundOff: parseFloat(roundOff) || 0,
//           billTotal: billTotal || null,
//           stateCode: stateCode || null,
//           stateLabel: stateLabel || null,
//           addressFull: addressFull || null,
//           isCash: isCash || false,
//           manualPartyName: manualPartyName || null
//         }
//       })

//       // 3. Delete old items and recreate
//       await tx.transItem.deleteMany({ where: { transId: tid } })

//       const itemData = items.map((it, idx) => ({
//         transId: tid,
//         itemId: it.itemId ? parseInt(it.itemId) : null,
//         itemName: it.itemName || null,
//         itemSku: it.itemSku || null,
//         itemUom: it.itemUom || null,
//         itemHsn: it.itemHsn || null,
//         itemQty: parseFloat(it.itemQty) || 0,
//         itemRate: parseFloat(it.itemRate) || 0,
//         itemTaxrate: parseFloat(it.itemTaxrate) || 0,
//         itemTaxAmt: parseFloat(it.itemTaxAmt) || 0,
//         itemTotal: parseFloat(it.itemTotal) || 0,
//         itemBatch: it.itemBatch || null,
//         itemExpiry: it.itemExpiry || null,
//         itemRemark: it.itemRemark || null,
//         sortOrder: idx
//       }))

//       await tx.transItem.createMany({ data: itemData })
//     })

//     const full = await prisma.transBook.findUnique({
//       where: { id: tid },
//       include: {
//         crLedger: true,
//         drLedger: true,
//         purchaseTransaction: true,
//         transItems: { orderBy: { sortOrder: 'asc' } }
//       }
//     })

//     return handleResponse(res, full)
//   } catch (err) {
//     next(err)
//   }
// }

// // ── SOFT DELETE ───────────────────────────────────────────────────────────────

// export const deletePurchase = async (req, res, next) => {
//   try {
//     const { id } = req.params
//     const { deletedBy } = req.body

//     const record = await prisma.transBook.update({
//       where: { id: parseInt(id) },
//       data: {
//         isDeleted: true,
//         deletedBy: deletedBy || 'Admin'
//       }
//     })

//     return handleResponse(res, record)
//   } catch (err) {
//     next(err)
//   }
// }

// // ── PERMANENT DELETE ──────────────────────────────────────────────────────────

// export const permanentDeletePurchase = async (req, res, next) => {
//   try {
//     const { id } = req.params

//     await prisma.transBook.delete({ where: { id: parseInt(id) } })

//     return res.status(200).json({ success: true, message: 'Purchase permanently deleted.' })
//   } catch (err) {
//     next(err)
//   }
// }

// // ── GET NEXT INWARD NO ────────────────────────────────────────────────────────

// export const getNextInwardNo = async (req, res, next) => {
//   try {
//     const { companyId, prefix = 'P-', startSeq = '1001' } = req.query

//     if (!companyId) {
//       return res.status(400).json({ success: false, error: 'Company ID is required.' })
//     }

//     const cid = parseInt(companyId)

//     // Search by inwardNo field instead of docNo
//     const records = await prisma.transBook.findMany({
//       where: {
//         companyId: cid,
//         inwardNo: { startsWith: prefix }
//       },
//       select: { inwardNo: true }
//     })

//     let maxSeq = 0
//     records.forEach((r) => {
//       const seq = parseInt((r.inwardNo || '').replace(prefix, ''))
//       if (!isNaN(seq) && seq > maxSeq) maxSeq = seq
//     })

//     // If no existing records, use startSeq from settings
//     const startSeqNum = parseInt(startSeq) || 1001
//     const nextSeq = maxSeq > 0 ? maxSeq + 1 : startSeqNum

//     return res.status(200).json({ success: true, data: { nextSeq, maxSeq, prefix } })
//   } catch (err) {
//     next(err)
//   }
// }

// // ── CHECK INWARD NO EXISTS ────────────────────────────────────────────────────

// export const checkInwardNoExists = async (req, res, next) => {
//   try {
//     const { companyId, inwardNo } = req.query

//     if (!companyId || !inwardNo) {
//       return res.status(400).json({ success: false, error: 'companyId and inwardNo are required.' })
//     }

//     const record = await prisma.transBook.findFirst({
//       where: {
//         companyId: parseInt(companyId),
//         inwardNo: inwardNo,
//         isDeleted: false
//       },
//       select: { id: true }
//     })

//     return res.status(200).json({ success: true, exists: !!record })
//   } catch (err) {
//     next(err)
//   }
// }

// src/main/api/controllers/purchase.controller.js

// import prisma from '../../database/client.js'

// export const getNextInwardNo = async (req, res, next) => {
//   try {
//     const { companyId, prefix = 'P-', startSeq = '1001' } = req.query

//     if (!companyId) {
//       return res.status(400).json({ success: false, error: 'Company ID is required.' })
//     }

//     const cid = parseInt(companyId)
//     const fallbackSeq = parseInt(startSeq) || 1001

//     // Determine type base to avoid tracking mixing of PR entries vs Standard purchases
//     const transType =
//       prefix.startsWith('DN') || prefix.startsWith('RET') || prefix.startsWith('PR/')
//         ? 'PurchaseReturn'
//         : 'Purchase'

//     // Fetch records matching targeted prefix criteria
//     const lastTransactions = await prisma.transBook.findMany({
//       where: {
//         companyId: cid,
//         transType: transType,
//         docNo: {
//           startsWith: prefix
//         }
//       },
//       orderBy: {
//         id: 'desc'
//       },
//       take: 10 // Scan top subset slice to clean prefix validation checks
//     })

//     let maxSeq = 0

//     if (lastTransactions.length > 0) {
//       for (const tx of lastTransactions) {
//         if (!tx.docNo) continue
//         const numPart = tx.docNo.substring(prefix.length).replace(/\D/g, '')
//         const parsedNum = parseInt(numPart)
//         if (!isNaN(parsedNum) && parsedNum > maxSeq) {
//           maxSeq = parsedNum
//         }
//       }
//     }

//     // Determine the next loop index sequence
//     const nextSeq = maxSeq > 0 ? maxSeq + 1 : fallbackSeq

//     return res.status(200).json({
//       success: true,
//       data: {
//         nextSeq,
//         maxSeq: maxSeq > 0 ? maxSeq : fallbackSeq - 1
//       }
//     })
//   } catch (err) {
//     next(err)
//   }
// }

// export const checkInwardNoExists = async (req, res, next) => {
//   try {
//     const { companyId, inwardNo } = req.query

//     if (!companyId || !inwardNo) {
//       return res
//         .status(400)
//         .json({ success: false, error: 'Company ID and Inward No are required.' })
//     }

//     const cid = parseInt(companyId)

//     const existing = await prisma.transBook.findFirst({
//       where: {
//         companyId: cid,
//         docNo: inwardNo.trim()
//       }
//     })

//     return res.status(200).json({ success: true, exists: !!existing })
//   } catch (err) {
//     next(err)
//   }
// }

// // Stubs for placeholder routing requirements
// export const getPurchases = async (req, res, next) => {
//   res.json({ success: true, data: [] })
// }
// export const getPurchaseById = async (req, res, next) => {
//   res.json({ success: true, data: {} })
// }
// export const createPurchase = async (req, res, next) => {
//   res.json({ success: true, data: {} })
// }
// export const updatePurchase = async (req, res, next) => {
//   res.json({ success: true, data: {} })
// }
// export const deletePurchase = async (req, res, next) => {
//   res.json({ success: true, data: {} })
// }
// export const permanentDeletePurchase = async (req, res, next) => {
//   res.json({ success: true, data: {} })
// }

// // src/main/api/controllers/purchase.controller.js

// import prisma from '../../database/client.js'

// // ── GET ALL PURCHASES ────────────────────────────────────────────────────────
// export const getPurchases = async (req, res, next) => {
//   try {
//     const { companyId, transType = 'Purchase', showDeleted = 'false' } = req.query

//     if (!companyId) {
//       return res.status(400).json({ success: false, error: 'Company ID is required.' })
//     }

//     const cid = parseInt(companyId)

//     const purchases = await prisma.transBook.findMany({
//       where: {
//         companyId: cid,
//         transType: transType,
//         isDeleted: showDeleted === 'true'
//       },
//       include: {
//         crLedger: true,
//         drLedger: true,
//         purchaseTransaction: true,
//         transItems: {
//           orderBy: { sortOrder: 'asc' }
//         }
//       },
//       orderBy: {
//         id: 'desc'
//       }
//     })

//     return res.status(200).json({ success: true, data: purchases })
//   } catch (err) {
//     next(err)
//   }
// }

// // ── GET PURCHASE BY ID ───────────────────────────────────────────────────────
// export const getPurchaseById = async (req, res, next) => {
//   try {
//     const { id } = req.params

//     const purchase = await prisma.transBook.findUnique({
//       where: { id: parseInt(id) },
//       include: {
//         crLedger: true,
//         drLedger: true,
//         purchaseTransaction: true,
//         transItems: {
//           orderBy: { sortOrder: 'asc' }
//         }
//       }
//     })

//     if (!purchase) {
//       return res.status(404).json({ success: false, error: 'Transaction record not found.' })
//     }

//     return res.status(200).json({ success: true, data: purchase })
//   } catch (err) {
//     next(err)
//   }
// }

// // ── CREATE PURCHASE / RETURN ENTRY ───────────────────────────────────────────
// export const createPurchase = async (req, res, next) => {
//   try {
//     const {
//       companyId,
//       transType, // 'Purchase' | 'PurchaseReturn'
//       docNo,
//       transDate,
//       crLedgerId,
//       drLedgerId,
//       inwardNo,
//       transRemark,
//       netAmount,
//       hsnCode,
//       roundOff,
//       stateCode,
//       stateLabel,
//       addressFull,
//       isCash,
//       manualPartyName,
//       items
//     } = req.body

//     if (!companyId || !transType || !items || !Array.isArray(items)) {
//       return res
//         .status(400)
//         .json({ success: false, error: 'Missing mandatory request payload parameters.' })
//     }

//     const newTransaction = await prisma.$transaction(async (tx) => {
//       const bookEntry = await tx.transBook.create({
//         data: {
//           companyId: parseInt(companyId),
//           transType,
//           docNo,
//           transDate,
//           crLedgerId: crLedgerId ? parseInt(crLedgerId) : null,
//           drLedgerId: drLedgerId ? parseInt(drLedgerId) : null,
//           inwardNo,
//           transRemark,
//           netAmount: parseFloat(netAmount) || 0,
//           purchaseTransaction: {
//             create: {
//               hsnCode,
//               roundOff: parseFloat(roundOff) || 0,
//               stateCode,
//               stateLabel,
//               addressFull,
//               isCash: !!isCash,
//               manualPartyName
//             }
//           },
//           transItems: {
//             create: items.map((item, index) => ({
//               itemId: item.itemId ? parseInt(item.itemId) : null,
//               itemName: item.itemName,
//               itemSku: item.itemSku,
//               itemUom: item.itemUom,
//               itemHsn: item.itemHsn,
//               itemQty: parseFloat(item.itemQty) || 0,
//               itemRate: parseFloat(item.itemRate) || 0,
//               itemTaxrate: parseFloat(item.itemTaxrate) || 0,
//               itemTaxAmt: parseFloat(item.itemTaxAmt) || 0,
//               itemTotal: parseFloat(item.itemTotal) || 0,
//               itemBatch: item.itemBatch,
//               itemExpiry: item.itemExpiry,
//               itemRemark: item.itemRemark,
//               sortOrder: index
//             }))
//           }
//         },
//         include: {
//           purchaseTransaction: true,
//           transItems: true
//         }
//       })
//       return bookEntry
//     })

//     return res.status(201).json({ success: true, data: newTransaction })
//   } catch (err) {
//     next(err)
//   }
// }

// // ── UPDATE PURCHASE / RETURN ENTRY ───────────────────────────────────────────
// export const updatePurchase = async (req, res, next) => {
//   try {
//     const { id } = req.params
//     const {
//       docNo,
//       transDate,
//       crLedgerId,
//       drLedgerId,
//       inwardNo,
//       transRemark,
//       netAmount,
//       hsnCode,
//       roundOff,
//       stateCode,
//       stateLabel,
//       addressFull,
//       isCash,
//       manualPartyName,
//       items
//     } = req.body

//     const transId = parseInt(id)

//     const updatedTransaction = await prisma.$transaction(async (tx) => {
//       // Clear previously assigned array components to make room for cleaner updates
//       await tx.transItem.deleteMany({ where: { transId } })

//       return tx.transBook.update({
//         where: { id: transId },
//         data: {
//           docNo,
//           transDate,
//           crLedgerId: crLedgerId ? parseInt(crLedgerId) : null,
//           drLedgerId: drLedgerId ? parseInt(drLedgerId) : null,
//           inwardNo,
//           transRemark,
//           netAmount: parseFloat(netAmount) || 0,
//           purchaseTransaction: {
//             update: {
//               hsnCode,
//               roundOff: parseFloat(roundOff) || 0,
//               stateCode,
//               stateLabel,
//               addressFull,
//               isCash: !!isCash,
//               manualPartyName
//             }
//           },
//           transItems: {
//             create: items.map((item, index) => ({
//               itemId: item.itemId ? parseInt(item.itemId) : null,
//               itemName: item.itemName,
//               itemSku: item.itemSku,
//               itemUom: item.itemUom,
//               itemHsn: item.itemHsn,
//               itemQty: parseFloat(item.itemQty) || 0,
//               itemRate: parseFloat(item.itemRate) || 0,
//               itemTaxrate: parseFloat(item.itemTaxrate) || 0,
//               itemTaxAmt: parseFloat(item.itemTaxAmt) || 0,
//               itemTotal: parseFloat(item.itemTotal) || 0,
//               itemBatch: item.itemBatch,
//               itemExpiry: item.itemExpiry,
//               itemRemark: item.itemRemark,
//               sortOrder: index
//             }))
//           }
//         },
//         include: {
//           purchaseTransaction: true,
//           transItems: true
//         }
//       })
//     })

//     return res.status(200).json({ success: true, data: updatedTransaction })
//   } catch (err) {
//     next(err)
//   }
// }

// // ── SOFT DELETE TRANSACTION ──────────────────────────────────────────────────
// export const deletePurchase = async (req, res, next) => {
//   try {
//     const { id } = req.params
//     const { deletedBy = 'Admin' } = req.body

//     const updated = await prisma.transBook.update({
//       where: { id: parseInt(id) },
//       data: {
//         isDeleted: true,
//         deletedBy: deletedBy
//       }
//     })

//     return res.status(200).json({ success: true, data: updated })
//   } catch (err) {
//     next(err)
//   }
// }

// // ── PERMANENT HARD DELETE TRANSACTION ────────────────────────────────────────
// export const permanentDeletePurchase = async (req, res, next) => {
//   try {
//     const { id } = req.params

//     await prisma.transBook.delete({
//       where: { id: parseInt(id) }
//     })

//     return res
//       .status(200)
//       .json({ success: true, message: 'Record purged from database completely.' })
//   } catch (err) {
//     next(err)
//   }
// }

// // ── AUTOMATED SEQUENTIAL INCREMENTING HELPER ─────────────────────────────────
// export const getNextInwardNo = async (req, res, next) => {
//   try {
//     const { companyId, prefix = 'P-', startSeq = '1001' } = req.query

//     if (!companyId) {
//       return res.status(400).json({ success: false, error: 'Company ID is required.' })
//     }

//     const cid = parseInt(companyId)
//     const fallbackSeq = parseInt(startSeq) || 1001

//     const transType =
//       prefix.startsWith('DN') || prefix.startsWith('RET') || prefix.startsWith('PR/')
//         ? 'PurchaseReturn'
//         : 'Purchase'

//     const lastTransactions = await prisma.transBook.findMany({
//       where: {
//         companyId: cid,
//         transType: transType,
//         docNo: { startsWith: prefix }
//       },
//       orderBy: { id: 'desc' },
//       take: 10
//     })

//     let maxSeq = 0

//     if (lastTransactions.length > 0) {
//       for (const tx of lastTransactions) {
//         if (!tx.docNo) continue
//         const numPart = tx.docNo.substring(prefix.length).replace(/\D/g, '')
//         const parsedNum = parseInt(numPart)
//         if (!isNaN(parsedNum) && parsedNum > maxSeq) {
//           maxSeq = parsedNum
//         }
//       }
//     }

//     const nextSeq = maxSeq > 0 ? maxSeq + 1 : fallbackSeq

//     return res.status(200).json({
//       success: true,
//       data: {
//         nextSeq,
//         maxSeq: maxSeq > 0 ? maxSeq : fallbackSeq - 1
//       }
//     })
//   } catch (err) {
//     next(err)
//   }
// }

// // ── CHECK INWARD NUMBER CONFLICTS ────────────────────────────────────────────
// export const checkInwardNoExists = async (req, res, next) => {
//   try {
//     const { companyId, inwardNo } = req.query

//     if (!companyId || !inwardNo) {
//       return res
//         .status(400)
//         .json({ success: false, error: 'Company ID and Inward No are required.' })
//     }

//     const cid = parseInt(companyId)

//     const existing = await prisma.transBook.findFirst({
//       where: {
//         companyId: cid,
//         docNo: inwardNo.trim()
//       }
//     })

//     return res.status(200).json({ success: true, exists: !!existing })
//   } catch (err) {
//     next(err)
//   }
// }



// src/main/api/controllers/purchase.controller.js

import prisma from '../../database/client.js'
import { scanPurchaseBillWithLocalOcr } from '../services/documentAuditor.service.js'

// ── GET ALL PURCHASES ────────────────────────────────────────────────────────
export const getPurchases = async (req, res, next) => {
  try {
    const { companyId, transType = 'Purchase', showDeleted = 'false' } = req.query

    if (!companyId) {
      return res.status(400).json({ success: false, error: 'Company ID is required.' })
    }

    const cid = parseInt(companyId)

    const purchases = await prisma.transBook.findMany({
      where: {
        companyId: cid,
        transType: transType,
        isDeleted: showDeleted === 'true'
      },
      include: {
        crLedger: true,
        drLedger: true,
        purchaseTransaction: true,
        transItems: {
          orderBy: { sortOrder: 'asc' }
        }
      },
      orderBy: {
        id: 'desc'
      }
    })

    return res.status(200).json({ success: true, data: purchases })
  } catch (err) {
    next(err)
  }
}

// ── GET PURCHASE BY ID ───────────────────────────────────────────────────────
export const getPurchaseById = async (req, res, next) => {
  try {
    const { id } = req.params

    const purchase = await prisma.transBook.findUnique({
      where: { id: parseInt(id) },
      include: {
        crLedger: true,
        drLedger: true,
        purchaseTransaction: true,
        transItems: {
          orderBy: { sortOrder: 'asc' }
        }
      }
    })

    if (!purchase) {
      return res.status(404).json({ success: false, error: 'Transaction record not found.' })
    }

    return res.status(200).json({ success: true, data: purchase })
  } catch (err) {
    next(err)
  }
}

// ── CREATE PURCHASE / RETURN ENTRY ───────────────────────────────────────────
export const createPurchase = async (req, res, next) => {
  try {
    const {
      companyId,
      transType, // 'Purchase' | 'PurchaseReturn'
      docNo,
      transDate,
      crLedgerId,
      drLedgerId,
      inwardNo,
      transRemark,
      netAmount,
      hsnCode,
      roundOff,
      stateCode,
      stateLabel,
      addressFull,
      isCash,
      manualPartyName,
      items
    } = req.body

    if (!companyId || !transType || !items || !Array.isArray(items)) {
      return res
        .status(400)
        .json({ success: false, error: 'Missing mandatory request payload parameters.' })
    }

    const newTransaction = await prisma.$transaction(async (tx) => {
      const bookEntry = await tx.transBook.create({
        data: {
          companyId: parseInt(companyId),
          transType,
          docNo,
          transDate,
          crLedgerId: crLedgerId ? parseInt(crLedgerId) : null,
          drLedgerId: drLedgerId ? parseInt(drLedgerId) : null,
          inwardNo,
          transRemark,
          netAmount: parseFloat(netAmount) || 0,
          purchaseTransaction: {
            create: {
              hsnCode,
              roundOff: parseFloat(roundOff) || 0,
              stateCode,
              stateLabel,
              addressFull,
              isCash: !!isCash,
              manualPartyName
            }
          },
          transItems: {
            create: items.map((item, index) => ({
              itemId: item.itemId ? parseInt(item.itemId) : null,
              itemName: item.itemName,
              itemSku: item.itemSku,
              itemUom: item.itemUom,
              itemHsn: item.itemHsn,
              itemQty: parseFloat(item.itemQty) || 0,
              itemRate: parseFloat(item.itemRate) || 0,
              itemTaxrate: parseFloat(item.itemTaxrate) || 0,
              itemTaxAmt: parseFloat(item.itemTaxAmt) || 0,
              itemTotal: parseFloat(item.itemTotal) || 0,
              itemBatch: item.itemBatch,
              itemExpiry: item.itemExpiry,
              itemRemark: item.itemRemark,
              sortOrder: index
            }))
          }
        },
        include: {
          purchaseTransaction: true,
          transItems: true
        }
      })
      return bookEntry
    })

    return res.status(201).json({ success: true, data: newTransaction })
  } catch (err) {
    next(err)
  }
}

// ── UPDATE PURCHASE / RETURN ENTRY ───────────────────────────────────────────
export const updatePurchase = async (req, res, next) => {
  try {
    const { id } = req.params
    const {
      docNo,
      transDate,
      crLedgerId,
      drLedgerId,
      inwardNo,
      transRemark,
      netAmount,
      hsnCode,
      roundOff,
      stateCode,
      stateLabel,
      addressFull,
      isCash,
      manualPartyName,
      items
    } = req.body

    const transId = parseInt(id)

    const updatedTransaction = await prisma.$transaction(async (tx) => {
      // Clear previously assigned array components to make room for cleaner updates
      await tx.transItem.deleteMany({ where: { transId } })

      return tx.transBook.update({
        where: { id: transId },
        data: {
          docNo,
          transDate,
          crLedgerId: crLedgerId ? parseInt(crLedgerId) : null,
          drLedgerId: drLedgerId ? parseInt(drLedgerId) : null,
          inwardNo,
          transRemark,
          netAmount: parseFloat(netAmount) || 0,
          purchaseTransaction: {
            update: {
              hsnCode,
              roundOff: parseFloat(roundOff) || 0,
              stateCode,
              stateLabel,
              addressFull,
              isCash: !!isCash,
              manualPartyName
            }
          },
          transItems: {
            create: items.map((item, index) => ({
              itemId: item.itemId ? parseInt(item.itemId) : null,
              itemName: item.itemName,
              itemSku: item.itemSku,
              itemUom: item.itemUom,
              itemHsn: item.itemHsn,
              itemQty: parseFloat(item.itemQty) || 0,
              itemRate: parseFloat(item.itemRate) || 0,
              itemTaxrate: parseFloat(item.itemTaxrate) || 0,
              itemTaxAmt: parseFloat(item.itemTaxAmt) || 0,
              itemTotal: parseFloat(item.itemTotal) || 0,
              itemBatch: item.itemBatch,
              itemExpiry: item.itemExpiry,
              itemRemark: item.itemRemark,
              sortOrder: index
            }))
          }
        },
        include: {
          purchaseTransaction: true,
          transItems: true
        }
      })
    })

    return res.status(200).json({ success: true, data: updatedTransaction })
  } catch (err) {
    next(err)
  }
}

// ── SOFT DELETE TRANSACTION ──────────────────────────────────────────────────
export const deletePurchase = async (req, res, next) => {
  try {
    const { id } = req.params
    const { deletedBy = 'Admin' } = req.body

    const updated = await prisma.transBook.update({
      where: { id: parseInt(id) },
      data: {
        isDeleted: true,
        deletedBy: deletedBy
      }
    })

    return res.status(200).json({ success: true, data: updated })
  } catch (err) {
    next(err)
  }
}

// ── PERMANENT HARD DELETE TRANSACTION ────────────────────────────────────────
export const permanentDeletePurchase = async (req, res, next) => {
  try {
    const { id } = req.params

    await prisma.transBook.delete({
      where: { id: parseInt(id) }
    })

    return res
      .status(200)
      .json({ success: true, message: 'Record purged from database completely.' })
  } catch (err) {
    next(err)
  }
}

// ── AUTOMATED SEQUENTIAL INCREMENTING HELPER ─────────────────────────────────
export const getNextInwardNo = async (req, res, next) => {
  try {
    const { companyId, prefix = 'P-', startSeq = '1001' } = req.query

    if (!companyId) {
      return res.status(400).json({ success: false, error: 'Company ID is required.' })
    }

    const cid = parseInt(companyId)
    const fallbackSeq = parseInt(startSeq) || 1001

    const transType =
      prefix.startsWith('DN') || prefix.startsWith('RET') || prefix.startsWith('PR/')
        ? 'PurchaseReturn'
        : 'Purchase'

    // Query all records with inwardNo matching prefix to compute true maximum
    const transactions = await prisma.transBook.findMany({
      where: {
        companyId: cid,
        transType: transType,
        inwardNo: { startsWith: prefix }
      },
      select: { inwardNo: true }
    })

    let maxSeq = 0

    if (transactions.length > 0) {
      for (const tx of transactions) {
        if (!tx.inwardNo) continue
        const numPart = tx.inwardNo.substring(prefix.length).replace(/\D/g, '')
        const parsedNum = parseInt(numPart)
        if (!isNaN(parsedNum) && parsedNum > maxSeq) {
          maxSeq = parsedNum
        }
      }
    }

    const nextSeq = maxSeq > 0 ? maxSeq + 1 : fallbackSeq

    return res.status(200).json({
      success: true,
      data: {
        nextSeq,
        maxSeq: maxSeq > 0 ? maxSeq : fallbackSeq - 1
      }
    })
  } catch (err) {
    next(err)
  }
}

// ── CHECK INWARD NUMBER CONFLICTS ────────────────────────────────────────────
export const checkInwardNoExists = async (req, res, next) => {
  try {
    const { companyId, inwardNo } = req.query

    if (!companyId || !inwardNo) {
      return res
        .status(400)
        .json({ success: false, error: 'Company ID and Inward No are required.' })
    }

    const cid = parseInt(companyId)

    // FIXED: Check against inwardNo field (not docNo)
    const existing = await prisma.transBook.findFirst({
      where: {
        companyId: cid,
        inwardNo: inwardNo.trim()
      }
    })

    return res.status(200).json({ success: true, exists: !!existing })
  } catch (err) {
    next(err)
  }
}

// ── SCAN PURCHASE BILL PDF / IMAGE ───────────────────────────────────────────
export const scanPurchaseBillPdf = async (req, res, next) => {
  try {
    const {
      fileBase64,
      pageImages = [],
      mimeType = 'application/pdf',
      companyId,
      mode = 'auto',
      model,
      ollamaUrl
    } = req.body || {}

    if (!fileBase64 && (!Array.isArray(pageImages) || pageImages.length === 0)) {
      return res.status(400).json({ success: false, error: 'Please upload a purchase bill PDF or image.' })
    }

    let companyGstin = ''
    if (companyId) {
      const comp = await prisma.company.findUnique({
        where: { id: parseInt(companyId) },
        select: { gstin: true }
      })
      companyGstin = comp?.gstin || ''
    }

    const result = await scanPurchaseBillWithLocalOcr({
      fileBase64,
      pageImages,
      mimeType,
      companyGstin,
      mode,
      model,
      ollamaUrl
    })

    return res.status(200).json({ success: true, data: result })
  } catch (err) {
    next(err)
  }
}
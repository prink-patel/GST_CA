
import prisma from '../../database/client.js'
import { recordAuditLog } from '../utils/auditLogger.js'

// // ── GET ALL SALES ────────────────────────────────────────────────────────────
// export const getSales = async (req, res, next) => {
//   try {
//     const { companyId, showDeleted = 'false', sortKey = null, sortDir = 'asc' } = req.query

//     if (!companyId) {
//       return res.status(400).json({ success: false, error: 'Company ID is required.' })
//     }

//     const cid = parseInt(companyId)

//     const sales = await prisma.transBook.findMany({
//       where: {
//         companyId: cid,
//         transType: 'Sales',
//         isDeleted: showDeleted === 'true',
//       },
//       include: {
//         crLedger: true,
//         drLedger: true,
//         salesTransaction: true,
//         transItems: {
//           orderBy: { sortOrder: 'asc' },
//         },
//       },
//       orderBy: { id: 'desc' },
//     })

//     return res.status(200).json({ success: true, data: sales })
//   } catch (err) {
//     next(err)
//   }
// }

// // ── GET SALE BY ID ───────────────────────────────────────────────────────────
// export const getSaleById = async (req, res, next) => {
//   try {
//     const { id } = req.params

//     const sale = await prisma.transBook.findUnique({
//       where: { id: parseInt(id) },
//       include: {
//         crLedger: true,
//         drLedger: true,
//         salesTransaction: true,
//         transItems: {
//           orderBy: { sortOrder: 'asc' },
//         },
//       },
//     })

//     if (!sale) {
//       return res.status(404).json({ success: false, error: 'Sale record not found.' })
//     }

//     return res.status(200).json({ success: true, data: sale })
//   } catch (err) {
//     next(err)
//   }
// }

// // ── CREATE SALE ──────────────────────────────────────────────────────────────
// export const createSale = async (req, res, next) => {
//   try {
//     const {
//       companyId,
//       docNo,
//       transDate,
//       crLedgerId,
//       drLedgerId,
//       transRemark,
//       netAmount,
//       roundOff,
//       stateCode,
//       stateLabel,
//       addressFull,
//       isCash,
//       manualPartyName,
//       creditDays,
//       dueDate,
//       items,
//     } = req.body

//     if (!companyId || !items || !Array.isArray(items)) {
//       return res.status(400).json({ success: false, error: 'Missing mandatory request payload parameters.' })
//     }

//     const newSale = await prisma.$transaction(async (tx) => {
//       const bookEntry = await tx.transBook.create({
//         data: {
//           companyId: parseInt(companyId),
//           transType: 'Sales',
//           docNo,
//           transDate,
//           crLedgerId: crLedgerId ? parseInt(crLedgerId) : null,
//           drLedgerId: drLedgerId ? parseInt(drLedgerId) : null,
//           transRemark,
//           netAmount: parseFloat(netAmount) || 0,
//           salesTransaction: {
//             create: {
//               roundOff: parseFloat(roundOff) || 0,
//               stateCode,
//               stateLabel,
//               addressFull,
//               isCash: !!isCash,
//               manualPartyName: manualPartyName || null,
//               creditDays: creditDays ? String(creditDays) : null,
//               dueDate: dueDate || null,
//             },
//           },
//           transItems: {
//             create: items.map((item, index) => ({
//               itemId:      item.itemId ? parseInt(item.itemId) : null,
//               itemName:    item.itemName,
//               itemSku:     item.itemSku,
//               itemUom:     item.itemUom,
//               itemQty:     parseFloat(item.itemQty)     || 0,
//               itemRate:    parseFloat(item.itemRate)    || 0,
//               itemTaxrate: parseFloat(item.itemTaxrate) || 0,
//               itemTaxAmt:  parseFloat(item.itemTaxAmt)  || 0,
//               itemTotal:   parseFloat(item.itemTotal)   || 0,
//               itemBatch:   item.itemBatch  || null,
//               itemExpiry:  item.itemExpiry || null,
//               itemRemark:  item.itemRemark || null,
//               sortOrder:   index,
//             })),
//           },
//         },
//         include: {
//           salesTransaction: true,
//           transItems: true,
//         },
//       })
//       return bookEntry
//     })

//     return res.status(201).json({ success: true, data: newSale })
//   } catch (err) {
//     next(err)
//   }
// }

// // ── UPDATE SALE ──────────────────────────────────────────────────────────────
// export const updateSale = async (req, res, next) => {
//   try {
//     const { id } = req.params
//     const {
//       docNo,
//       transDate,
//       crLedgerId,
//       drLedgerId,
//       transRemark,
//       netAmount,
//       roundOff,
//       stateCode,
//       stateLabel,
//       addressFull,
//       isCash,
//       manualPartyName,
//       creditDays,
//       dueDate,
//       items,
//     } = req.body

//     const transId = parseInt(id)

//     const updatedSale = await prisma.$transaction(async (tx) => {
//       await tx.transItem.deleteMany({ where: { transId } })

//       return tx.transBook.update({
//         where: { id: transId },
//         data: {
//           docNo,
//           transDate,
//           crLedgerId: crLedgerId ? parseInt(crLedgerId) : null,
//           drLedgerId: drLedgerId ? parseInt(drLedgerId) : null,
//           transRemark,
//           netAmount: parseFloat(netAmount) || 0,
//           salesTransaction: {
//             update: {
//               roundOff:       parseFloat(roundOff) || 0,
//               stateCode,
//               stateLabel,
//               addressFull,
//               isCash:         !!isCash,
//               manualPartyName: manualPartyName || null,
//               creditDays:     creditDays ? String(creditDays) : null,
//               dueDate:        dueDate || null,
//             },
//           },
//           transItems: {
//             create: items.map((item, index) => ({
//               itemId:      item.itemId ? parseInt(item.itemId) : null,
//               itemName:    item.itemName,
//               itemSku:     item.itemSku,
//               itemUom:     item.itemUom,
//               itemQty:     parseFloat(item.itemQty)     || 0,
//               itemRate:    parseFloat(item.itemRate)    || 0,
//               itemTaxrate: parseFloat(item.itemTaxrate) || 0,
//               itemTaxAmt:  parseFloat(item.itemTaxAmt)  || 0,
//               itemTotal:   parseFloat(item.itemTotal)   || 0,
//               itemBatch:   item.itemBatch  || null,
//               itemExpiry:  item.itemExpiry || null,
//               itemRemark:  item.itemRemark || null,
//               sortOrder:   index,
//             })),
//           },
//         },
//         include: {
//           salesTransaction: true,
//           transItems: true,
//         },
//       })
//     })

//     return res.status(200).json({ success: true, data: updatedSale })
//   } catch (err) {
//     next(err)
//   }
// }

// // ── SOFT DELETE SALE ─────────────────────────────────────────────────────────
// export const softDeleteSale = async (req, res, next) => {
//   try {
//     const { id } = req.params
//     const { deletedBy = 'Admin' } = req.body

//     const updated = await prisma.transBook.update({
//       where: { id: parseInt(id) },
//       data: { isDeleted: true, deletedBy },
//     })

//     return res.status(200).json({ success: true, data: updated })
//   } catch (err) {
//     next(err)
//   }
// }

// // ── PERMANENT DELETE SALE ────────────────────────────────────────────────────
// export const permanentDeleteSale = async (req, res, next) => {
//   try {
//     const { id } = req.params

//     await prisma.transBook.delete({ where: { id: parseInt(id) } })

//     return res.status(200).json({ success: true, message: 'Sale permanently deleted.' })
//   } catch (err) {
//     next(err)
//   }
// }

// // ── GET NEXT INVOICE NO ──────────────────────────────────────────────────────
// export const getNextInvoiceNo = async (req, res, next) => {
//   try {
//     const { companyId, prefix = 'SAL-', startSeq = '10001' } = req.query

//     if (!companyId) {
//       return res.status(400).json({ success: false, error: 'Company ID is required.' })
//     }

//     const cid         = parseInt(companyId)
//     const fallbackSeq = parseInt(startSeq) || 10001

//     const lastRecords = await prisma.transBook.findMany({
//       where: {
//         companyId: cid,
//         transType: 'Sales',
//         docNo: { startsWith: prefix },
//       },
//       orderBy: { id: 'desc' },
//       take: 10,
//     })

//     let maxSeq = 0

//     for (const rec of lastRecords) {
//       if (!rec.docNo) continue
//       const numPart  = rec.docNo.substring(prefix.length).replace(/\D/g, '')
//       const parsed   = parseInt(numPart)
//       if (!isNaN(parsed) && parsed > maxSeq) maxSeq = parsed
//     }

//     const nextSeq = maxSeq > 0 ? maxSeq + 1 : fallbackSeq

//     return res.status(200).json({
//       success: true,
//       data: { nextSeq, maxSeq: maxSeq > 0 ? maxSeq : fallbackSeq - 1 },
//     })
//   } catch (err) {
//     next(err)
//   }
// }

// // ── CHECK INVOICE NO EXISTS ──────────────────────────────────────────────────
// export const checkInvoiceNoExists = async (req, res, next) => {
//   try {
//     const { companyId, invoiceNo } = req.query

//     if (!companyId || !invoiceNo) {
//       return res.status(400).json({ success: false, error: 'Company ID and Invoice No are required.' })
//     }

//     const existing = await prisma.transBook.findFirst({
//       where: {
//         companyId: parseInt(companyId),
//         transType: 'Sales',
//         docNo: invoiceNo.trim(),
//       },
//     })

//     return res.status(200).json({ success: true, exists: !!existing })
//   } catch (err) {
//     next(err)
//   }
// }

// // ── GET ALL SALES ────────────────────────────────────────────────────────────
// export const getSales = async (req, res, next) => {
//   try {
//     const { companyId, showDeleted = 'false', sortKey = null, sortDir = 'asc' } = req.query

//     if (!companyId) {
//       return res.status(400).json({ success: false, error: 'Company ID is required.' })
//     }

//     const cid = parseInt(companyId)

//     const sales = await prisma.transBook.findMany({
//       where: {
//         companyId: cid,
//         transType: 'Sales',
//         isDeleted: showDeleted === 'true',
//       },
//       include: {
//         crLedger: true,
//         drLedger: true,
//         transItems: {
//           orderBy: { sortOrder: 'asc' },
//         },
//       },
//       orderBy: { id: 'desc' },
//     })

//     return res.status(200).json({ success: true, data: sales })
//   } catch (err) {
//     next(err)
//   }
// }

// // ── GET SALE BY ID ───────────────────────────────────────────────────────────
// export const getSaleById = async (req, res, next) => {
//   try {
//     const { id } = req.params

//     const sale = await prisma.transBook.findUnique({
//       where: { id: parseInt(id) },
//       include: {
//         crLedger: true,
//         drLedger: true,
//         transItems: {
//           orderBy: { sortOrder: 'asc' },
//         },
//       },
//     })

//     if (!sale) {
//       return res.status(404).json({ success: false, error: 'Sale record not found.' })
//     }

//     return res.status(200).json({ success: true, data: sale })
//   } catch (err) {
//     next(err)
//   }
// }

// // ── CREATE SALE ──────────────────────────────────────────────────────────────
// export const createSale = async (req, res, next) => {
//   try {
//     const {
//       companyId,
//       docNo,
//       transDate,
//       crLedgerId,
//       drLedgerId,
//       transRemark,
//       netAmount,
//       roundOff,
//       stateCode,
//       stateLabel,
//       addressFull,
//       isCash,
//       manualPartyName,
//       creditDays,
//       dueDate,
//       items,
//     } = req.body

//     if (!companyId || !items || !Array.isArray(items)) {
//       return res.status(400).json({ success: false, error: 'Missing mandatory request payload parameters.' })
//     }

//     // ✅ Validate and sanitize ledger IDs - convert to null if empty/invalid
//     const sanitizeLedgerId = (val) => {
//       if (!val) return null
//       const parsed = parseInt(val)
//       return isNaN(parsed) ? null : parsed
//     }

//     const parsedCrLedgerId = sanitizeLedgerId(crLedgerId)
//     const parsedDrLedgerId = sanitizeLedgerId(drLedgerId)

//     // ✅ Validate that CR ledger is provided (required for sales)
//     if (!parsedCrLedgerId && crLedgerId) {
//       return res.status(400).json({ success: false, error: 'Invalid Customer Ledger ID provided.' })
//     }

//     const newSale = await prisma.$transaction(async (tx) => {
//       // ✅ Build data object with proper relations
//       const createData = {
//         companyId: parseInt(companyId),
//         transType: 'Sales',
//         docNo,
//         transDate,
//         transRemark,
//         netAmount: parseFloat(netAmount) || 0,
//         salesTransaction: {
//           create: {
//             roundOff: parseFloat(roundOff) || 0,
//             stateCode,
//             stateLabel,
//             addressFull,
//             isCash: !!isCash,
//             manualPartyName: manualPartyName || null,
//             creditDays: creditDays ? String(creditDays) : null,
//             dueDate: dueDate || null,
//           },
//         },
//         transItems: {
//           create: items.map((item, index) => ({
//             itemId:      item.itemId ? parseInt(item.itemId) : null,
//             itemName:    item.itemName,
//             itemSku:     item.itemSku,
//             itemUom:     item.itemUom,
//             itemQty:     parseFloat(item.itemQty)     || 0,
//             itemRate:    parseFloat(item.itemRate)    || 0,
//             itemTaxrate: parseFloat(item.itemTaxrate) || 0,
//             itemTaxAmt:  parseFloat(item.itemTaxAmt)  || 0,
//             itemTotal:   parseFloat(item.itemTotal)   || 0,
//             itemBatch:   item.itemBatch  || null,
//             itemExpiry:  item.itemExpiry || null,
//             itemRemark:  item.itemRemark || null,
//             sortOrder:   index,
//           })),
//         },
//       }

//       // ✅ Add ledger connections only if valid
//       if (parsedCrLedgerId) {
//         createData.crLedger = { connect: { id: parsedCrLedgerId } }
//       }

//       if (parsedDrLedgerId) {
//         createData.drLedger = { connect: { id: parsedDrLedgerId } }
//       }

//       const bookEntry = await tx.transBook.create({
//         data: createData,
//         include: {
//           salesTransaction: true,
//           transItems: true,
//           crLedger: true,
//           drLedger: true,
//         },
//       })
      
//       return bookEntry
//     })

//     return res.status(201).json({ success: true, data: newSale })
//   } catch (err) {
//     console.error('[createSale Error]:', err)
//     next(err)
//   }
// }

// // ── UPDATE SALE ──────────────────────────────────────────────────────────────
// export const updateSale = async (req, res, next) => {
//   try {
//     const { id } = req.params
//     const {
//       docNo,
//       transDate,
//       crLedgerId,
//       drLedgerId,
//       transRemark,
//       netAmount,
//       roundOff,
//       stateCode,
//       stateLabel,
//       addressFull,
//       isCash,
//       manualPartyName,
//       creditDays,
//       dueDate,
//       items,
//     } = req.body

//     const transId = parseInt(id)

//     // ✅ Validate and sanitize ledger IDs - convert to null if empty/invalid
//     const sanitizeLedgerId = (val) => {
//       if (!val) return null
//       const parsed = parseInt(val)
//       return isNaN(parsed) ? null : parsed
//     }

//     const parsedCrLedgerId = sanitizeLedgerId(crLedgerId)
//     const parsedDrLedgerId = sanitizeLedgerId(drLedgerId)

//     // ✅ Validate that CR ledger is provided (required for sales)
//     if (!parsedCrLedgerId && crLedgerId) {
//       return res.status(400).json({ success: false, error: 'Invalid Customer Ledger ID provided.' })
//     }

//     const updatedSale = await prisma.$transaction(async (tx) => {
//       await tx.transItem.deleteMany({ where: { transId } })

//       // ✅ Build data object with proper relations
//       const updateData = {
//         docNo,
//         transDate,
//         transRemark,
//         netAmount: parseFloat(netAmount) || 0,
//         salesTransaction: {
//           update: {
//             roundOff: parseFloat(roundOff) || 0,
//             stateCode,
//             stateLabel,
//             addressFull,
//             isCash: !!isCash,
//             manualPartyName: manualPartyName || null,
//             creditDays: creditDays ? String(creditDays) : null,
//             dueDate: dueDate || null,
//           },
//         },
//         transItems: {
//           create: items.map((item, index) => ({
//             itemId:      item.itemId ? parseInt(item.itemId) : null,
//             itemName:    item.itemName,
//             itemSku:     item.itemSku,
//             itemUom:     item.itemUom,
//             itemQty:     parseFloat(item.itemQty)     || 0,
//             itemRate:    parseFloat(item.itemRate)    || 0,
//             itemTaxrate: parseFloat(item.itemTaxrate) || 0,
//             itemTaxAmt:  parseFloat(item.itemTaxAmt)  || 0,
//             itemTotal:   parseFloat(item.itemTotal)   || 0,
//             itemBatch:   item.itemBatch  || null,
//             itemExpiry:  item.itemExpiry || null,
//             itemRemark:  item.itemRemark || null,
//             sortOrder:   index,
//           })),
//         },
//       }

//       // ✅ Add ledger connections only if valid
//       if (parsedCrLedgerId) {
//         updateData.crLedger = { connect: { id: parsedCrLedgerId } }
//       } else {
//         updateData.crLedger = { disconnect: true }
//       }

//       if (parsedDrLedgerId) {
//         updateData.drLedger = { connect: { id: parsedDrLedgerId } }
//       } else {
//         updateData.drLedger = { disconnect: true }
//       }

//       return tx.transBook.update({
//         where: { id: transId },
//         data: updateData,
//         include: {
//           salesTransaction: true,
//           transItems: true,
//           crLedger: true,
//           drLedger: true,
//         },
//       })
//     })

//     return res.status(200).json({ success: true, data: updatedSale })
//   } catch (err) {
//     console.error('[updateSale Error]:', err)
//     next(err)
//   }
// }

// // ── SOFT DELETE SALE ─────────────────────────────────────────────────────────
// export const softDeleteSale = async (req, res, next) => {
//   try {
//     const { id } = req.params
//     const { deletedBy = 'Admin' } = req.body

//     const updated = await prisma.transBook.update({
//       where: { id: parseInt(id) },
//       data: { isDeleted: true, deletedBy },
//     })

//     return res.status(200).json({ success: true, data: updated })
//   } catch (err) {
//     next(err)
//   }
// }

// // ── PERMANENT DELETE SALE ────────────────────────────────────────────────────
// export const permanentDeleteSale = async (req, res, next) => {
//   try {
//     const { id } = req.params

//     await prisma.transBook.delete({ where: { id: parseInt(id) } })

//     return res.status(200).json({ success: true, message: 'Sale permanently deleted.' })
//   } catch (err) {
//     next(err)
//   }
// }

// // ── GET NEXT INVOICE NO ──────────────────────────────────────────────────────
// export const getNextInvoiceNo = async (req, res, next) => {
//   try {
//     const { companyId, prefix = 'SAL-', startSeq = '10001' } = req.query

//     if (!companyId) {
//       return res.status(400).json({ success: false, error: 'Company ID is required.' })
//     }

//     const cid         = parseInt(companyId)
//     const fallbackSeq = parseInt(startSeq) || 10001

//     const lastRecords = await prisma.transBook.findMany({
//       where: {
//         companyId: cid,
//         transType: 'Sales',
//         docNo: { startsWith: prefix },
//       },
//       orderBy: { id: 'desc' },
//       take: 10,
//     })

//     let maxSeq = 0

//     for (const rec of lastRecords) {
//       if (!rec.docNo) continue
//       const numPart  = rec.docNo.substring(prefix.length).replace(/\D/g, '')
//       const parsed   = parseInt(numPart)
//       if (!isNaN(parsed) && parsed > maxSeq) maxSeq = parsed
//     }

//     const nextSeq = maxSeq > 0 ? maxSeq + 1 : fallbackSeq

//     return res.status(200).json({
//       success: true,
//       data: { nextSeq, maxSeq: maxSeq > 0 ? maxSeq : fallbackSeq - 1 },
//     })
//   } catch (err) {
//     next(err)
//   }
// }

// // ── CHECK INVOICE NO EXISTS ──────────────────────────────────────────────────
// export const checkInvoiceNoExists = async (req, res, next) => {
//   try {
//     const { companyId, invoiceNo } = req.query

//     if (!companyId || !invoiceNo) {
//       return res.status(400).json({ success: false, error: 'Company ID and Invoice No are required.' })
//     }

//     const existing = await prisma.transBook.findFirst({
//       where: {
//         companyId: parseInt(companyId),
//         transType: 'Sales',
//         docNo: invoiceNo.trim(),
//       },
//     })

//     return res.status(200).json({ success: true, exists: !!existing })
//   } catch (err) {
//     next(err)
//   }
// }



// // ── GET ALL SALES (supports transType filter) ────────────────────────────────
// export const getSales = async (req, res, next) => {
//   try {
//     const { companyId, showDeleted = 'false', transType = 'Sales' } = req.query

//     if (!companyId) {
//       return res.status(400).json({ success: false, error: 'Company ID is required.' })
//     }

//     const cid = parseInt(companyId)

//     const sales = await prisma.transBook.findMany({
//       where: {
//         companyId: cid,
//         transType: transType,
//         isDeleted: showDeleted === 'true',
//       },
//       include: {
//         crLedger: true,
//         drLedger: true,
//         transItems: {
//           orderBy: { sortOrder: 'asc' },
//         },
//         salesTransaction: true,
//       },
//       orderBy: { id: 'desc' },
//     })

//     return res.status(200).json({ success: true, data: sales })
//   } catch (err) {
//     next(err)
//   }
// }

// // ── GET SALE BY ID ───────────────────────────────────────────────────────────
// export const getSaleById = async (req, res, next) => {
//   try {
//     const { id } = req.params

//     const sale = await prisma.transBook.findUnique({
//       where: { id: parseInt(id) },
//       include: {
//         crLedger: true,
//         drLedger: true,
//         transItems: {
//           orderBy: { sortOrder: 'asc' },
//         },
//         salesTransaction: true,
//       },
//     })

//     if (!sale) {
//       return res.status(404).json({ success: false, error: 'Sale record not found.' })
//     }

//     return res.status(200).json({ success: true, data: sale })
//   } catch (err) {
//     next(err)
//   }
// }

// // ── CREATE SALE ──────────────────────────────────────────────────────────────
// export const createSale = async (req, res, next) => {
//   try {
//     const {
//       companyId,
//       transType = 'Sales',
//       docNo,
//       transDate,
//       crLedgerId,
//       drLedgerId,
//       inwardNo,
//       transRemark,
//       netAmount,
//       roundOff,
//       stateCode,
//       stateLabel,
//       addressFull,
//       isCash,
//       manualPartyName,
//       creditDays,
//       dueDate,
//       items,
//     } = req.body

//     if (!companyId || !items || !Array.isArray(items)) {
//       return res.status(400).json({ success: false, error: 'Missing mandatory request payload parameters.' })
//     }

//     const sanitizeLedgerId = (val) => {
//       if (!val) return null
//       const parsed = parseInt(val)
//       return isNaN(parsed) ? null : parsed
//     }

//     const parsedCrLedgerId = sanitizeLedgerId(crLedgerId)
//     const parsedDrLedgerId = sanitizeLedgerId(drLedgerId)

//     if (!parsedCrLedgerId && crLedgerId) {
//       return res.status(400).json({ success: false, error: 'Invalid Customer Ledger ID provided.' })
//     }

//     const newSale = await prisma.$transaction(async (tx) => {
//       const createData = {
//         companyId: parseInt(companyId),
//         transType: transType,
//         docNo,
//         transDate,
//         inwardNo: inwardNo || null,
//         transRemark,
//         netAmount: parseFloat(netAmount) || 0,
//         salesTransaction: {
//           create: {
//             roundOff: parseFloat(roundOff) || 0,
//             stateCode,
//             stateLabel,
//             addressFull,
//             isCash: !!isCash,
//             manualPartyName: manualPartyName || null,
//             creditDays: creditDays ? String(creditDays) : null,
//             dueDate: dueDate || null,
//           },
//         },
//         transItems: {
//           create: items.map((item, index) => ({
//             itemId:      item.itemId ? parseInt(item.itemId) : null,
//             itemName:    item.itemName,
//             itemSku:     item.itemSku,
//             itemUom:     item.itemUom,
//             itemQty:     parseFloat(item.itemQty)     || 0,
//             itemRate:    parseFloat(item.itemRate)    || 0,
//             itemTaxrate: parseFloat(item.itemTaxrate) || 0,
//             itemTaxAmt:  parseFloat(item.itemTaxAmt)  || 0,
//             itemTotal:   parseFloat(item.itemTotal)   || 0,
//             itemBatch:   item.itemBatch  || null,
//             itemExpiry:  item.itemExpiry || null,
//             itemRemark:  item.itemRemark || null,
//             sortOrder:   index,
//           })),
//         },
//       }

//       if (parsedCrLedgerId) {
//         createData.crLedger = { connect: { id: parsedCrLedgerId } }
//       }

//       if (parsedDrLedgerId) {
//         createData.drLedger = { connect: { id: parsedDrLedgerId } }
//       }

//       const bookEntry = await tx.transBook.create({
//         data: createData,
//         include: {
//           salesTransaction: true,
//           transItems: true,
//           crLedger: true,
//           drLedger: true,
//         },
//       })

//       return bookEntry
//     })

//     return res.status(201).json({ success: true, data: newSale })
//   } catch (err) {
//     console.error('[createSale Error]:', err)
//     next(err)
//   }
// }

// // ── UPDATE SALE ──────────────────────────────────────────────────────────────
// export const updateSale = async (req, res, next) => {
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
//       roundOff,
//       stateCode,
//       stateLabel,
//       addressFull,
//       isCash,
//       manualPartyName,
//       creditDays,
//       dueDate,
//       items,
//     } = req.body

//     const transId = parseInt(id)

//     const sanitizeLedgerId = (val) => {
//       if (!val) return null
//       const parsed = parseInt(val)
//       return isNaN(parsed) ? null : parsed
//     }

//     const parsedCrLedgerId = sanitizeLedgerId(crLedgerId)
//     const parsedDrLedgerId = sanitizeLedgerId(drLedgerId)

//     if (!parsedCrLedgerId && crLedgerId) {
//       return res.status(400).json({ success: false, error: 'Invalid Customer Ledger ID provided.' })
//     }

//     const updatedSale = await prisma.$transaction(async (tx) => {
//       await tx.transItem.deleteMany({ where: { transId } })

//       const updateData = {
//         docNo,
//         transDate,
//         inwardNo: inwardNo || null,
//         transRemark,
//         netAmount: parseFloat(netAmount) || 0,
//         salesTransaction: {
//           update: {
//             roundOff: parseFloat(roundOff) || 0,
//             stateCode,
//             stateLabel,
//             addressFull,
//             isCash: !!isCash,
//             manualPartyName: manualPartyName || null,
//             creditDays: creditDays ? String(creditDays) : null,
//             dueDate: dueDate || null,
//           },
//         },
//         transItems: {
//           create: items.map((item, index) => ({
//             itemId:      item.itemId ? parseInt(item.itemId) : null,
//             itemName:    item.itemName,
//             itemSku:     item.itemSku,
//             itemUom:     item.itemUom,
//             itemQty:     parseFloat(item.itemQty)     || 0,
//             itemRate:    parseFloat(item.itemRate)    || 0,
//             itemTaxrate: parseFloat(item.itemTaxrate) || 0,
//             itemTaxAmt:  parseFloat(item.itemTaxAmt)  || 0,
//             itemTotal:   parseFloat(item.itemTotal)   || 0,
//             itemBatch:   item.itemBatch  || null,
//             itemExpiry:  item.itemExpiry || null,
//             itemRemark:  item.itemRemark || null,
//             sortOrder:   index,
//           })),
//         },
//       }

//       if (parsedCrLedgerId) {
//         updateData.crLedger = { connect: { id: parsedCrLedgerId } }
//       } else {
//         updateData.crLedger = { disconnect: true }
//       }

//       if (parsedDrLedgerId) {
//         updateData.drLedger = { connect: { id: parsedDrLedgerId } }
//       } else {
//         updateData.drLedger = { disconnect: true }
//       }

//       return tx.transBook.update({
//         where: { id: transId },
//         data: updateData,
//         include: {
//           salesTransaction: true,
//           transItems: true,
//           crLedger: true,
//           drLedger: true,
//         },
//       })
//     })

//     return res.status(200).json({ success: true, data: updatedSale })
//   } catch (err) {
//     console.error('[updateSale Error]:', err)
//     next(err)
//   }
// }

// // ── SOFT DELETE SALE ─────────────────────────────────────────────────────────
// export const softDeleteSale = async (req, res, next) => {
//   try {
//     const { id } = req.params
//     const { deletedBy = 'Admin' } = req.body

//     const updated = await prisma.transBook.update({
//       where: { id: parseInt(id) },
//       data: { isDeleted: true, deletedBy },
//     })

//     return res.status(200).json({ success: true, data: updated })
//   } catch (err) {
//     next(err)
//   }
// }

// // ── PERMANENT DELETE SALE ────────────────────────────────────────────────────
// export const permanentDeleteSale = async (req, res, next) => {
//   try {
//     const { id } = req.params

//     await prisma.transBook.delete({ where: { id: parseInt(id) } })

//     return res.status(200).json({ success: true, message: 'Sale permanently deleted.' })
//   } catch (err) {
//     next(err)
//   }
// }

// // ── GET NEXT INVOICE NO ──────────────────────────────────────────────────────
// export const getNextInvoiceNo = async (req, res, next) => {
//   try {
//     const { companyId, prefix = 'SAL-', startSeq = '10001' } = req.query

//     if (!companyId) {
//       return res.status(400).json({ success: false, error: 'Company ID is required.' })
//     }

//     const cid         = parseInt(companyId)
//     const fallbackSeq = parseInt(startSeq) || 10001

//     const lastRecords = await prisma.transBook.findMany({
//       where: {
//         companyId: cid,
//         transType: 'Sales',
//         docNo: { startsWith: prefix },
//       },
//       orderBy: { id: 'desc' },
//       take: 10,
//     })

//     let maxSeq = 0

//     for (const rec of lastRecords) {
//       if (!rec.docNo) continue
//       const numPart  = rec.docNo.substring(prefix.length).replace(/\D/g, '')
//       const parsed   = parseInt(numPart)
//       if (!isNaN(parsed) && parsed > maxSeq) maxSeq = parsed
//     }

//     const nextSeq = maxSeq > 0 ? maxSeq + 1 : fallbackSeq

//     return res.status(200).json({
//       success: true,
//       data: { nextSeq, maxSeq: maxSeq > 0 ? maxSeq : fallbackSeq - 1 },
//     })
//   } catch (err) {
//     next(err)
//   }
// }

// // ── CHECK INVOICE NO EXISTS ──────────────────────────────────────────────────
// export const checkInvoiceNoExists = async (req, res, next) => {
//   try {
//     const { companyId, invoiceNo } = req.query

//     if (!companyId || !invoiceNo) {
//       return res.status(400).json({ success: false, error: 'Company ID and Invoice No are required.' })
//     }

//     const existing = await prisma.transBook.findFirst({
//       where: {
//         companyId: parseInt(companyId),
//         transType: 'Sales',
//         docNo: invoiceNo.trim(),
//       },
//     })

//     return res.status(200).json({ success: true, exists: !!existing })
//   } catch (err) {
//     next(err)
//   }
// }

// // ── GET NEXT CREDIT NOTE NO ─────────────────────────────────────────────────
// export const getNextCreditNoteNo = async (req, res, next) => {
//   try {
//     const { companyId, prefix = 'CN-', startSeq = '1001' } = req.query

//     if (!companyId) {
//       return res.status(400).json({ success: false, error: 'Company ID is required.' })
//     }

//     const cid         = parseInt(companyId)
//     const fallbackSeq = parseInt(startSeq) || 1001

//     const lastRecords = await prisma.transBook.findMany({
//       where: {
//         companyId: cid,
//         transType: 'SalesReturn',
//         docNo: { startsWith: prefix },
//       },
//       orderBy: { id: 'desc' },
//       take: 10,
//     })

//     let maxSeq = 0

//     for (const rec of lastRecords) {
//       if (!rec.docNo) continue
//       const numPart = rec.docNo.substring(prefix.length).replace(/\D/g, '')
//       const parsed  = parseInt(numPart)
//       if (!isNaN(parsed) && parsed > maxSeq) maxSeq = parsed
//     }

//     const nextSeq = maxSeq > 0 ? maxSeq + 1 : fallbackSeq

//     return res.status(200).json({
//       success: true,
//       data: { nextSeq, maxSeq: maxSeq > 0 ? maxSeq : fallbackSeq - 1 },
//     })
//   } catch (err) {
//     next(err)
//   }
// }

// // ── CHECK CREDIT NOTE NO EXISTS ──────────────────────────────────────────────
// export const checkCreditNoteNoExists = async (req, res, next) => {
//   try {
//     const { companyId, cnNo } = req.query

//     if (!companyId || !cnNo) {
//       return res.status(400).json({ success: false, error: 'Company ID and Credit Note No are required.' })
//     }

//     const existing = await prisma.transBook.findFirst({
//       where: {
//         companyId: parseInt(companyId),
//         transType: 'SalesReturn',
//         docNo: cnNo.trim(),
//       },
//     })

//     return res.status(200).json({ success: true, exists: !!existing })
//   } catch (err) {
//     next(err)
//   }
// }



// ── GET ALL SALES (supports transType filter) ────────────────────────────────
export const getSales = async (req, res, next) => {
  try {
    const { companyId, showDeleted = 'false', transType = 'Sales', excludeReturned = 'false' } = req.query

    if (!companyId) {
      return res.status(400).json({ success: false, error: 'Company ID is required.' })
    }

    const cid = parseInt(companyId)
    const where = {
      companyId: cid,
      transType: transType,
      isDeleted: showDeleted === 'true',
    }

    // ✅ NEW: Exclude sales that already have a return created
    if (excludeReturned === 'true' && transType === 'Sales') {
      const returnedSaleIds = await prisma.transBook.findMany({
        where: {
          companyId: cid,
          transType: 'SalesReturn',
          refTransId: { not: null },
        },
        select: { refTransId: true },
      })
      
      const excludeIds = returnedSaleIds.map(r => r.refTransId).filter(Boolean)
      
      if (excludeIds.length > 0) {
        where.id = { notIn: excludeIds }
      }
    }

    const sales = await prisma.transBook.findMany({
      where,
      include: {
        crLedger: true,
        drLedger: true,
        transItems: {
          orderBy: { sortOrder: 'asc' },
        },
        salesTransaction: true,
      },
      orderBy: { id: 'desc' },
    })

    return res.status(200).json({ success: true, data: sales })
  } catch (err) {
    next(err)
  }
}

// ── GET SALE BY ID ───────────────────────────────────────────────────────────
export const getSaleById = async (req, res, next) => {
  try {
    const { id } = req.params

    const sale = await prisma.transBook.findUnique({
      where: { id: parseInt(id) },
      include: {
        crLedger: true,
        drLedger: true,
        transItems: {
          orderBy: { sortOrder: 'asc' },
        },
        salesTransaction: true,
      },
    })

    if (!sale) {
      return res.status(404).json({ success: false, error: 'Sale record not found.' })
    }

    return res.status(200).json({ success: true, data: sale })
  } catch (err) {
    next(err)
  }
}

// ── CREATE SALE ──────────────────────────────────────────────────────────────
export const createSale = async (req, res, next) => {
  try {
    const {
      companyId,
      transType = 'Sales',
      docNo,
      transDate,
      crLedgerId,
      drLedgerId,
      inwardNo,
      transRemark,
      netAmount,
      roundOff,
      stateCode,
      stateLabel,
      addressFull,
      isCash,
      manualPartyName,
      creditDays,
      dueDate,
      items,
      refTransId, // ✅ NEW: for returns
      docSubType = 'TAX_INVOICE',
      supplyCategory = 'B2B',
      exportType = null,
      lutNo = null,
      lutDate = null,
      shippingBillNo = null,
      shippingBillDate = null,
      portCode = null,
      shipToAddressId = null,
      shipToStateCode = null,
      isRcm = false,
      posOverride = false,
      posOverrideReason = null,
      creditNoteReason = null,
      freightCharges = 0,
      otherCharges = 0,
      tcsAmount = 0,
    } = req.body

    if (!companyId || !items || !Array.isArray(items)) {
      return res.status(400).json({ success: false, error: 'Missing mandatory request payload parameters.' })
    }

    if (docNo && docNo.trim().length > 16) {
      return res.status(400).json({ success: false, error: 'Invoice/Document number cannot exceed 16 characters (GST Rule 46).' })
    }

    if (docNo && docNo.trim()) {
      const dup = await prisma.transBook.findFirst({
        where: {
          companyId: parseInt(companyId),
          transType,
          docNo: { equals: docNo.trim(), mode: 'insensitive' },
          isDeleted: false,
        },
      })
      if (dup) {
        return res.status(409).json({ success: false, error: `Duplicate document number: ${docNo.trim()} already exists.` })
      }
    }

    const sanitizeLedgerId = (val) => {
      if (!val) return null
      const parsed = parseInt(val)
      return isNaN(parsed) ? null : parsed
    }

    const parsedCrLedgerId = sanitizeLedgerId(crLedgerId)
    const parsedDrLedgerId = sanitizeLedgerId(drLedgerId)

    if (!parsedCrLedgerId && crLedgerId) {
      return res.status(400).json({ success: false, error: 'Invalid Customer Ledger ID provided.' })
    }

    const newSale = await prisma.$transaction(async (tx) => {
      const createData = {
        companyId: parseInt(companyId),
        transType: transType,
        docNo,
        transDate,
        inwardNo: inwardNo || null,
        transRemark,
        netAmount: parseFloat(netAmount) || 0,
        refTransId: refTransId ? parseInt(refTransId) : null, // ✅ NEW
        salesTransaction: {
          create: {
            roundOff: parseFloat(roundOff) || 0,
            stateCode,
            stateLabel,
            addressFull,
            isCash: !!isCash,
            manualPartyName: manualPartyName || null,
            creditDays: creditDays ? String(creditDays) : null,
            dueDate: dueDate || null,
            docSubType,
            supplyCategory,
            exportType,
            lutNo,
            lutDate,
            shippingBillNo,
            shippingBillDate,
            portCode,
            shipToAddressId: shipToAddressId ? parseInt(shipToAddressId) : null,
            shipToStateCode,
            isRcm: !!isRcm,
            posOverride: !!posOverride,
            posOverrideReason,
            creditNoteReason,
            freightCharges: parseFloat(freightCharges) || 0,
            otherCharges: parseFloat(otherCharges) || 0,
            tcsAmount: parseFloat(tcsAmount) || 0,
          },
        },
        transItems: {
          create: items.map((item, index) => ({
            itemId:          item.itemId ? parseInt(item.itemId) : null,
            itemName:        item.itemName,
            itemSku:         item.itemSku,
            itemUom:         item.itemUom,
            itemHsn:         item.itemHsn || item.hsnCode || null,
            itemQty:         parseFloat(item.itemQty)     || 0,
            itemRate:        parseFloat(item.itemRate)    || 0,
            itemTaxrate:     parseFloat(item.itemTaxrate) || 0,
            itemTaxAmt:      parseFloat(item.itemTaxAmt)  || 0,
            itemTotal:       parseFloat(item.itemTotal)   || 0,
            itemDiscountPct: parseFloat(item.itemDiscountPct) || 0,
            itemDiscountAmt: parseFloat(item.itemDiscountAmt) || 0,
            cessRate:        parseFloat(item.cessRate)    || 0,
            cessAmt:         parseFloat(item.cessAmt)     || 0,
            supplyNature:    item.supplyNature || 'TAXABLE',
            itemBatch:       item.itemBatch  || null,
            itemExpiry:      item.itemExpiry || null,
            itemRemark:      item.itemRemark || null,
            sortOrder:       index,
          })),
        },
      }

      if (parsedCrLedgerId) {
        createData.crLedger = { connect: { id: parsedCrLedgerId } }
      }

      if (parsedDrLedgerId) {
        createData.drLedger = { connect: { id: parsedDrLedgerId } }
      }

      const bookEntry = await tx.transBook.create({
        data: createData,
        include: {
          salesTransaction: true,
          transItems: true,
          crLedger: true,
          drLedger: true,
        },
      })

      return bookEntry
    })

    await recordAuditLog({
      companyId,
      userId: req.userId,
      entityType: transType,
      entityId: newSale.id,
      action: 'CREATE',
      newValues: { docNo: newSale.docNo, netAmount: newSale.netAmount, supplyCategory }
    })

    return res.status(201).json({ success: true, data: newSale })
  } catch (err) {
    console.error('[createSale Error]:', err)
    next(err)
  }
}

// ── UPDATE SALE ──────────────────────────────────────────────────────────────
export const updateSale = async (req, res, next) => {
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
      roundOff,
      stateCode,
      stateLabel,
      addressFull,
      isCash,
      manualPartyName,
      creditDays,
      dueDate,
      items,
      refTransId, // ✅ NEW
    } = req.body

    const transId = parseInt(id)

    const sanitizeLedgerId = (val) => {
      if (!val) return null
      const parsed = parseInt(val)
      return isNaN(parsed) ? null : parsed
    }

    const parsedCrLedgerId = sanitizeLedgerId(crLedgerId)
    const parsedDrLedgerId = sanitizeLedgerId(drLedgerId)

    if (!parsedCrLedgerId && crLedgerId) {
      return res.status(400).json({ success: false, error: 'Invalid Customer Ledger ID provided.' })
    }

    const updatedSale = await prisma.$transaction(async (tx) => {
      await tx.transItem.deleteMany({ where: { transId } })

      const updateData = {
        docNo,
        transDate,
        inwardNo: inwardNo || null,
        transRemark,
        netAmount: parseFloat(netAmount) || 0,
        refTransId: refTransId ? parseInt(refTransId) : null, // ✅ NEW
        salesTransaction: {
          update: {
            roundOff: parseFloat(roundOff) || 0,
            stateCode,
            stateLabel,
            addressFull,
            isCash: !!isCash,
            manualPartyName: manualPartyName || null,
            creditDays: creditDays ? String(creditDays) : null,
            dueDate: dueDate || null,
            docSubType,
            supplyCategory,
            exportType,
            lutNo,
            lutDate,
            shippingBillNo,
            shippingBillDate,
            portCode,
            shipToAddressId: shipToAddressId ? parseInt(shipToAddressId) : null,
            shipToStateCode,
            isRcm: !!isRcm,
            posOverride: !!posOverride,
            posOverrideReason,
            creditNoteReason,
            freightCharges: parseFloat(freightCharges) || 0,
            otherCharges: parseFloat(otherCharges) || 0,
            tcsAmount: parseFloat(tcsAmount) || 0,
          },
        },
        transItems: {
          create: items.map((item, index) => ({
            itemId:          item.itemId ? parseInt(item.itemId) : null,
            itemName:        item.itemName,
            itemSku:         item.itemSku,
            itemUom:         item.itemUom,
            itemHsn:         item.itemHsn || item.hsnCode || null,
            itemQty:         parseFloat(item.itemQty)     || 0,
            itemRate:        parseFloat(item.itemRate)    || 0,
            itemTaxrate:     parseFloat(item.itemTaxrate) || 0,
            itemTaxAmt:      parseFloat(item.itemTaxAmt)  || 0,
            itemTotal:       parseFloat(item.itemTotal)   || 0,
            itemDiscountPct: parseFloat(item.itemDiscountPct) || 0,
            itemDiscountAmt: parseFloat(item.itemDiscountAmt) || 0,
            cessRate:        parseFloat(item.cessRate)    || 0,
            cessAmt:         parseFloat(item.cessAmt)     || 0,
            supplyNature:    item.supplyNature || 'TAXABLE',
            itemBatch:       item.itemBatch  || null,
            itemExpiry:      item.itemExpiry || null,
            itemRemark:      item.itemRemark || null,
            sortOrder:       index,
          })),
        },
      }

      if (parsedCrLedgerId) {
        updateData.crLedger = { connect: { id: parsedCrLedgerId } }
      } else {
        updateData.crLedger = { disconnect: true }
      }

      if (parsedDrLedgerId) {
        updateData.drLedger = { connect: { id: parsedDrLedgerId } }
      } else {
        updateData.drLedger = { disconnect: true }
      }

      return tx.transBook.update({
        where: { id: transId },
        data: updateData,
        include: {
          salesTransaction: true,
          transItems: true,
          crLedger: true,
          drLedger: true,
        },
      })
    })

    return res.status(200).json({ success: true, data: updatedSale })
  } catch (err) {
    console.error('[updateSale Error]:', err)
    next(err)
  }
}

// ── SOFT DELETE SALE ─────────────────────────────────────────────────────────
export const softDeleteSale = async (req, res, next) => {
  try {
    const { id } = req.params
    const { deletedBy = 'Admin' } = req.body

    const updated = await prisma.transBook.update({
      where: { id: parseInt(id) },
      data: { isDeleted: true, deletedBy },
    })

    return res.status(200).json({ success: true, data: updated })
  } catch (err) {
    next(err)
  }
}

// ── PERMANENT DELETE SALE ────────────────────────────────────────────────────
export const permanentDeleteSale = async (req, res, next) => {
  try {
    const { id } = req.params

    await prisma.transBook.delete({ where: { id: parseInt(id) } })

    return res.status(200).json({ success: true, message: 'Sale permanently deleted.' })
  } catch (err) {
    next(err)
  }
}

// ── GET NEXT INVOICE NO ──────────────────────────────────────────────────────
export const getNextInvoiceNo = async (req, res, next) => {
  try {
    const { companyId, prefix = 'SAL-', startSeq = '10001' } = req.query

    if (!companyId) {
      return res.status(400).json({ success: false, error: 'Company ID is required.' })
    }

    const cid         = parseInt(companyId)
    const fallbackSeq = parseInt(startSeq) || 10001

    const lastRecords = await prisma.transBook.findMany({
      where: {
        companyId: cid,
        transType: 'Sales',
        docNo: { startsWith: prefix },
      },
      orderBy: { id: 'desc' },
      take: 10,
    })

    let maxSeq = 0

    for (const rec of lastRecords) {
      if (!rec.docNo) continue
      const numPart  = rec.docNo.substring(prefix.length).replace(/\D/g, '')
      const parsed   = parseInt(numPart)
      if (!isNaN(parsed) && parsed > maxSeq) maxSeq = parsed
    }

    const nextSeq = maxSeq > 0 ? maxSeq + 1 : fallbackSeq

    return res.status(200).json({
      success: true,
      data: { nextSeq, maxSeq: maxSeq > 0 ? maxSeq : fallbackSeq - 1 },
    })
  } catch (err) {
    next(err)
  }
}

// ── CHECK INVOICE NO EXISTS ──────────────────────────────────────────────────
export const checkInvoiceNoExists = async (req, res, next) => {
  try {
    const { companyId, invoiceNo } = req.query

    if (!companyId || !invoiceNo) {
      return res.status(400).json({ success: false, error: 'Company ID and Invoice No are required.' })
    }

    const existing = await prisma.transBook.findFirst({
      where: {
        companyId: parseInt(companyId),
        transType: 'Sales',
        docNo: { equals: invoiceNo.trim(), mode: 'insensitive' },
      },
    })

    return res.status(200).json({ success: true, exists: !!existing })
  } catch (err) {
    next(err)
  }
}

// ── GET NEXT CREDIT NOTE NO ─────────────────────────────────────────────────
export const getNextCreditNoteNo = async (req, res, next) => {
  try {
    const { companyId, prefix = 'CN-', startSeq = '1001' } = req.query

    if (!companyId) {
      return res.status(400).json({ success: false, error: 'Company ID is required.' })
    }

    const cid         = parseInt(companyId)
    const fallbackSeq = parseInt(startSeq) || 1001

    const lastRecords = await prisma.transBook.findMany({
      where: {
        companyId: cid,
        transType: 'SalesReturn',
        docNo: { startsWith: prefix },
      },
      orderBy: { id: 'desc' },
      take: 10,
    })

    let maxSeq = 0

    for (const rec of lastRecords) {
      if (!rec.docNo) continue
      const numPart = rec.docNo.substring(prefix.length).replace(/\D/g, '')
      const parsed  = parseInt(numPart)
      if (!isNaN(parsed) && parsed > maxSeq) maxSeq = parsed
    }

    const nextSeq = maxSeq > 0 ? maxSeq + 1 : fallbackSeq

    return res.status(200).json({
      success: true,
      data: { nextSeq, maxSeq: maxSeq > 0 ? maxSeq : fallbackSeq - 1 },
    })
  } catch (err) {
    next(err)
  }
}

// ── CHECK CREDIT NOTE NO EXISTS ──────────────────────────────────────────────
export const checkCreditNoteNoExists = async (req, res, next) => {
  try {
    const { companyId, cnNo } = req.query

    if (!companyId || !cnNo) {
      return res.status(400).json({ success: false, error: 'Company ID and Credit Note No are required.' })
    }

    const existing = await prisma.transBook.findFirst({
      where: {
        companyId: parseInt(companyId),
        transType: 'SalesReturn',
        docNo: { equals: cnNo.trim(), mode: 'insensitive' },
      },
    })

    return res.status(200).json({ success: true, exists: !!existing })
  } catch (err) {
    next(err)
  }
}
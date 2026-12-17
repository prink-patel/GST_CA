import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

// ══════════════════════════════════════════════════════════════════════════════
// Helper: Build Receipt Include Object
// ══════════════════════════════════════════════════════════════════════════════
const receiptInclude = {
  crLedger: { select: { id: true, name: true, group: true } },
  drLedger: { select: { id: true, name: true, group: true } },
  paymentTransaction: true,
  paymentModes: { orderBy: { sortOrder: 'asc' } },
  paymentAllocations: {
    orderBy: { sortOrder: 'asc' },
    include: {
      invoiceTrans: {
        include: {
          crLedger: { select: { id: true, name: true, group: true } },
          drLedger: { select: { id: true, name: true, group: true } },
        },
      },
    },
  },
}

// ══════════════════════════════════════════════════════════════════════════════
// GET /api/receipts/summary?companyId=1
// ══════════════════════════════════════════════════════════════════════════════
export const getReceiptSummary = async (req, res, next) => {
  try {
    const { companyId } = req.query
    if (!companyId) {
      return res.status(400).json({ success: false, error: 'companyId is required' })
    }

    const cid = parseInt(companyId, 10)

    // ── 1. Get all non-deleted receipts with their allocations ────────────
    const receipts = await prisma.transBook.findMany({
      where: {
        companyId: cid,
        transType: 'Receipt',
        isDeleted: false,
      },
      include: {
        paymentTransaction: true,
        paymentAllocations: true,
      },
    })

    let totalReceived = 0
    let totalAllocated = 0
    let totalUnallocated = 0

    receipts.forEach((r) => {
      const received = r.netAmount || 0
      totalReceived += received

      const allocated = (r.paymentAllocations || []).reduce(
        (sum, a) => sum + (a.allocatedAmount || 0),
        0
      )
      totalAllocated += allocated
      totalUnallocated += Math.max(0, received - allocated)
    })

    // ── 2. Get all sales invoices to compute overdue / partially received ─
    const salesInvoices = await prisma.transBook.findMany({
      where: {
        companyId: cid,
        transType: 'Sales',
        isDeleted: false,
      },
      include: {
        salesTransaction: { select: { dueDate: true, isCash: true } },
      },
    })

    const salesIds = salesInvoices.map((s) => s.id)

    // Get all allocations against these sales invoices from non-deleted receipts
    const allAllocations = await prisma.paymentAllocation.findMany({
      where: {
        invoiceTransId: { in: salesIds },
        paymentTrans: { isDeleted: false },
      },
      select: {
        invoiceTransId: true,
        allocatedAmount: true,
      },
    })

    const allocByInvoice = {}
    allAllocations.forEach((a) => {
      if (!allocByInvoice[a.invoiceTransId]) allocByInvoice[a.invoiceTransId] = 0
      allocByInvoice[a.invoiceTransId] += a.allocatedAmount || 0
    })

    const today = new Date().toISOString().split('T')[0]
    let overdueReceivable = 0
    let partiallyReceived = 0

    salesInvoices.forEach((inv) => {
      const allocated = allocByInvoice[inv.id] || 0
      const pending = (inv.netAmount || 0) - allocated

      if (pending > 0.01) {
        // Check if overdue
        const dueDate = inv.salesTransaction?.dueDate
        if (dueDate && dueDate < today) {
          overdueReceivable += pending
        }

        // Check if partially received (some amount allocated but not fully)
        if (allocated > 0.01) {
          partiallyReceived += pending
        }
      }
    })

    // ── 3. Return the shape the frontend expects ──────────────────────────
    return res.json({
      success: true,
      data: {
        overdueReceivable,
        partiallyReceived,
        totalUnallocated,
        totalReceived,
      },
    })
  } catch (err) {
    next(err)
  }
}

// ══════════════════════════════════════════════════════════════════════════════
// GET /api/receipts/next-voucher?companyId=1&prefix=RCT-&startSeq=26001
// ══════════════════════════════════════════════════════════════════════════════
export const getNextReceiptVoucherNo = async (req, res, next) => {
  try {
    const { companyId, prefix = 'RCT-', startSeq = '26001' } = req.query
    if (!companyId) {
      return res.status(400).json({ success: false, error: 'companyId is required' })
    }

    const cid = parseInt(companyId, 10)

    const existing = await prisma.transBook.findMany({
      where: {
        companyId: cid,
        transType: 'Receipt',
        docNo: { startsWith: prefix },
        isDeleted: false,
      },
      select: { docNo: true },
      orderBy: { createdAt: 'desc' },
    })

    let maxSeq = parseInt(startSeq, 10) - 1

    existing.forEach((row) => {
      const seqStr = row.docNo.replace(prefix, '')
      const seqNum = parseInt(seqStr, 10)
      if (!isNaN(seqNum) && seqNum > maxSeq) {
        maxSeq = seqNum
      }
    })

    const nextVoucher = `${prefix}${maxSeq + 1}`

    return res.json({
      success: true,
      data: nextVoucher,
      meta: { nextSeq: maxSeq + 1, maxSeq },
    })
  } catch (err) {
    next(err)
  }
}

// ══════════════════════════════════════════════════════════════════════════════
// GET /api/receipts/check-voucher?companyId=1&voucherNo=RCT-26001&excludeId=5
// ══════════════════════════════════════════════════════════════════════════════
export const checkReceiptVoucherNoExists = async (req, res, next) => {
  try {
    const { companyId, voucherNo, excludeId } = req.query
    if (!companyId || !voucherNo) {
      return res.status(400).json({ success: false, error: 'companyId and voucherNo required' })
    }

    const cid = parseInt(companyId, 10)
    const where = {
      companyId: cid,
      transType: 'Receipt',
      docNo: voucherNo,
      isDeleted: false,
    }
    if (excludeId) {
      where.id = { not: parseInt(excludeId, 10) }
    }

    const existing = await prisma.transBook.findFirst({ where })
    return res.json({ success: true, exists: !!existing })
  } catch (err) {
    next(err)
  }
}

// ══════════════════════════════════════════════════════════════════════════════
// GET /api/receipts/pending-invoices?companyId=1&partyLedgerId=10&invoiceType=SalesInvoices
//
// FIX #1: transType 'Sales' instead of 'SalesInvoice'
// FIX #2: filter by drLedgerId (customer is Dr side in Sales)
// FIX #3: only count allocations from non-deleted receipts/payments
// ══════════════════════════════════════════════════════════════════════════════
export const getReceiptPendingInvoices = async (req, res, next) => {
  try {
    const { companyId, partyLedgerId, invoiceType = 'SalesInvoices' } = req.query
    if (!companyId) {
      return res.status(400).json({ success: false, error: 'companyId is required' })
    }

    const cid = parseInt(companyId, 10)
    const where = {
      companyId: cid,
      isDeleted: false,
    }

    // ── FIX #1: Use the correct transType that your Sales module stores ───
    if (invoiceType === 'DebitNotes') {
      where.transType = 'SalesReturn'
    } else {
      // SalesInvoices — your sales controller saves as 'Sales'
      where.transType = 'Sales'
    }

    // ── FIX #2: Customer is on the Dr side for Sales Invoices ─────────────
    // In a Sales Invoice:
    //   Dr = Customer (Debtor) — they owe us money
    //   Cr = Sales A/c
    // So to filter by customer/party, we use drLedgerId
    if (partyLedgerId) {
      where.drLedgerId = parseInt(partyLedgerId, 10)
    }

    const invoices = await prisma.transBook.findMany({
      where,
      include: {
        crLedger: { select: { id: true, name: true, group: true } },
        drLedger: { select: { id: true, name: true, group: true } },
      },
      orderBy: { transDate: 'asc' },
    })

    // ── FIX #3: Fetch allocations separately with isDeleted filter ────────
    const invoiceIds = invoices.map((inv) => inv.id)

    const existingAllocations = await prisma.paymentAllocation.findMany({
      where: {
        invoiceTransId: { in: invoiceIds },
        // Only count allocations from NON-DELETED receipt/payment vouchers
        paymentTrans: { isDeleted: false },
      },
      select: {
        invoiceTransId: true,
        allocatedAmount: true,
      },
    })

    // Sum allocations per invoice
    const allocMap = {}
    existingAllocations.forEach((a) => {
      if (!allocMap[a.invoiceTransId]) allocMap[a.invoiceTransId] = 0
      allocMap[a.invoiceTransId] += a.allocatedAmount || 0
    })

    // Build response with pending amounts
    const pending = invoices
      .map((inv) => {
        const totalAllocated = allocMap[inv.id] || 0
        const pendingAmount = (inv.netAmount || 0) - totalAllocated
        return {
          id: inv.id,
          docNo: inv.docNo,
          inwardNo: inv.inwardNo,
          transDate: inv.transDate,
          transType: inv.transType,
          netAmount: inv.netAmount || 0,
          allocatedAmount: totalAllocated,
          pendingAmount: Math.max(0, pendingAmount),
          crLedger: inv.crLedger,
          drLedger: inv.drLedger,
          transRemark: inv.transRemark,
        }
      })
      .filter((inv) => inv.pendingAmount > 0.01)

    return res.json({ success: true, data: pending })
  } catch (err) {
    next(err)
  }
}

// ══════════════════════════════════════════════════════════════════════════════
// GET /api/receipts?companyId=1&showDeleted=false&sortKey=transDate&sortDir=desc
// ══════════════════════════════════════════════════════════════════════════════
export const getReceipts = async (req, res, next) => {
  try {
    const { companyId, showDeleted = 'false', sortKey = 'createdAt', sortDir = 'desc' } = req.query
    if (!companyId) {
      return res.status(400).json({ success: false, error: 'companyId is required' })
    }

    const cid = parseInt(companyId, 10)
    const where = { companyId: cid, transType: 'Receipt' }

    if (showDeleted === 'true') {
      where.isDeleted = true
    } else {
      where.isDeleted = false
    }

    const orderBy = {}
    if (sortKey && sortKey !== 'null') {
      orderBy[sortKey] = sortDir === 'asc' ? 'asc' : 'desc'
    } else {
      orderBy.createdAt = 'desc'
    }

    const receipts = await prisma.transBook.findMany({
      where,
      include: receiptInclude,
      orderBy,
    })

    return res.json({ success: true, data: receipts })
  } catch (err) {
    next(err)
  }
}

// ══════════════════════════════════════════════════════════════════════════════
// GET /api/receipts/:id
// ══════════════════════════════════════════════════════════════════════════════
export const getReceiptById = async (req, res, next) => {
  try {
    const id = parseInt(req.params.id, 10)
    const receipt = await prisma.transBook.findUnique({
      where: { id },
      include: receiptInclude,
    })

    if (!receipt) {
      return res.status(404).json({ success: false, error: 'Receipt not found' })
    }

    return res.json({ success: true, data: receipt })
  } catch (err) {
    next(err)
  }
}

// ══════════════════════════════════════════════════════════════════════════════
// POST /api/receipts
// ══════════════════════════════════════════════════════════════════════════════
export const createReceipt = async (req, res, next) => {
  try {
    const {
      companyId,
      docNo,
      transDate,
      crLedgerId,
      drLedgerId,
      transRemark,
      netAmount,
      paymentAgainst,
      isCash,
      paymentModes = [],
      allocations = [],
    } = req.body

    if (!companyId || !docNo || !transDate || netAmount == null) {
      return res.status(400).json({ success: false, error: 'Missing required fields' })
    }

    const cid = parseInt(companyId, 10)

    // Check duplicate voucher
    const duplicate = await prisma.transBook.findFirst({
      where: {
        companyId: cid,
        docNo: docNo.trim(),
        transType: 'Receipt',
        isDeleted: false,
      },
    })

    if (duplicate) {
      return res.status(400).json({ success: false, error: 'Voucher number already exists.' })
    }

    const receipt = await prisma.$transaction(async (tx) => {
      const transBook = await tx.transBook.create({
        data: {
          companyId: cid,
          transType: 'Receipt',
          docNo: docNo.trim(),
          transDate,
          crLedgerId: crLedgerId ? parseInt(crLedgerId, 10) : null,
          drLedgerId: drLedgerId ? parseInt(drLedgerId, 10) : null,
          transRemark: transRemark || null,
          netAmount: parseFloat(netAmount),
          isDeleted: false,
          paymentTransaction: {
            create: {
              paymentAgainst: paymentAgainst || 'SalesInvoices',
              isCash: !!isCash,
            },
          },
          paymentModes: {
            create: paymentModes
              .filter((pm) => parseFloat(pm.amount) > 0)
              .map((pm, idx) => ({
                mode: pm.mode || 'Bank Transfer',
                amount: parseFloat(pm.amount),
                refNo: pm.refNo || null,
                instDate: pm.instDate || null,
                bankName: pm.bankName || null,
                sortOrder: idx,
              })),
          },
          paymentAllocations: {
            create: allocations
              .filter((a) => a.invoiceTransId && parseFloat(a.allocatedAmount) > 0)
              .map((a, idx) => ({
                invoiceTransId: parseInt(a.invoiceTransId, 10),
                allocatedAmount: parseFloat(a.allocatedAmount),
                sortOrder: idx,
              })),
          },
        },
        include: receiptInclude,
      })

      return transBook
    })

    return res.status(201).json({ success: true, data: receipt })
  } catch (err) {
    next(err)
  }
}

// ══════════════════════════════════════════════════════════════════════════════
// PUT /api/receipts/:id
// ══════════════════════════════════════════════════════════════════════════════
export const updateReceipt = async (req, res, next) => {
  try {
    const id = parseInt(req.params.id, 10)
    const {
      docNo,
      transDate,
      crLedgerId,
      drLedgerId,
      transRemark,
      netAmount,
      paymentAgainst,
      isCash,
      paymentModes = [],
      allocations = [],
    } = req.body

    if (!docNo || !docNo.trim()) {
      return res.status(400).json({ success: false, error: 'Voucher number is required.' })
    }

    // Get existing record
    const existing = await prisma.transBook.findUnique({
      where: { id },
      select: { companyId: true, transType: true },
    })

    if (!existing) {
      return res.status(404).json({ success: false, error: 'Receipt not found.' })
    }

    // Check duplicate (exclude self)
    const dup = await prisma.transBook.findFirst({
      where: {
        id: { not: id },
        companyId: existing.companyId,
        docNo: docNo.trim(),
        transType: 'Receipt',
        isDeleted: false,
      },
    })

    if (dup) {
      return res.status(400).json({ success: false, error: 'Voucher number already exists.' })
    }

    const result = await prisma.$transaction(async (tx) => {
      // 1. Delete existing nested records
      await tx.paymentMode.deleteMany({ where: { transId: id } })
      await tx.paymentAllocation.deleteMany({ where: { transId: id } })

      // 2. Update TransBook + upsert PaymentTransaction + recreate children
      const receipt = await tx.transBook.update({
        where: { id },
        data: {
          docNo: docNo.trim(),
          transDate,
          crLedgerId: crLedgerId ? parseInt(crLedgerId, 10) : null,
          drLedgerId: drLedgerId ? parseInt(drLedgerId, 10) : null,
          transRemark: transRemark || null,
          netAmount: parseFloat(netAmount),
          paymentTransaction: {
            upsert: {
              create: {
                paymentAgainst: paymentAgainst || 'SalesInvoices',
                isCash: !!isCash,
              },
              update: {
                paymentAgainst: paymentAgainst || 'SalesInvoices',
                isCash: !!isCash,
              },
            },
          },
          paymentModes: {
            create: paymentModes
              .filter((pm) => parseFloat(pm.amount) > 0)
              .map((pm, idx) => ({
                mode: pm.mode || 'Bank Transfer',
                amount: parseFloat(pm.amount),
                refNo: pm.refNo || null,
                instDate: pm.instDate || null,
                bankName: pm.bankName || null,
                sortOrder: idx,
              })),
          },
          paymentAllocations: {
            create: allocations
              .filter((a) => a.invoiceTransId && parseFloat(a.allocatedAmount) > 0)
              .map((a, idx) => ({
                invoiceTransId: parseInt(a.invoiceTransId, 10),
                allocatedAmount: parseFloat(a.allocatedAmount),
                sortOrder: idx,
              })),
          },
        },
        include: receiptInclude,
      })

      return receipt
    })

    return res.json({ success: true, data: result })
  } catch (err) {
    next(err)
  }
}

// ══════════════════════════════════════════════════════════════════════════════
// DELETE /api/receipts/:id (Soft Delete)
// ══════════════════════════════════════════════════════════════════════════════
export const deleteReceipt = async (req, res, next) => {
  try {
    const id = parseInt(req.params.id, 10)
    const { deletedBy = 'Admin' } = req.body

    const receipt = await prisma.transBook.update({
      where: { id },
      data: {
        isDeleted: true,
        deletedBy,
      },
      include: receiptInclude,
    })

    return res.json({ success: true, data: receipt })
  } catch (err) {
    next(err)
  }
}

// ══════════════════════════════════════════════════════════════════════════════
// DELETE /api/receipts/:id/permanent (Hard Delete)
// ══════════════════════════════════════════════════════════════════════════════
export const permanentDeleteReceipt = async (req, res, next) => {
  try {
    const id = parseInt(req.params.id, 10)

    await prisma.$transaction(async (tx) => {
      await tx.paymentAllocation.deleteMany({ where: { transId: id } })
      await tx.paymentMode.deleteMany({ where: { transId: id } })
      await tx.paymentTransaction.deleteMany({ where: { transId: id } })
      await tx.transBook.delete({ where: { id } })
    })

    return res.json({ success: true, message: 'Receipt permanently deleted' })
  } catch (err) {
    next(err)
  }
}
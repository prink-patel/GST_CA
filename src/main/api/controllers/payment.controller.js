import prisma from '../../database/client.js'

// ── GET NEXT VOUCHER NUMBER ──────────────────────────────────────────────────
export const getNextVoucherNo = async (req, res, next) => {
  try {
    const { companyId, prefix, startSeq, transType } = req.query

    if (!companyId) {
      return res.status(400).json({ success: false, error: 'Company ID is required.' })
    }

    const cid = parseInt(companyId)
    if (isNaN(cid) || cid <= 0) {
      return res.status(400).json({ success: false, error: 'Invalid Company ID.' })
    }

    const pfx = prefix || 'PMT-'
    const start = parseInt(startSeq) || 26001
    const type = transType || 'Payment'

    const existing = await prisma.transBook.findMany({
      where: {
        companyId: cid,
        docNo: { startsWith: pfx },
        transType: type,
        isDeleted: false,
      },
      select: { docNo: true },
      orderBy: { createdAt: 'desc' },
    })

    let maxSeq = start - 1

    existing.forEach((row) => {
      const seqStr = row.docNo.replace(pfx, '')
      const seqNum = parseInt(seqStr)
      if (!isNaN(seqNum) && seqNum > maxSeq) {
        maxSeq = seqNum
      }
    })

    const nextNo = pfx + String(maxSeq + 1)

    return res.status(200).json({
      success: true,
      data: nextNo,
      meta: { nextSeq: maxSeq + 1, maxSeq }
    })
  } catch (err) {
    next(err)
  }
}

// ── CHECK VOUCHER NUMBER EXISTS ──────────────────────────────────────────────
export const checkVoucherNoExists = async (req, res, next) => {
  try {
    const { companyId, voucherNo, transType, excludeId } = req.query

    if (!companyId || !voucherNo) {
      return res.status(400).json({ success: false, error: 'companyId and voucherNo are required.' })
    }

    const cid = parseInt(companyId)
    const type = transType || 'Payment'

    const where = {
      companyId: cid,
      docNo: voucherNo.trim(),
      transType: type,
      isDeleted: false,
    }

    if (excludeId) {
      where.id = { not: parseInt(excludeId) }
    }

    const found = await prisma.transBook.findFirst({ where })

    return res.status(200).json({ success: true, exists: !!found })
  } catch (err) {
    next(err)
  }
}

// ── GET PENDING INVOICES FOR ALLOCATION ──────────────────────────────────────
export const getPendingInvoices = async (req, res, next) => {
  try {
    const { companyId, partyLedgerId, invoiceType } = req.query

    if (!companyId) {
      return res.status(400).json({ success: false, error: 'Company ID is required.' })
    }

    const cid = parseInt(companyId)

    // Determine which transType to look for
    let transTypes = []
    if (invoiceType === 'CreditNotes') {
      transTypes = ['PurchaseReturn']
    } else if (invoiceType === 'SalesInvoices') {
      transTypes = ['Sales']
    } else if (invoiceType === 'SalesReturn') {
      transTypes = ['SalesReturn']
    } else {
      // Default: Purchase Invoices
      transTypes = ['Purchase']
    }

    const where = {
      companyId: cid,
      transType: { in: transTypes },
      isDeleted: false,
    }

    if (partyLedgerId) {
      where.crLedgerId = parseInt(partyLedgerId)
    }

    // Fetch all invoices of the type
    const invoices = await prisma.transBook.findMany({
      where,
      include: {
        crLedger: { select: { id: true, name: true } },
        drLedger: { select: { id: true, name: true } },
        purchaseTransaction: { select: { isCash: true } },
      },
      orderBy: { transDate: 'asc' },
    })

    // Fetch all existing allocations against these invoices
    const invoiceIds = invoices.map((inv) => inv.id)

    const existingAllocations = await prisma.paymentAllocation.findMany({
      where: {
        invoiceTransId: { in: invoiceIds },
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
    const result = invoices.map((inv) => {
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
    }).filter((inv) => inv.pendingAmount > 0)

    return res.status(200).json({ success: true, data: result })
  } catch (err) {
    next(err)
  }
}

// ── CREATE PAYMENT / RECEIPT ─────────────────────────────────────────────────
export const createPayment = async (req, res, next) => {
  try {
    const {
      companyId,
      transType,
      docNo,
      transDate,
      crLedgerId,
      drLedgerId,
      transRemark,
      netAmount,
      // Payment-specific metadata
      paymentAgainst,
      isCash,
      // Payment mode rows
      paymentModes,
      // Allocation rows
      allocations,
    } = req.body

    if (!companyId) {
      return res.status(400).json({ success: false, error: 'Company ID is required.' })
    }
    if (!docNo || !docNo.trim()) {
      return res.status(400).json({ success: false, error: 'Voucher number is required.' })
    }
    if (!netAmount || parseFloat(netAmount) <= 0) {
      return res.status(400).json({ success: false, error: 'Amount must be greater than zero.' })
    }

    const cid = parseInt(companyId)
    const type = transType || 'Payment'

    // Check duplicate voucher
    const duplicate = await prisma.transBook.findFirst({
      where: {
        companyId: cid,
        docNo: docNo.trim(),
        transType: type,
        isDeleted: false,
      },
    })

    if (duplicate) {
      return res.status(400).json({ success: false, error: 'Voucher number already exists.' })
    }

    const result = await prisma.$transaction(async (tx) => {
      // 1. Create TransBook master entry
      const transBook = await tx.transBook.create({
        data: {
          companyId: cid,
          transType: type,
          docNo: docNo.trim(),
          transDate: transDate || null,
          crLedgerId: crLedgerId ? parseInt(crLedgerId) : null,
          drLedgerId: drLedgerId ? parseInt(drLedgerId) : null,
          transRemark: transRemark || null,
          netAmount: parseFloat(netAmount) || 0,
        },
      })

      // 2. Create PaymentTransaction metadata
      await tx.paymentTransaction.create({
        data: {
          transId: transBook.id,
          paymentAgainst: paymentAgainst || 'PurchaseInvoices',
          isCash: !!isCash,
        },
      })

      // 3. Create PaymentMode rows
      if (paymentModes && Array.isArray(paymentModes) && paymentModes.length > 0) {
        await tx.paymentMode.createMany({
          data: paymentModes.map((pm, index) => ({
            transId: transBook.id,
            sortOrder: index,
            mode: pm.mode || 'Bank Transfer',
            amount: parseFloat(pm.amount) || 0,
            refNo: pm.refNo || null,
            instDate: pm.instDate || null,
            bankName: pm.bankName || null,
          })),
        })
      }

      // 4. Create PaymentAllocation rows
      if (allocations && Array.isArray(allocations) && allocations.length > 0) {
        const validAllocations = allocations.filter(
          (a) => a.invoiceTransId && parseFloat(a.allocatedAmount) > 0
        )
        if (validAllocations.length > 0) {
          await tx.paymentAllocation.createMany({
            data: validAllocations.map((a, index) => ({
              transId: transBook.id,
              invoiceTransId: parseInt(a.invoiceTransId),
              allocatedAmount: parseFloat(a.allocatedAmount) || 0,
              sortOrder: index,
            })),
          })
        }
      }

      // Fetch complete record
      return tx.transBook.findUnique({
        where: { id: transBook.id },
        include: {
          crLedger: { select: { id: true, name: true, group: true } },
          drLedger: { select: { id: true, name: true, group: true } },
          paymentTransaction: true,
          paymentModes: { orderBy: { sortOrder: 'asc' } },
          paymentAllocations: {
            orderBy: { sortOrder: 'asc' },
            include: {
              invoiceTrans: {
                select: { id: true, docNo: true, inwardNo: true, transDate: true, netAmount: true, transType: true },
              },
            },
          },
        },
      })
    })

    return res.status(201).json({ success: true, data: result })
  } catch (err) {
    next(err)
  }
}

// ── GET ALL PAYMENTS ─────────────────────────────────────────────────────────
export const getPayments = async (req, res, next) => {
  try {
    const { companyId, showDeleted, sortKey, sortDir, transType } = req.query

    if (!companyId) {
      return res.status(400).json({ success: false, error: 'Company ID is required.' })
    }

    const cid = parseInt(companyId)
    const type = transType || 'Payment'

    const where = {
      companyId: cid,
      transType: type,
    }

    if (showDeleted === 'true') {
      where.isDeleted = true
    } else {
      where.isDeleted = false
    }

    const orderBy = {}
    if (sortKey && sortKey !== 'null') {
      orderBy[sortKey] = sortDir === 'desc' ? 'desc' : 'asc'
    } else {
      orderBy.createdAt = 'desc'
    }

    const payments = await prisma.transBook.findMany({
      where,
      orderBy,
      include: {
        crLedger: { select: { id: true, name: true, group: true } },
        drLedger: { select: { id: true, name: true, group: true } },
        paymentTransaction: true,
        paymentModes: { orderBy: { sortOrder: 'asc' } },
        paymentAllocations: {
          orderBy: { sortOrder: 'asc' },
          include: {
            invoiceTrans: {
              select: { id: true, docNo: true, inwardNo: true, transDate: true, netAmount: true, transType: true },
            },
          },
        },
      },
    })

    return res.status(200).json({ success: true, data: payments })
  } catch (err) {
    next(err)
  }
}

// ── GET SINGLE PAYMENT ───────────────────────────────────────────────────────
export const getPaymentById = async (req, res, next) => {
  try {
    const { id } = req.params

    const payment = await prisma.transBook.findUnique({
      where: { id: parseInt(id) },
      include: {
        crLedger: { select: { id: true, name: true, group: true } },
        drLedger: { select: { id: true, name: true, group: true } },
        paymentTransaction: true,
        paymentModes: { orderBy: { sortOrder: 'asc' } },
        paymentAllocations: {
          orderBy: { sortOrder: 'asc' },
          include: {
            invoiceTrans: {
              select: { id: true, docNo: true, inwardNo: true, transDate: true, netAmount: true, transType: true, crLedger: { select: { id: true, name: true } } },
            },
          },
        },
      },
    })

    if (!payment) {
      return res.status(404).json({ success: false, error: 'Payment not found.' })
    }

    return res.status(200).json({ success: true, data: payment })
  } catch (err) {
    next(err)
  }
}

// ── UPDATE PAYMENT ───────────────────────────────────────────────────────────
export const updatePayment = async (req, res, next) => {
  try {
    const { id } = req.params
    const {
      docNo,
      transDate,
      crLedgerId,
      drLedgerId,
      transRemark,
      netAmount,
      paymentAgainst,
      isCash,
      paymentModes,
      allocations,
    } = req.body

    if (!docNo || !docNo.trim()) {
      return res.status(400).json({ success: false, error: 'Voucher number is required.' })
    }

    const pid = parseInt(id)

    // Get existing record for companyId
    const existing = await prisma.transBook.findUnique({
      where: { id: pid },
      select: { companyId: true, transType: true },
    })

    if (!existing) {
      return res.status(404).json({ success: false, error: 'Payment not found.' })
    }

    // Check duplicate (exclude self)
    const dup = await prisma.transBook.findFirst({
      where: {
        id: { not: pid },
        companyId: existing.companyId,
        docNo: docNo.trim(),
        transType: existing.transType,
        isDeleted: false,
      },
    })

    if (dup) {
      return res.status(400).json({ success: false, error: 'Voucher number already exists.' })
    }

    const result = await prisma.$transaction(async (tx) => {
      // 1. Clear old payment modes and allocations
      await tx.paymentMode.deleteMany({ where: { transId: pid } })
      await tx.paymentAllocation.deleteMany({ where: { transId: pid } })

      // 2. Update TransBook
      await tx.transBook.update({
        where: { id: pid },
        data: {
          docNo: docNo.trim(),
          transDate: transDate || null,
          crLedgerId: crLedgerId ? parseInt(crLedgerId) : null,
          drLedgerId: drLedgerId ? parseInt(drLedgerId) : null,
          transRemark: transRemark || null,
          netAmount: parseFloat(netAmount) || 0,
        },
      })

      // 3. Upsert PaymentTransaction
      await tx.paymentTransaction.upsert({
        where: { transId: pid },
        create: {
          transId: pid,
          paymentAgainst: paymentAgainst || 'PurchaseInvoices',
          isCash: !!isCash,
        },
        update: {
          paymentAgainst: paymentAgainst || 'PurchaseInvoices',
          isCash: !!isCash,
        },
      })

      // 4. Recreate PaymentMode rows
      if (paymentModes && Array.isArray(paymentModes) && paymentModes.length > 0) {
        await tx.paymentMode.createMany({
          data: paymentModes.map((pm, index) => ({
            transId: pid,
            sortOrder: index,
            mode: pm.mode || 'Bank Transfer',
            amount: parseFloat(pm.amount) || 0,
            refNo: pm.refNo || null,
            instDate: pm.instDate || null,
            bankName: pm.bankName || null,
          })),
        })
      }

      // 5. Recreate PaymentAllocation rows
      if (allocations && Array.isArray(allocations) && allocations.length > 0) {
        const validAllocations = allocations.filter(
          (a) => a.invoiceTransId && parseFloat(a.allocatedAmount) > 0
        )
        if (validAllocations.length > 0) {
          await tx.paymentAllocation.createMany({
            data: validAllocations.map((a, index) => ({
              transId: pid,
              invoiceTransId: parseInt(a.invoiceTransId),
              allocatedAmount: parseFloat(a.allocatedAmount) || 0,
              sortOrder: index,
            })),
          })
        }
      }

      // Fetch updated record
      return tx.transBook.findUnique({
        where: { id: pid },
        include: {
          crLedger: { select: { id: true, name: true, group: true } },
          drLedger: { select: { id: true, name: true, group: true } },
          paymentTransaction: true,
          paymentModes: { orderBy: { sortOrder: 'asc' } },
          paymentAllocations: {
            orderBy: { sortOrder: 'asc' },
            include: {
              invoiceTrans: {
                select: { id: true, docNo: true, inwardNo: true, transDate: true, netAmount: true, transType: true },
              },
            },
          },
        },
      })
    })

    return res.status(200).json({ success: true, data: result })
  } catch (err) {
    next(err)
  }
}

// ── SOFT DELETE ───────────────────────────────────────────────────────────────
export const softDeletePayment = async (req, res, next) => {
  try {
    const { id } = req.params
    const { deletedBy } = req.body

    const payment = await prisma.transBook.update({
      where: { id: parseInt(id) },
      data: {
        isDeleted: true,
        deletedBy: deletedBy || 'Admin',
      },
    })

    return res.status(200).json({ success: true, data: payment })
  } catch (err) {
    next(err)
  }
}

// ── PERMANENT DELETE ─────────────────────────────────────────────────────────
export const permanentDeletePayment = async (req, res, next) => {
  try {
    const { id } = req.params
    const pid = parseInt(id)

    await prisma.$transaction(async (tx) => {
      await tx.paymentAllocation.deleteMany({ where: { transId: pid } })
      await tx.paymentMode.deleteMany({ where: { transId: pid } })
      await tx.paymentTransaction.deleteMany({ where: { transId: pid } })
      await tx.transBook.delete({ where: { id: pid } })
    })

    return res.status(200).json({ success: true, message: 'Payment permanently deleted.' })
  } catch (err) {
    next(err)
  }
}

// ── GET PAYMENT SUMMARY (for dashboard cards) ────────────────────────────────
export const getPaymentSummary = async (req, res, next) => {
  try {
    const { companyId, transType } = req.query

    if (!companyId) {
      return res.status(400).json({ success: false, error: 'Company ID is required.' })
    }

    const cid = parseInt(companyId)
    const type = transType || 'Payment'

    // Get all non-deleted payments
    const payments = await prisma.transBook.findMany({
      where: {
        companyId: cid,
        transType: type,
        isDeleted: false,
      },
      include: {
        paymentTransaction: true,
        paymentAllocations: true,
      },
    })

    let totalPaid = 0
    let totalAllocated = 0
    let totalUnallocated = 0

    payments.forEach((p) => {
      const paid = p.netAmount || 0
      totalPaid += paid

      const allocated = (p.paymentAllocations || []).reduce(
        (sum, a) => sum + (a.allocatedAmount || 0), 0
      )
      totalAllocated += allocated
      totalUnallocated += Math.max(0, paid - allocated)
    })

    // Get overdue purchase invoices
    const today = new Date().toISOString().split('T')[0]

    // Get all purchase invoices with pending amounts
    const purchaseInvoices = await prisma.transBook.findMany({
      where: {
        companyId: cid,
        transType: 'Purchase',
        isDeleted: false,
      },
      include: {
        purchaseTransaction: { select: { isCash: true } },
      },
    })

    // Get all allocations for these invoices
    const purchaseIds = purchaseInvoices.map((p) => p.id)
    const allAllocations = await prisma.paymentAllocation.findMany({
      where: {
        invoiceTransId: { in: purchaseIds },
        paymentTrans: { isDeleted: false },
      },
    })

    const allocByInvoice = {}
    allAllocations.forEach((a) => {
      if (!allocByInvoice[a.invoiceTransId]) allocByInvoice[a.invoiceTransId] = 0
      allocByInvoice[a.invoiceTransId] += a.allocatedAmount || 0
    })

    let overduePending = 0
    let partiallyPaid = 0

    purchaseInvoices.forEach((inv) => {
      const allocated = allocByInvoice[inv.id] || 0
      const pending = (inv.netAmount || 0) - allocated
      if (pending > 0) {
        overduePending += pending
        if (allocated > 0) {
          partiallyPaid += pending
        }
      }
    })

    return res.status(200).json({
      success: true,
      data: {
        totalPaid,
        totalAllocated,
        totalUnallocated,
        overduePending,
        partiallyPaid,
        voucherCount: payments.length,
      },
    })
  } catch (err) {
    next(err)
  }
}